#!/usr/bin/env node
'use strict';
// Closed-team-sheet inference: a probability distribution over each opponent Pokémon's set.
//
// Belief per opponent Pokémon (one per team-preview slot): weighted particles over
//   variant (base forme or one of its Megas, as Smogon's usage lists them), ability, item, nature + stat points,
// seeded from data/usage.json (variant ∝ raw count; ability/item/spread ∝ usage), plus background spreads around
// the usage ones so off-meta spreads keep some mass. Moves are a separate conditional distribution: revealed moves
// plus the usage frequencies of the rest.
//
// Evidence (all read from one side's protocol log through the tracker, never from hidden state):
//   - reveals: moves, items (incl. consumed / knocked off / tricked away, Megas), abilities        (hard)
//   - Item Clause: a revealed item is ruled out for the rest; unrevealed ones by mean field in the output
//   - damage they deal us: exact HP loss vs the 16 rolls of each hypothesis (@smogon/calc, Champions)
//   - damage we deal them: public HP% before/after vs rolls and max HP of each hypothesis (Focus Sash / Sturdy)
//   - speed order: within a priority bracket, who moved first (speeds snapshotted when the earlier mon moved, as
//     Showdown re-sorts the queue after every action): Trick Room, Tailwind, paralysis, Scarf, Iron Ball, weather
//     and terrain speed abilities, Unburden, Quick Claw / Lagging Tail / Stall; priority via Prankster, Gale Wings,
//     Triage, Grassy Glide
//   - negative evidence: items that would already have activated (Sitrus below half, seeds in their terrain, White
//     Herb after a drop, Lum / status berries, Persim, Mental Herb, Room Service, resist berry on a super-effective
//     hit), no Leftovers heal, no Life Orb recoil, no Rocky Helmet on contact, two different moves (not Choice), a
//     status move (not Assault Vest), no switch-in announcement (Intimidate, weather / terrain setters, Pressure,
//     Unnerve, Mold Breaker...), acting without mega evolving while the side still could (soft)
//   - brought: revealed = brought; otherwise uniform over the remaining picks
//
// Calc details that matter (each one cost a false rule-out before it was handled): a spread move that hit one
// target is passed with target 'normal' through overrides (Move.clone keeps only overrides) while the field stays
// Doubles (screens are 2732/4096 there); the calc re-applies Meteor Beam / Electro Shot's +1 SpA and seed boosts,
// so the logged boosts are corrected and consumed items are not passed; a resist berry / Focus Sash shows
// -enditem before the -damage it affects; damage-irrelevant items share calc cache keys only if listed as inert.
//
// Output for the engine (state.js puts it on each opponent pokemon): {brought, sets: [{w, ability, item, moves,
// nature, sp}], moveProbs: {move: P}, itemProbs, abilityProbs}.
//
// CLI: node harness/infer.js GAME.json [--side p1] [--turn N]   prints beliefs vs the truth for a logged game
//      node harness/infer.js --eval DIR                          accuracy over a directory of game logs
const {dex, toID} = require('./lib/sd');
const C = require('./lib/calc');
const {Tracker} = require('./tracker');
const usageAll = require('../data/usage.json').species;

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const UNMOVED = 0.05;             // the same for who was slower among those that never moved
const EPS = 0.02;                 // outlier mixture for damage / speed likelihoods (unmodelled mechanics)
const MIN_LOGW = -60;

const usageById = new Map(Object.entries(usageAll).map(([k, v]) => [toID(k), {name: k, ...v}]));
// agent 1's guessed sets for Reg M-D newcomers that have no usage data (tools/synth_sets.js)
const synthAll = (() => { try { return require('../data/synth_sets.json'); } catch (e) { return {}; } })();
const learnsets = (() => { try { return require('../data/dex.json').learnsets || {}; } catch (e) { return {}; } })();

// moves worth a slot for a newcomer beyond its guessed four, if it learns them
const SUPPORT_MOVES = ['protect', 'fakeout', 'tailwind', 'trickroom', 'helpinghand', 'followme', 'ragepowder',
  'icywind', 'snarl', 'electroweb', 'willowisp', 'thunderwave', 'taunt', 'encore', 'spore', 'sleeppowder',
  'partingshot', 'uturn', 'voltswitch', 'allyswitch', 'wideguard', 'calmmind', 'swordsdance', 'nastyplot',
  'dragondance', 'recover', 'roost', 'rockslide', 'heatwave', 'dazzlinggleam', 'hypervoice', 'earthquake',
  'reflect', 'lightscreen', 'healpulse', 'lifedew', 'pollenpuff', 'knockoff', 'coaching', 'quickguard'];

/**
 * A usage-shaped entry built from the guessed set of a species with no usage data, held loosely: the guessed
 * ability 60%, item 35%, spread 30% (the rest to generic items and background spreads), the four guessed moves
 * ~55% each, plus support moves and strong STAB/coverage the species learns.
 */
function synthUsage(speciesId) {
  const g = synthAll[speciesId];
  if (!g) return null;
  const sp = dex.species.get(speciesId);
  const legal = Object.values(sp.abilities).map(toID);
  const ab = toID(g.ability);
  const abilities = legal.map(a => [a, a === ab ? 0.6 : 0.4 / Math.max(1, legal.length - 1)]);
  const item = toID(g.item);
  const guessed = g.moves.map(toID).filter(m => dex.moves.get(m).exists);
  const spread = parseSpread(g.spread || '');
  const physical = spread ? spread.sp.atk >= spread.sp.spa : sp.baseStats.atk >= sp.baseStats.spa;
  const moves = guessed.map(m => [m, 0.55]);
  for (const m of learnsets[speciesId] || learnsets[toID(sp.baseSpecies)] || []) {
    if (guessed.includes(m)) continue;
    const mv = dex.moves.get(m);
    if (!mv.exists) continue;
    let f = 0;
    if (SUPPORT_MOVES.includes(m)) f = 0.1;
    else if (mv.category !== 'Status' && !mv.flags.charge && !mv.flags.recharge) {
      const stab = sp.types.includes(mv.type);
      const fits = (mv.category === 'Physical') === physical;
      if (stab && mv.basePower >= 70) f = fits ? 0.1 : 0.03;
      else if (mv.basePower >= 80) f = fits ? 0.04 : 0.01;
    }
    if (f) moves.push([m, f]);
  }
  moves.sort((x, y) => y[1] - x[1]);
  return {name: sp.name, synth: true, raw: 1, abilities, items: [[item, 0.35]], moves: moves.slice(0, 24),
    spreads: spread ? [[g.spread, 0.3]] : [], stone: dex.items.get(item).megaStone ? item : null};
}

// ---------------------------------------------------------------------------------------------------------------
// usage → candidates

function baseIdOf(species) {
  const s = dex.species.get(species);
  if (!s.exists) return toID(species);
  if (s.battleOnly) return toID(Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly);
  return s.id;
}

/** The Mega forme a stone gives this species ('' if none); some stones map each forme to its own Mega. */
function megaOf(stone, species) {
  const ms = dex.items.get(stone).megaStone;
  if (!ms) return '';
  if (typeof ms === 'string') return ms;
  return ms[species.name] || ms[species.baseSpecies] || '';
}

/** Usage variants for a preview species: the base entry and its Mega entries. */
function variantsFor(previewSpecies) {
  const base = dex.species.get(previewSpecies);
  const out = [];
  const add = (sp, u, stone) => {
    out.push({species: sp.name, id: sp.id, mega: !!stone, stone: stone || null, u, raw: u ? u.raw || 1 : 1});
  };
  const ub = usageById.get(base.id);
  if (ub) add(base, ub, null);
  // Megas of this forme: Floette-Mega evolves from Floette-Eternal, Meowstic-F-Mega from Meowstic-F
  const root = dex.species.get(base.baseSpecies);
  for (const f of root.otherFormes || []) {
    const fs = dex.species.get(f);
    if (!fs.exists || !fs.isMega) continue;
    const from = fs.battleOnly || fs.changesFrom || fs.baseSpecies;
    if (toID(Array.isArray(from) ? from[0] : from) !== base.id) continue;
    const uf = usageById.get(fs.id);
    if (!uf) continue;
    const stone = uf.items.length ? uf.items[0][0] : toID(fs.requiredItem || '');
    add(fs, uf, stone);
  }
  if (!out.length) {
    // no usage at all (Reg M-D newcomers): agent 1's guessed set, and its Mega if the guess holds the stone
    const su = synthUsage(base.id);
    if (su) {
      add(base, su, null);
      const ms = su.stone ? dex.species.get(megaOf(su.stone, base)) : null;
      if (ms && ms.exists && ms.isMega) {
        add(ms, su, su.stone);
        out[0].raw = 0.4;
        out[1].raw = 0.6;
      }
      return out;
    }
  }
  if (!out.some(v => !v.mega)) {
    // no usage for the base forme (only its Mega): keep it possible, borrowing the Mega's moves
    const megaRaw = out.reduce((a, v) => a + v.raw, 0);
    add(base, null, null);
    const v = out[out.length - 1];
    v.raw = Math.max(1, 0.02 * megaRaw);
    if (out.length > 1) v.borrowMoves = out[0].u;
  }
  return out;
}

// Real teams (harness/team_prior.js), when the caller has them: how much of the prior they get where they have the
// Pokémon, and the pseudo-counts (shares of its real sets) that keep the correlations inside a set from being certain.
const REAL = {blend: 0.9, thin: 0.01, nature: 0.05, moves: 0.1};

const add = (m, k, w) => m.set(k, (m.get(k) || 0) + w);

/** A usage list and the real sets' shares mixed, the real ones weighing `lam`. */
function mixed(list, real, lam) {
  const out = new Map();
  for (const [k, w] of list) add(out, k, (1 - lam) * w);
  for (const [k, w] of real) add(out, k, lam * w);
  return [...out].filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
}

/**
 * The variants of variantsFor with the sets real teams like this one run (TeamBook.sets) worked in: how likely each
 * Mega is, and per variant the items, abilities, moves and natures. `v.real` keeps its whole sets, so the belief knows
 * which item, nature and moves go together.
 */
function withRealSets(variants, sets, previewSpecies) {
  const base = dex.species.get(previewSpecies);
  const out = variants.map(v => ({...v}));
  const tot = out.reduce((a, v) => a + v.raw, 0) || 1;
  for (const {item} of sets) {
    const mega = dex.species.get(megaOf(item, base) || 'none');
    if (mega.exists && mega.isMega && !out.some(v => v.stone === item)) {
      out.push({species: mega.name, id: mega.id, mega: true, stone: item, u: null, raw: 0, borrowMoves: null});
    }
  }
  if (!out.some(v => !v.mega)) return variants;
  const stones = new Set(out.filter(v => v.mega).map(v => v.stone));
  const physical = base.baseStats.atk >= base.baseStats.spa;
  for (const v of out) {
    const mine = sets.filter(s => (v.mega ? s.item === v.stone : !stones.has(s.item)));
    const w = mine.reduce((a, s) => a + s.w, 0);
    v.raw = REAL.blend * w + (1 - REAL.blend) * v.raw / tot;
    if (!w) continue;
    v.real = mine.map(s => ({...s, w: s.w / w}));
    const u = v.u || {abilities: [], items: [], moves: v.borrowMoves ? v.borrowMoves.moves : [], spreads: []};
    // few real sets of this variant among this Pokémon's: its usage list keeps more of a say
    const lam = v.u ? REAL.blend * w / (w + REAL.thin) : 1;
    const [items, abilities, moves, natures] = [new Map(), new Map(), new Map(), new Map()];
    for (const s of v.real) {
      add(items, s.item, s.w);
      add(abilities, s.ability, s.w);
      add(natures, s.nature, s.w);
      for (const m of s.moves) add(moves, m, s.w);
    }
    // the stat points stay those of the usage list, its natures as common as on the real sets
    const covered = u.spreads.reduce((a, x) => a + x[1], 0);
    const had = new Map();
    for (const [x, p] of u.spreads) add(had, x.split(':')[0], p / covered);
    const spreads = u.spreads.map(([x, p]) => {
      const n = x.split(':')[0];
      return [x, p * ((1 - lam) + lam * (natures.get(n) || 0) / had.get(n))];
    });
    for (const [n, p] of natures) {
      if (had.has(n) || p < 0.02) continue;
      const like = u.spreads.slice(0, 3);
      const t = like.reduce((a, x) => a + x[1], 0);
      if (t) for (const [x, q] of like) spreads.push([`${n}:${x.split(':')[1]}`, covered * lam * p * q / t]);
      else spreads.push([`${n}:${physical ? '2/32/0/0/0/32' : '2/0/0/32/0/32'}`, 0.3 * p], [`${n}:${physical ? '32/32/0/0/2/0' : '32/0/0/32/2/0'}`, 0.3 * p]);
    }
    v.u = {...u, items: mixed(normalize(u.items.filter(([i]) => !stones.has(i))), items, lam),
      moves: mixed(u.moves, moves, lam), spreads: spreads.filter(x => x[1] > 0).sort((a, b) => b[1] - a[1])};
    v.abil = mixed(normalize(u.abilities), abilities, lam);
  }
  return out;
}

function normalize(list) {
  const tot = list.reduce((s, x) => s + x[1], 0) || 1;
  return list.map(([k, w]) => [k, w / tot]);
}

function parseSpread(s) {
  const [nature, sps] = s.split(':');
  const v = sps.split('/').map(Number);
  if (v.length !== 6 || v.some(x => !(x >= 0 && x <= 32)) || v.reduce((a, b) => a + b, 0) > 66) return null;
  return {nature, sp: Object.fromEntries(STATS.map((k, i) => [k, v[i]]))};
}

function spreadKey(s) { return `${s.nature}:${STATS.map(k => s.sp[k]).join('/')}`; }

/** Usage spreads + background spreads around them (mass = what the usage list does not cover). */
function spreadsFor(variant) {
  const u = variant.u;
  const listed = (u ? u.spreads : []).map(([s, w]) => ({...parseSpread(s), w})).filter(x => x.nature);
  const covered = listed.reduce((a, x) => a + x.w, 0);
  const out = [];
  const seen = new Set();
  const push = (s, w, bg) => {
    const k = spreadKey(s);
    if (seen.has(k)) return;
    seen.add(k);
    out.push({nature: s.nature, sp: s.sp, prior: w, bg});
  };
  for (const s of listed) push(s, s.w, false);
  // background: shift 8/16/32 points between stats of the listed spreads, and swap to the other common natures
  const bg = [];
  const natures = [...new Set(listed.map(s => s.nature))];
  const sp = dex.species.get(variant.species);
  const physical = sp.baseStats.atk >= sp.baseStats.spa;
  const off = physical ? 'atk' : 'spa';
  const canon = [
    {hp: 2, [off]: 32, spe: 32}, {hp: 32, [off]: 32, spe: 2}, {hp: 32, def: 16, spd: 18}, {hp: 32, [off]: 2, spe: 32},
    {hp: 20, [off]: 32, def: 6, spd: 8}, {hp: 32, [off]: 16, def: 9, spd: 9}, {hp: 32, def: 32, spd: 2},
    {hp: 32, spd: 32, def: 2}, {[off]: 32, spe: 32, spd: 2}, {hp: 32, [off]: 20, spe: 14},
  ];
  const fill = o => Object.fromEntries(STATS.map(k => [k, o[k] || 0]));
  const defaultNatures = physical ? ['Adamant', 'Jolly', 'Brave', 'Careful', 'Impish'] : ['Modest', 'Timid', 'Quiet', 'Calm', 'Bold'];
  for (const n of (natures.length ? natures.slice(0, 3) : defaultNatures.slice(0, 3))) {
    for (const c of canon) bg.push({nature: n, sp: fill(c)});
  }
  for (const s of listed.slice(0, 6)) {
    for (const from of STATS) {
      for (const to of STATS) {
        if (from === to || s.sp[from] < 8) continue;
        for (const d of [8, 16]) {
          if (s.sp[from] < d) continue;
          const v = {...s.sp};
          v[from] -= d;
          v[to] = Math.min(32, v[to] + d);
          bg.push({nature: s.nature, sp: v});
        }
      }
    }
  }
  const bgMass = Math.max(0.08, 1 - covered);
  const bgUnique = bg.filter(s => !seen.has(spreadKey(s)));
  const uniq = [];
  const bseen = new Set();
  for (const s of bgUnique) { const k = spreadKey(s); if (!bseen.has(k)) { bseen.add(k); uniq.push(s); } }
  // keep at most 48 background spreads, preferring the canonical ones (first in the list)
  const keep = uniq.slice(0, 48);
  for (const s of keep) push(s, bgMass / keep.length, true);
  if (!out.length) push({nature: 'Serious', sp: fill({hp: 16, [off]: 32, spe: 18})}, 1, true);
  const tot = out.reduce((a, s) => a + s.prior, 0);
  for (const s of out) s.prior /= tot;
  return out;
}

const GENERIC_ITEMS = ['sitrusberry', 'leftovers', 'focussash', 'lifeorb', 'rockyhelmet', 'lumberry'];

function itemsFor(variant) {
  if (variant.mega) return [[variant.stone, 1]];
  const u = variant.u;
  let list = u ? u.items.filter(([i]) => dex.items.get(i).exists && !dex.items.get(i).megaStone) : [];
  const covered = list.reduce((a, x) => a + x[1], 0);
  if (covered < 0.97) {
    const extra = GENERIC_ITEMS.filter(i => !list.some(x => x[0] === i));
    const rest = Math.max(0.03, 1 - covered);
    list = list.concat(extra.map(i => [i, rest / extra.length]));
  }
  return normalize(list);
}

function abilitiesFor(variant, baseVariant) {
  // the set's ability is the base forme's; a Mega's ability only applies once it has mega evolved
  const src = variant.abil ? {abilities: variant.abil}
    : variant.mega ? (baseVariant && baseVariant.u ? baseVariant.u : null) : variant.u;
  const legal = Object.values(dex.species.get(variant.mega ? dex.species.get(variant.species).baseSpecies : variant.species)
    .abilities).map(toID);
  let list = src ? src.abilities.filter(([a]) => legal.includes(a)) : [];
  if (!list.length) list = legal.map(a => [a, 1]);
  for (const a of legal) if (!list.some(x => x[0] === a)) list.push([a, 0.01]);
  return normalize(list);
}

// ---------------------------------------------------------------------------------------------------------------
// belief for one opponent pokemon

/** How much likelier a nature is with an item than in general, from the variant's real sets (1 without them). */
function natureGivenItem(v) {
  if (!v.real || v.mega) return () => 1;
  const n = new Map(), it = new Map(), both = new Map();
  for (const s of v.real) { add(n, s.nature, s.w); add(it, s.item, s.w); add(both, `${s.item}|${s.nature}`, s.w); }
  return (item, nature) => {
    const p = n.get(nature);
    const w = it.get(item) || 0;
    if (!p) return 1;
    return ((both.get(`${item}|${nature}`) || 0) / p + REAL.nature) / (w + REAL.nature);
  };
}

// what is kept of a set between games with the same opponent and team (`Belief.evidence`): regulars hardly ever change one
const CARRY = {sets: 32, floor: -40, keep: 0.9, changed: 0.05};

class Belief {
  /** real: the sets of real teams like this one (TeamBook.sets), if any */
  constructor(previewSpecies, foeSide, real = null) {
    this.preview = previewSpecies;
    this.foeSide = foeSide;
    this.variants = variantsFor(previewSpecies);
    if (real) this.variants = withRealSets(this.variants, real, previewSpecies);
    const totRaw = this.variants.reduce((a, v) => a + v.raw, 0);
    const baseVariant = this.variants.find(v => !v.mega);
    this.particles = [];
    for (const v of this.variants) v.spreads = spreadsFor(v);
    // a Mega keeps its base forme's nature and stat points: each variant also takes the other variants' spreads
    // (10% of its spread mass), so evolving cannot rule out a spread only the other's usage lists
    if (this.variants.length > 1) {
      const own = this.variants.map(v => v.spreads);
      this.variants.forEach((v, vi) => {
        const have = new Set(v.spreads.map(spreadKey));
        const extra = [];
        own.forEach((list, oi) => {
          if (oi === vi) return;
          for (const sp of list) {
            const k = spreadKey(sp);
            if (!have.has(k)) { have.add(k); extra.push({...sp}); }
          }
        });
        if (!extra.length) return;
        const ex = extra.reduce((a, x) => a + x.prior, 0) || 1;
        v.spreads = [...v.spreads.map(x => ({...x, prior: 0.9 * x.prior})),
          ...extra.map(x => ({...x, prior: 0.1 * x.prior / ex, bg: true}))];
      });
    }
    this.variants.forEach((v, vi) => {
      v.prior = v.raw / totRaw;
      v.items = itemsFor(v);
      v.abilities = abilitiesFor(v, baseVariant);
      v.moves = (v.u ? v.u.moves : v.borrowMoves ? v.borrowMoves.moves : []).filter(([m]) => m && dex.moves.get(m).exists).map(([m, f]) => [m, Math.min(0.999, f)]);
      const goes = natureGivenItem(v);
      for (const [ab, pa] of v.abilities) {
        for (const [it, pi] of v.items) {
          v.spreads.forEach((s, si) => {
            this.particles.push({v: vi, ability: ab, item: it, s: si,
              logw: Math.log(v.prior * pa * pi * s.prior * goes(it, s.nature))});
          });
        }
      }
    });
    this.moves = new Set();            // revealed moves
    this.item = null;                  // original item once known
    this.ability = null;               // base ability once known
    this.megaVariant = null;
    this.noItems = new Set();          // items ruled out (negative evidence)
    this.noAbilities = new Set();
    this.mon = null;                   // tracker Mon once revealed
    this.normalize();
  }

  /** A move it has. With real sets, what else the sets with these moves have becomes likelier: Megas and items. */
  addMove(move) {
    if (this.moves.has(move)) return;
    const real = this.variants.some(v => v.real) && this.moves.size < 4;
    const before = real ? this.movesGiven() : null;
    this.moves.add(move);
    if (!real) return;
    const after = this.movesGiven();
    this.reweight(p => after(p) / before(p), p => `${p.v}|${p.item}`);
  }

  /** P(the revealed moves | variant, item): the share of its real sets that have them all, and with a pseudo-count the
   *  chance if moves were independent. */
  movesGiven() {
    const known = [...this.moves];
    const free = this.variants.map(v => {
      const f = new Map(v.moves);
      return known.reduce((a, m) => a * Math.max(0.002, f.get(m) || 0), 1);
    });
    const with_ = this.variants.map(v => {
      const all = new Map(), has = new Map();
      for (const s of v.real || []) {
        add(all, s.item, s.w);
        if (known.every(m => s.moves.includes(m))) add(has, s.item, s.w);
      }
      return {all, has};
    });
    return p => {
      const {all, has} = with_[p.v];
      return ((has.get(p.item) || 0) + REAL.moves * free[p.v]) / ((all.get(p.item) || 0) + REAL.moves);
    };
  }

  normalize() {
    let mx = -Infinity;
    for (const p of this.particles) if (p.logw > mx) mx = p.logw;
    if (!isFinite(mx)) { for (const p of this.particles) p.logw = 0; mx = 0; }
    let tot = 0;
    for (const p of this.particles) tot += Math.exp(p.logw - mx);
    const lz = mx + Math.log(tot);
    for (const p of this.particles) p.logw = Math.max(MIN_LOGW, p.logw - lz);
  }

  spread(p) { return this.variants[p.v].spreads[p.s]; }

  /** Multiplies particle weights by f(p) (a likelihood), grouping evaluations by key(p). */
  reweight(f, key) {
    const cache = new Map();
    for (const p of this.particles) {
      let l;
      if (key) {
        const k = key(p);
        if (cache.has(k)) l = cache.get(k);
        else { l = f(p); cache.set(k, l); }
      } else l = f(p);
      const ll = l > 0 ? Math.log(l) : MIN_LOGW;
      p.logw += ll;
      if (this.counting) p.ll = (p.ll || 0) + ll;
    }
    this.normalize();
  }

  setKey(p) {
    const s = this.spread(p);
    return `${this.variants[p.v].id}|${p.item}|${s.nature}|${STATS.map(k => s.sp[k]).join('/')}`;
  }

  /**
   * What the damage, turn orders and silent items of this game and the ones before said of its set, for the next game
   * with it: {s: {setKey: log likelihood}} of the `most` likeliest sets, 0 for the best, and `lo`, all others' average.
   */
  evidence(most = CARRY.sets) {
    const sets = new Map();
    for (const p of this.particles) {
      const k = this.setKey(p), w = Math.exp(p.logw);
      const o = sets.get(k) || {w: 0, prior: 0};
      o.w += w;
      o.prior += Math.exp(p.logw - (p.ll || 0));
      sets.set(k, o);
    }
    const all = [...sets].sort((a, b) => b[1].w - a[1].w);
    const best = all.slice(0, most).map(([k, o]) => [k, Math.log(o.w / o.prior)]);
    const top = Math.max(...best.map(x => x[1]));
    const rest = all.slice(most).reduce((a, [, o]) => [a[0] + o.w, a[1] + o.prior], [0, 0]);
    const low = l => +Math.max(CARRY.floor, l - top).toFixed(2);
    return {lo: rest[1] > 0 ? low(Math.log(rest[0] / rest[1])) : CARRY.floor, s: Object.fromEntries(best.map(([k, l]) => [k, low(l)]))};
  }

  /** Starts from that: the sets as likely as it says, but for the chance (CARRY.changed) that this one is another. */
  carry(ev) {
    const top = Math.max(...Object.values(ev.s));
    let total = 0;
    for (const p of this.particles) {
      const l = ev.s[this.setKey(p)];
      p.ll = CARRY.keep * ((l === undefined ? ev.lo : l) - top);
      total += Math.exp(p.logw + p.ll);
    }
    if (!(total > 0)) return;
    for (const p of this.particles) p.logw += Math.log((1 - CARRY.changed) * Math.exp(p.ll) / total + CARRY.changed);
    this.normalize();
  }

  /** Strong constraint (keeps a floor so contradictions do not wipe the belief). */
  restrict(pred) { this.reweight(p => (pred(p) ? 1 : 1e-9)); }

  /** A revealed fact: keep only the particles that agree (if any do; else as restrict). */
  keepOnly(pred) {
    const keep = this.particles.filter(pred);
    if (!keep.length) { this.restrict(pred); return; }
    this.particles = keep;
    this.normalize();
  }

  forceItem(item) {
    if (this.item === item) return;
    this.item = item;
    const it = dex.items.get(item);
    if (it.megaStone) {
      const vi = this.variants.findIndex(v => v.stone === item);
      if (vi >= 0) { this.keepOnly(p => p.v === vi); return; }
    }
    if (!this.particles.some(p => p.item === item && Math.exp(p.logw) > 1e-12)) {
      // an item outside the candidates: clone the base-variant particles with this item
      const add = [];
      const seen = new Set();
      for (const p of this.particles) {
        if (this.variants[p.v].mega) continue;
        const k = `${p.v}|${p.ability}|${p.s}`;
        if (seen.has(k)) continue;
        seen.add(k);
        add.push({...p, item});
      }
      this.particles.push(...add);
    }
    this.keepOnly(p => p.item === item);
  }

  /** An item seen in an earlier game: `share` of the belief goes to it, so that a changed set can still be told. */
  expectItem(item, share = 0.98) {
    if (this.item) return;
    const others = this.particles.slice();
    this.forceItem(item);
    this.item = null;
    const has = new Set(this.particles);
    const rest = others.filter(p => !has.has(p));
    if (!rest.length) return;
    const total = ps => { const top = Math.max(...ps.map(p => p.logw)); return top + Math.log(ps.reduce((a, p) => a + Math.exp(p.logw - top), 0)); };
    const [a, b] = [total(this.particles), total(rest)];
    for (const p of this.particles) p.logw += Math.log(share) - a;
    for (const p of rest) p.logw += Math.log(1 - share) - b;
    this.particles = [...this.particles, ...rest];
    this.normalize();
  }

  forceAbility(ab) {
    if (this.ability === ab) return;
    this.ability = ab;
    if (!this.particles.some(p => p.ability === ab)) {
      const add = [];
      const seen = new Set();
      for (const p of this.particles) {
        const k = `${p.v}|${p.item}|${p.s}`;
        if (seen.has(k)) continue;
        seen.add(k);
        add.push({...p, ability: ab});
      }
      this.particles.push(...add);
    }
    this.keepOnly(p => p.ability === ab);
  }

  forceVariant(speciesId) {
    const vi = this.variants.findIndex(v => v.id === speciesId);
    if (vi < 0 || this.megaVariant === vi) return;
    this.megaVariant = vi;
    this.keepOnly(p => p.v === vi);
  }

  excludeItem(item) {
    if (this.item || this.noItems.has(item)) return;
    this.noItems.add(item);
    this.restrict(p => p.item !== item);
  }
  excludeAbility(ab) {
    if (this.ability || this.noAbilities.has(ab)) return;
    this.noAbilities.add(ab);
    this.restrict(p => p.ability !== ab);
  }

  marginal(field) {
    const m = new Map();
    for (const p of this.particles) {
      const k = field(p);
      m.set(k, (m.get(k) || 0) + Math.exp(p.logw));
    }
    return m;
  }

  /** P(move in set) for every candidate move, given the revealed ones: the free slots are shared out in
   *  proportion to usage frequency (sum of P over unrevealed candidates = number of free slots). */
  moveProbs() {
    if (this.variants.some(v => v.real) && this.moves.size < 4) return this.moveProbsReal();
    const vm = this.marginal(p => p.v);
    const out = new Map();
    for (const m of this.moves) out.set(m, 1);
    const free = Math.max(0, 4 - this.moves.size);
    if (!free) return out;
    for (const [vi, pv] of vm) {
      const cands = this.variants[vi].moves.filter(([m]) => !this.moves.has(m));
      const tot = cands.reduce((a, x) => a + x[1], 0);
      if (!tot) continue;
      for (const [m, f] of cands) out.set(m, (out.get(m) || 0) + pv * Math.min(1, f * free / tot));
    }
    return out;
  }

  /** The real sets of a variant that have the revealed moves, for one item if given (a set with another item counts a
   *  tenth) or by how likely each item is now; and how much they say against the independent draw, 0 to 1. */
  realGiven(vi, item = null) {
    const v = this.variants[vi];
    if (!v.real) return {sets: [], trust: 0};
    const known = [...this.moves];
    let now = null, was = null;
    if (item === null && !v.mega) {
      now = new Map(); was = new Map();
      for (const p of this.particles) if (p.v === vi) add(now, p.item, Math.exp(p.logw));
      const t = [...now.values()].reduce((a, x) => a + x, 0) || 1;
      for (const [k, x] of now) now.set(k, x / t);
      for (const s of v.real) if (known.every(m => s.moves.includes(m))) add(was, s.item, s.w);
    }
    const sets = [];
    let tot = 0;
    for (const s of v.real) {
      if (!known.every(m => s.moves.includes(m))) continue;
      const w = s.w * (v.mega ? 1 : now ? (now.get(s.item) || 0) / was.get(s.item) : s.item === item ? 1 : 0.1);
      if (w > 0) { sets.push({moves: s.moves, w}); tot += w; }
    }
    for (const s of sets) s.w /= tot;
    // few sets with these moves: lean on the independent draw
    const seen = v.real.reduce((a, s) => a + (known.every(m => s.moves.includes(m)) ? s.w : 0), 0);
    const f = new Map(v.moves);
    const free = known.reduce((a, m) => a * Math.max(0.002, f.get(m) || 0), 1);
    return {sets, trust: tot ? seen / (seen + REAL.moves * free) : 0};
  }

  moveProbsReal() {
    const out = new Map();
    for (const m of this.moves) out.set(m, 1);
    const free = 4 - this.moves.size;
    for (const [vi, pv] of this.marginal(p => p.v)) {
      const {sets, trust} = this.realGiven(vi);
      for (const s of sets) for (const m of s.moves) if (!this.moves.has(m)) add(out, m, pv * trust * s.w);
      const cands = this.variants[vi].moves.filter(([m]) => !this.moves.has(m));
      const tot = cands.reduce((a, x) => a + x[1], 0);
      if (tot) for (const [m, f] of cands) add(out, m, pv * (1 - trust) * Math.min(1, f * free / tot));
    }
    return out;
  }

  /** Most likely completions of the move set for variant vi: [{moves, w}]; with real sets, for one item */
  moveSets(vi, k = 3, item = null) {
    const v = this.variants[vi];
    const known = [...this.moves];
    const free = Math.max(0, 4 - known.length);
    const cands = v.moves.filter(([m]) => !this.moves.has(m)).slice(0, 10);
    if (!free || !cands.length) return [{moves: known.slice(0, 4), w: 1}];
    const res = [];
    const rec = (start, picked, w) => {
      if (picked.length === free || picked.length === cands.length) { res.push({moves: [...known, ...picked.map(c => c[0])], w}); return; }
      for (let i = start; i < cands.length; i++) rec(i + 1, [...picked, cands[i]], w * cands[i][1]);
    };
    rec(0, [], 1);
    if (v.real) {
      const {sets, trust} = this.realGiven(vi, item);
      const t = res.reduce((a, x) => a + x.w, 0) || 1;
      const by = new Map(res.map(x => [[...x.moves].sort().join(), {moves: x.moves, w: (1 - trust) * x.w / t}]));
      for (const s of sets) {
        const key = [...s.moves].sort().join();
        if (by.has(key)) by.get(key).w += trust * s.w;
        else by.set(key, {moves: [...known, ...s.moves.filter(m => !this.moves.has(m))], w: trust * s.w});
      }
      res.splice(0, res.length, ...by.values());
    }
    res.sort((a, b) => b.w - a.w);
    const top = res.slice(0, k);
    const tot = top.reduce((a, x) => a + x.w, 0) || 1;
    for (const x of top) x.w /= tot;
    return top;
  }

  /**
   * Top-k full sets for the engine. adj(p), if given, multiplies particle weights first (the Item Clause
   * marginals), so the top k are picked after it. Weights are relative to the heaviest particle, so a belief whose
   * mass all sits on tiny weights still yields sets that sum to 1.
   */
  topSets(k = 8, adj = null) {
    const ps = this.particles.map(p => [p, (isFinite(p.logw) ? p.logw : MIN_LOGW) +
      (adj ? Math.log(Math.max(1e-300, adj(p) || 0)) : 0)]).sort((a, b) => b[1] - a[1]);
    const top0 = ps.length ? ps[0][1] : 0;
    const sets = [];
    const perVariantMoves = new Map();
    for (const [p, lw] of ps) {
      if (sets.length >= k * 2) break;
      const w = Math.exp(lw - top0);
      if (w < 1e-6 && sets.length) break;
      const mk = this.variants[p.v].real ? `${p.v}|${p.item}` : p.v;
      if (!perVariantMoves.has(mk)) perVariantMoves.set(mk, this.moveSets(p.v, 3, p.item));
      const s = this.spread(p);
      for (const ms of perVariantMoves.get(mk)) {
        sets.push({w: w * ms.w, ability: p.ability, item: p.item, moves: ms.moves, nature: toID(s.nature),
          sp: {...s.sp}, species: this.variants[p.v].id});
      }
    }
    sets.sort((a, b) => b.w - a.w);
    const top = sets.slice(0, k);
    const tot = top.reduce((a, x) => a + x.w, 0);
    for (const s of top) s.w = +(tot > 0 ? s.w / tot : 1 / top.length).toFixed(4);
    return top;
  }
}

// ---------------------------------------------------------------------------------------------------------------
// calc helpers for hypotheses

const RESIST_BERRY = {Fire: 'occaberry', Water: 'passhoberry', Electric: 'wacanberry', Grass: 'rindoberry',
  Ice: 'yacheberry', Fighting: 'chopleberry', Poison: 'kebiaberry', Ground: 'shucaberry', Flying: 'cobaberry',
  Psychic: 'payapaberry', Bug: 'tangaberry', Rock: 'chartiberry', Ghost: 'kasibberry', Dragon: 'habanberry',
  Dark: 'colburberry', Steel: 'babiriberry', Fairy: 'roseliberry', Normal: 'chilanberry'};
// abilities that always announce themselves on switch-in (unless the same weather/terrain is already up)
const SWITCH_IN_ABILITIES = new Set(['intimidate', 'drizzle', 'drought', 'sandstream', 'snowwarning', 'psychicsurge',
  'grassysurge', 'electricsurge', 'mistysurge', 'pressure', 'moldbreaker', 'unnerve', 'airlock', 'cloudnine',
  'neutralizinggas', 'teravolt', 'turboblaze']);
// moves whose damage depends on things the calc is not told (or that do fixed damage)
const SKIP_DAMAGE = new Set(['seismictoss', 'nightshade', 'superfang', 'ruination', 'finalgambit', 'endeavor',
  'counter', 'mirrorcoat', 'metalburst', 'comeuppance', 'bodypress', 'foulplay', 'beatup', 'present', 'psywave',
  'acrobatics', 'lastrespects', 'ragefist', 'photongeyser', 'shellsidearm', 'terablast', 'naturalgift', 'fling',
  'spitup', 'punishment', 'payback', 'revenge', 'avalanche', 'assurance', 'stompingtantrum', 'temperflare',
  'lashout', 'retaliate', 'boltbeak', 'fishiousrend', 'eruption', 'waterspout', 'dragonenergy', 'hardpress',
  'crushgrip', 'wringout', 'reversal', 'flail', 'futuresight', 'doomdesire', 'magnitude', 'triplekick',
  'tripleaxel', 'populationbomb', 'electroball', 'gyroball']);
const WEATHER_OF = {drizzle: 'raindance', drought: 'sunnyday', sandstream: 'sandstorm', snowwarning: 'snowscape'};
const TERRAIN_OF = {psychicsurge: 'psychicterrain', grassysurge: 'grassyterrain', electricsurge: 'electricterrain',
  mistysurge: 'mistyterrain'};

// Items grouped for caching damage calcs between hypotheses. Only items known to make no difference share a key;
// anything not listed gets its own key, so a missing entry costs time, never correctness.
const INERT_ITEMS = new Set(['leftovers', 'rockyhelmet', 'mentalherb', 'whiteherb', 'lightclay', 'redcard',
  'ejectbutton', 'ejectpack', 'safetygoggles', 'covertcloak', 'clearamulet', 'mirrorherb', 'shellbell', 'blacksludge',
  'throatspray', 'roomservice', 'adrenalineorb', 'weaknesspolicy', 'quickclaw', 'kingsrock', 'brightpowder',
  'laxincense', 'widelens', 'zoomlens', 'scopelens', 'razorclaw', 'bigroot', 'bindingband', 'gripclaw', 'focusband',
  'heavydutyboots', 'terrainextender', 'damprock', 'heatrock', 'smoothrock', 'icyrock', 'protectivepads',
  'abilityshield', 'blunderpolicy', 'choicescarf', 'laggingtail', 'fullincense', 'loadeddice', 'destinyknot',
  'powerherb']);
const TYPE_BOOST = {charcoal: 'Fire', mysticwater: 'Water', miracleseed: 'Grass', magnet: 'Electric',
  nevermeltice: 'Ice', blackbelt: 'Fighting', poisonbarb: 'Poison', softsand: 'Ground', sharpbeak: 'Flying',
  twistedspoon: 'Psychic', silverpowder: 'Bug', hardstone: 'Rock', spelltag: 'Ghost', dragonfang: 'Dragon',
  blackglasses: 'Dark', metalcoat: 'Steel', fairyfeather: 'Fairy', silkscarf: 'Normal'};
const OFFENSE_ITEMS = new Set(['lifeorb', 'choiceband', 'choicespecs', 'expertbelt', 'muscleband', 'wiseglasses',
  'metronome', 'punchingglove', 'lightball', 'thickclub']);
const DEFENSE_ITEMS = new Set(['assaultvest', 'eviolite', 'focussash', 'airballoon', 'electricseed', 'psychicseed',
  'mistyseed', 'grassyseed', ...Object.values(RESIST_BERRY)]);

/** Cache key for the attacker's item. */
function offItemKey(item, move) {
  if (!item || INERT_ITEMS.has(item)) return '';
  const it = dex.items.get(item);
  if (!it.exists || it.megaStone || it.isBerry || (DEFENSE_ITEMS.has(item) && !OFFENSE_ITEMS.has(item))) return '';
  if (TYPE_BOOST[item]) return TYPE_BOOST[item] === dex.moves.get(move).type ? item : '';
  return item;
}

const ATE = {aerilate: 'Flying', pixilate: 'Fairy', refrigerate: 'Ice', galvanize: 'Electric', dragonize: 'Dragon',
  normalize: 'Normal'};
const TYPE_CHANGING_MOVES = new Set(['weatherball', 'terrainpulse', 'naturalgift', 'judgment', 'multiattack',
  'technoblast', 'revelationdance', 'ragingbull', 'ivycudgel', 'terablast', 'aurawheel', 'hiddenpower']);

/** The type a move hits with given the user's ability, or null when it depends on more than that. */
function moveTypeFor(move, ability) {
  const mv = dex.moves.get(move);
  if (TYPE_CHANGING_MOVES.has(mv.id)) return null;
  if (ATE[ability] && (mv.type === 'Normal' || ability === 'normalize')) return ATE[ability];
  return mv.type;
}

/** Cache key for the defender's item (type: the hit's type, eff: its effectiveness). */
function defItemKey(item, move, eff, type) {
  if (!item || INERT_ITEMS.has(item)) return '';
  const it = dex.items.get(item);
  const mv = {...dex.moves.get(move), type: type || dex.moves.get(move).type};
  if (!it.exists || it.megaStone || TYPE_BOOST[item] || /gem$/.test(item) ||
      (OFFENSE_ITEMS.has(item) && !DEFENSE_ITEMS.has(item))) return '';
  if (it.isBerry) return !type || (RESIST_BERRY[mv.type] === item && (eff > 1 || mv.type === 'Normal')) ? item : '';
  if (item === 'assaultvest') return mv.category === 'Special' ? item : '';
  return item;
}

/** Boosts to hand the calc: it applies Meteor Beam / Electro Shot's charge boost itself, which the log already showed. */
function calcBoosts(boosts, move, ability) {
  const b = {...boosts};
  if (move === 'meteorbeam' || move === 'electroshot') b.spa = (b.spa || 0) + (ability === 'contrary' ? 1 : -1);
  return b;
}

/** The item held now: the hypothesis until the log shows otherwise (consumed, knocked off, tricked). */
function itemForCalc(p, mon) {
  return mon && mon.itemKnown ? mon.item || '' : p.item;
}

function speciesForCalc(belief, p, mon) {
  // current forme as seen (e.g. the Mega after it evolved); before that, the base forme
  return mon ? mon.species : belief.variants[p.v].species;
}

/** The ability in effect: a Mega's own, an ability changed in battle (Skill Swap...), else the hypothesis. */
function abilityForCalc(belief, p, mon) {
  if (mon && mon.megaEvolved) return toID(Object.values(dex.species.get(mon.species).abilities)[0]);
  if (mon && mon.ability && mon.ability !== mon.baseAbility) return mon.ability;
  return p.ability;
}

/** Types changed in battle (the typechange volatile: Protean / Libero, Soak, Reflect Type...), for the calc. */
function battleTypes(mon) {
  const v = mon && mon.volatiles && mon.volatiles.typechange;
  if (!v || !v.value) return undefined;
  const types = String(v.value).split('/').map(x => dex.types.get(x)).filter(x => x.exists).map(x => x.name);
  return types.length ? types : undefined;
}

/** Protean / Libero fire once per switch-in (gen 9): once the type has changed, the calc must not add STAB again. */
function calcAbility(ability, mon) {
  return ['protean', 'libero'].includes(ability) && battleTypes(mon) ? 'noability' : ability;
}

// ---------------------------------------------------------------------------------------------------------------

class Inference {
  /** opts: {side: 'p1'|'p2', team: own PokemonSets, k, memory, book: a TeamBook (harness/team_prior.js), unmoved} */
  constructor(opts) {
    this.side = opts.side;
    this.foe = opts.side === 'p1' ? 'p2' : 'p1';
    this.team = opts.team || [];
    this.k = opts.k || 8;
    this.unmoved = !!opts.unmoved;    // a Pokémon that never got to move tells of its Speed (`unmovedEvidence`)
    const knownItems = (s, mon) => {
      if (s !== this.side) return null;
      const set = this.team.find(x => (x.name || x.species) === mon.name);
      return set ? toID(set.item) : null;
    };
    this.tracker = new Tracker({perspective: this.side, knownItems});
    this.beliefs = null;              // per preview index
    this.byName = new Map();          // tracker mon name -> belief
    this.processed = 0;               // tracker events processed
    this.turnMoves = [];              // move events of the current turn, with speed snapshots
    this.turnActed = new Set();       // "side:mon" that switched in this turn
    this.turnUnmoved = new Map();     // "side:mon" knocked out or flinched this turn -> how many moves had been made
    this.pendingSwitchIns = [];       // opponent switch-ins whose announcement window is open
    this.distinctMoves = new Map();   // mon -> Set of moves since switch-in
    this.usedDuring = new Map();      // side:mon -> {item, move}: item used up during that move
    this.preResidual = null;          // opponent HP% when the residual phase began
    this.debug = opts.debug || null;  // (info) => void, called for each damage likelihood evaluation
    this.memory = opts.memory || null; // an opp_memory.js entry for this opponent and team
    this.book = opts.book || null;     // whole real teams to guess sets from, or usage stats alone
    this.bringPrior = null;            // preview index -> how often it was brought before (from memory)
  }

  feedAll(lines) { for (const l of lines) this.feed(l); return this; }

  feed(line) {
    const t = this.tracker;
    t.feed(line);
    // the last bare "|" before |upkeep| opens the residual phase (turnLoop also emits one when it resumes)
    if (line === '|' && this.beliefs && t.turn > 0 && !this.upkeepSeen) this.markResidual();
    if (line === '|upkeep') this.upkeepSeen = true;
    if (!this.beliefs && t.sides[this.foe].preview.length && /^\|(teampreview|start)/.test(line)) this.initBeliefs();
    if (!this.beliefs) return;
    const evs = t.events;
    for (; this.processed < evs.length; this.processed++) this.onEvent(evs[this.processed]);
    this.syncReveals();
  }

  initBeliefs() {
    const prev = this.tracker.sides[this.foe].preview;
    const six = prev.map(p => p.species);
    this.beliefs = six.map(sp => new Belief(sp, this.foe, this.book ? this.book.sets(sp, six) : null));
    if (this.memory) this.applyMemory(this.memory);
    this.applyItemClause();
  }

  /** What this opponent showed in earlier games with this team (harness/opp_memory.js): each Pokémon's item,
   *  ability, Mega and moves as if revealed, and how often each was brought. Set before the preview arrives
   *  (opts.memory), or called once the beliefs exist. */
  applyMemory(entry) {
    this.memory = entry;
    if (!this.beliefs || !entry) return;
    const baseId = s => toID(String(s || '').replace(/-Mega(-[XYZ])?$/i, ''));
    const prev = this.tracker.sides[this.foe].preview;
    this.bringPrior = new Map();
    prev.forEach((p, i) => {
      const id = baseId(p.species);
      const b = this.beliefs[i];
      const s = (entry.sets || {})[id];
      if (s && b) {
        try {
          if (s.item && dex.items.get(s.item).exists) b.expectItem(s.item);
          if (s.mega) b.forceVariant(s.mega);
          if (s.ability) b.forceAbility(s.ability);
          for (const mv of (s.moves || []).slice(0, 4)) b.addMove(mv);
          if (s.ev) b.carry(s.ev);
        } catch { /* an unknown name in the memory: skip it */ }
      }
      // brought in k of n games: (k + 0.5) / (n + 1), shrunk toward the 4-of-6 base rate
      const n = entry.n || 0, k = (entry.brought || {})[id] || 0;
      if (n) this.bringPrior.set(i, (k + 2 * 4 / 6) / (n + 2));
    });
  }

  /** Runs `f`, whose reweighting is evidence to keep for later games (what a move or an item reveals is kept as facts). */
  counted(f) {
    for (const b of this.beliefs) b.counting = true;
    try { f(); } finally { for (const b of this.beliefs) b.counting = false; }
  }

  /** What this game (and the ones it started from) said of the sets of those that came in: {baseId: Belief.evidence}. */
  evidence() {
    const out = {};
    for (const b of this.beliefs || []) {
      if (!b.mon || !b.mon.revealed || !b.particles.some(p => p.ll)) continue;
      out[toID(String(b.preview).replace(/-Mega(-[XYZ])?$/i, '').replace(/-\*$/, ''))] = b.evidence();
    }
    return out;
  }

  beliefFor(monName) {
    if (this.byName.has(monName)) return this.byName.get(monName);
    const t = this.tracker;
    const mon = t.sides[this.foe].mons.find(m => m.name === monName);
    if (!mon || !this.beliefs) return null;
    const roster = t.sideRoster(this.foe);
    const idx = roster.findIndex(r => r.mon === mon);
    if (idx < 0 || idx >= this.beliefs.length) return null;
    const b = this.beliefs[idx];
    b.mon = mon;
    this.byName.set(monName, b);
    return b;
  }

  /** Copies hard reveals from the tracker into the beliefs. */
  syncReveals() {
    for (const mon of this.tracker.sides[this.foe].mons) {
      const b = this.beliefFor(mon.name);
      if (!b) continue;
      for (const m of mon.moves) if (!b.moves.has(m)) b.addMove(m);
      if (mon.megaEvolved) b.forceVariant(toID(mon.species));
      const orig = mon.firstItem || (mon.itemKnown && !b.tainted ? (mon.item || mon.lostItem) : null);
      if (orig && !b.item) { b.forceItem(orig); this.applyItemClause(); }
      if (mon.baseAbility && !b.ability) b.forceAbility(mon.baseAbility);
    }
  }

  applyItemClause() {
    // revealed items are taken; for the rest, mean-field: P_i(x) ∝ prior_i(x) · Π_{j≠i} (1 - P_j(x))
    if (!this.beliefs) return;
    const taken = new Map();
    this.beliefs.forEach((b, i) => { if (b.item) taken.set(b.item, i); });
    this.beliefs.forEach((b, i) => {
      if (b.item) return;
      for (const [item, j] of taken) if (j !== i && !b.noItems.has(item)) b.excludeItem(item);
    });
  }

  itemClauseMarginals() {
    const bs = this.beliefs;
    const base = bs.map(b => b.marginal(p => p.item));
    let cur = base.map(m => new Map(m));
    for (let it = 0; it < 4; it++) {
      cur = bs.map((b, i) => {
        if (b.item) return new Map([[b.item, 1]]);
        const out = new Map();
        let tot = 0;
        for (const [item, p] of base[i]) {
          let q = p;
          for (let j = 0; j < bs.length; j++) if (j !== i) q *= 1 - Math.min(0.999, cur[j].get(item) || 0);
          out.set(item, q);
          tot += q;
        }
        for (const [k, v] of out) out.set(k, v / (tot || 1));
        return out;
      });
    }
    return cur;
  }

  // --- events -----------------------------------------------------------------------------------------------

  onEvent(ev) {
    const t = this.tracker;
    switch (ev.type) {
    case 'turn':
      this.closeSwitchIns();
      this.endTurn();
      return;
    case 'faint': case 'cant': {
      const key = `${ev.side}:${ev.mon}`;
      if (!this.turnUnmoved.has(key) && (ev.type === 'faint' || ev.reason === 'flinch')) this.turnUnmoved.set(key, this.turnMoves.length);
      else if (ev.type === 'cant') this.turnActed.add(key);
      if (ev.type === 'cant') this.closeSwitchIns();
      return;
    }
    case 'switch': case 'drag':
      this.turnActed.add(`${ev.side}:${ev.mon}`);
      if (ev.side === this.foe) this.pendingSwitchIns.push(ev.mon);
      this.distinctMoves.set(`${ev.side}:${ev.mon}`, new Set());
      return;
    case 'move':
      this.closeSwitchIns();
      ev.snapshot = this.speedSnapshot();
      this.turnMoves.push(ev);
      if (ev.own && !ev.from && ev.side === this.foe) this.onFoeMove(ev);
      return;
    case 'enditem':
      // Showdown prints a resist berry / Focus Sash before the -damage line of the hit it affects
      this.usedDuring.set(`${ev.side}:${ev.mon}`, {item: toID(ev.item), move: t.lastMoveEvent});
      return;
    case 'item':
      // Trick / Switcheroo: the item our mon receives was the user's original item
      if (/Trick|Switcheroo/i.test(ev.from || '')) {
        const mv = t.lastMoveEvent;
        if (ev.side === this.side && mv && mv.side === this.foe) {
          const b = this.beliefFor(mv.mon);
          if (b && !b.item) { b.forceItem(ev.item); this.applyItemClause(); }
        }
        if (ev.side === this.foe) { const b = this.beliefFor(ev.mon); if (b) b.tainted = true; }
      }
      return;
    case 'noitem': {
      // its weather or screen ended after 5 turns, not 8
      const b = ev.side === this.foe ? this.beliefFor(ev.mon) : null;
      const m = t.sides[ev.side].mons.find(x => x.name === ev.mon);
      if (b && m && !m.itemKnown) b.excludeItem(ev.item);
      return;
    }
    case 'damage':
      if (ev.move) this.counted(() => this.onMoveDamage(ev));
      return;
    }
  }

  onFoeMove(ev) {
    const key = `${ev.side}:${ev.mon}`;
    if (!this.distinctMoves.has(key)) this.distinctMoves.set(key, new Set());
    const set = this.distinctMoves.get(key);
    set.add(ev.move);
    const b = this.beliefFor(ev.mon);
    if (!b) return;
    if (set.size >= 2) for (const it of ['choicescarf', 'choiceband', 'choicespecs']) b.excludeItem(it);
    if (dex.moves.get(ev.move).category === 'Status' && ev.move !== 'mefirst') b.excludeItem('assaultvest');
    // a Mega-capable mon that acts without mega evolving while its side still can: most players evolve at once
    const side = this.tracker.sides[this.foe];
    const mon = side.mons.find(m => m.name === ev.mon);
    if (mon && !mon.megaEvolved && !side.megaUsed && b.megaVariant === null && !b.item &&
        b.variants.some(v => v.mega)) {
      b.reweight(p => (b.variants[p.v].mega ? 0.25 : 1), p => p.v);
    }
  }

  /** Switch-in abilities announce themselves before the next action: rule out the ones that did not. */
  closeSwitchIns() {
    if (!this.pendingSwitchIns.length) return;
    const t = this.tracker;
    const gas = ['p1', 'p2'].some(s => t.sides[s].active.some(m => m && !m.fainted && m.ability === 'neutralizinggas'));
    for (const name of this.pendingSwitchIns) {
      const b = this.beliefFor(name);
      const mon = t.sides[this.foe].mons.find(m => m.name === name);
      if (!b || !mon || mon.ability || b.ability || gas || mon.fainted) continue;
      for (const ab of SWITCH_IN_ABILITIES) {
        if (WEATHER_OF[ab] && t.field.weather === WEATHER_OF[ab]) continue;   // same weather: no message
        if (TERRAIN_OF[ab] && t.field.terrain === TERRAIN_OF[ab]) continue;
        b.excludeAbility(ab);
      }
    }
    this.pendingSwitchIns = [];
  }

  speedSnapshot() {
    const t = this.tracker;
    const mons = {};
    for (const sid of ['p1', 'p2']) {
      for (const m of t.sides[sid].active) {
        if (!m || m.fainted) continue;
        mons[`${sid}:${m.name}`] = {boost: m.boosts.spe || 0, par: m.status === 'par', itemLost: m.itemKnown && !m.item,
          species: m.species, ability: m.ability, baseAbility: m.baseAbility, megaEvolved: m.megaEvolved,
          hpPct: m.hpPercent};
      }
    }
    return {mons, tr: (t.field.pseudo.trickroom || 0) > 0, weather: t.field.weather, terrain: t.field.terrain,
      tailwind: {p1: !!t.sides.p1.conditions.tailwind, p2: !!t.sides.p2.conditions.tailwind}};
  }

  // --- damage evidence --------------------------------------------------------------------------------------

  ownSet(monName) {
    return this.team.find(s => (s.name || s.species) === monName) || null;
  }

  ownCalcMon(mon, set, opts = {}) {
    const ability = mon.megaEvolved ? toID(Object.values(dex.species.get(mon.species).abilities)[0]) : toID(set.ability);
    const item = mon.itemKnown && !mon.item && !opts.keepItem ? '' : set.item;
    const boosts = opts.move ? calcBoosts(mon.boosts, opts.move, ability) : {...mon.boosts};
    return C.mkPokemon({species: mon.species, nature: set.nature, sp: set.evs, ability: calcAbility(ability, mon), item,
      boosts, status: mon.status, curHP: opts.curHP !== undefined ? opts.curHP : mon.hp, types: battleTypes(mon)});
  }

  onMoveDamage(ev) {
    const t = this.tracker;
    const mv = dex.moves.get(ev.move);
    if (!mv.exists || mv.category === 'Status' || mv.multihit || mv.damage || mv.ohko || ev.hitIndex > 1) return;
    if (SKIP_DAMAGE.has(mv.id)) return;
    const atkMon = t.sides[ev.sourceSide] && t.sides[ev.sourceSide].mons.find(m => m.name === ev.source);
    const defMon = t.sides[ev.side].mons.find(m => m.name === ev.mon);
    if (!atkMon || !defMon || ev.sourceSide === ev.side) return;
    if (defMon.volatiles.substitute) return;
    const field = this.fieldFor(ev.sourceSide, ev.side, atkMon, defMon);
    const spreadHit = !!ev.spread;   // Showdown's [spread] tag = move.spreadHit (0.75x)
    // the calc makes Expanding Force spread in Psychic Terrain even with one target left: no exact model
    if (mv.id === 'expandingforce' && !spreadHit && t.field.terrain === 'psychicterrain') return;
    // a spread move that hit one target gets no 0.75x (the field stays doubles for screens)
    const move = () => C.mkMove(mv.name, {isCrit: ev.crit, overrides: spreadHit ? undefined : {target: 'normal'}});
    const physical = mv.category === 'Physical';
    if (ev.sourceSide === this.foe && ev.side === this.side) {
      // they hit us: exact HP loss
      const b = this.beliefFor(atkMon.name);
      const set = this.ownSet(defMon.name);
      if (!b || !set || !ev.before.exact) return;
      const dmg = ev.before.hp - (ev.after.fainted ? 0 : ev.after.hp);
      if (dmg <= 0) return;
      // a resist berry eaten for this very hit is gone from the tracker but still halves the damage
      const used = this.usedDuring.get(`${ev.side}:${defMon.name}`);
      const ate = !!(used && used.move === t.lastMoveEvent && t.lastMoveEvent);
      const def = this.ownCalcMon(defMon, set, {curHP: ev.before.hp, keepItem: ate});
      const killed = !!ev.after.fainted;
      // our Focus Sash / Sturdy: from full HP to 1, any roll of at least full HP
      const endured = ev.before.hp === ev.before.maxhp && !killed && ev.after.hp === 1 &&
        ((toID(set.item) === 'focussash' && !(defMon.itemKnown && !defMon.item && !ate)) || toID(set.ability) === 'sturdy');
      b.reweight(p => {
        const s = b.spread(p);
        const ability = abilityForCalc(b, p, atkMon);
        const att = C.mkPokemon({species: speciesForCalc(b, p, atkMon), nature: s.nature, sp: s.sp,
          ability: calcAbility(ability, atkMon), item: itemForCalc(p, atkMon),
          boosts: calcBoosts(atkMon.boosts, mv.id, ability), status: atkMon.status, types: battleTypes(atkMon)});
        const rs = C.rolls(att, def, move(), field());
        if (!rs || !rs.length) return 1;
        let hit = 0;
        for (const r of rs) if (killed || endured ? r >= dmg : r === dmg) hit++;
        if (this.debug) this.debug({dir: 'theirs', mon: atkMon.name, move: mv.id, p, spread: s, rs, dmg, killed, endured});
        return (1 - EPS) * hit / rs.length + EPS / 50;
      }, p => {
        const s = b.spread(p);
        return `${p.v}|${abilityForCalc(b, p, atkMon)}|${offItemKey(itemForCalc(p, atkMon), mv.id)}|${s.nature}|${s.sp[physical ? 'atk' : 'spa']}`;
      });
    } else if (ev.sourceSide === this.side && ev.side === this.foe) {
      // we hit them: public percentage before/after
      const b = this.beliefFor(defMon.name);
      const set = this.ownSet(atkMon.name);
      if (!b || !set) return;
      const att = this.ownCalcMon(atkMon, set, {move: mv.id});
      const used = this.usedDuring.get(`${ev.side}:${defMon.name}`);
      const usedNow = used && used.move === t.lastMoveEvent && t.lastMoveEvent ? used.item : null;
      const heldItem = p => usedNow || itemForCalc(p, defMon);
      const before = ev.before.pct;
      const after = ev.after.fainted ? 0 : ev.after.pct;
      const boosts = {...defMon.boosts};
      const status = defMon.status;
      const eff = ev.eff;
      const defStat = mv.overrideDefensiveStat || (physical ? 'def' : 'spd');
      const hitType = moveTypeFor(mv.id, atkMon.megaEvolved ? toID(Object.values(dex.species.get(atkMon.species).abilities)[0])
        : toID(set.ability));
      b.reweight(p => {
        const s = b.spread(p);
        const ability = abilityForCalc(b, p, defMon);
        const def = C.mkPokemon({species: speciesForCalc(b, p, defMon), nature: s.nature, sp: s.sp,
          ability: calcAbility(ability, defMon), item: heldItem(p), boosts, status, types: battleTypes(defMon)});
        const maxhp = def.maxHP();
        // HP before: every integer consistent with the shown percentage (100% is exactly full)
        let lo, hi;
        if (before >= 100) { lo = hi = maxhp; } else {
          lo = before <= 1 ? 1 : Math.ceil(before * maxhp / 100);
          hi = Math.min(maxhp - 1, Math.ceil((before + 1) * maxhp / 100) - 1);
        }
        if (hi < lo) return EPS / 50;
        def.originalCurHP = hi;
        const rs = C.rolls(att, def, move(), field());
        if (!rs || !rs.length) return 1;
        const endures = heldItem(p) === 'focussash' || ability === 'sturdy';
        let hit = 0, n = 0;
        const step = Math.max(1, Math.floor((hi - lo + 1) / 12));
        for (let h = lo; h <= hi; h += step) {
          for (const r of rs) {
            let ha = h - r;
            if (ha <= 0 && endures && h === maxhp) ha = 1;
            const pct = ha <= 0 ? 0 : Math.max(1, Math.floor(100 * ha / maxhp));
            n++;
            if (pct === after) hit++;
          }
        }
        if (this.debug) this.debug({dir: 'ours', mon: defMon.name, move: mv.id, p, spread: s, rs, lo, hi, maxhp, before, after, hit, n});
        return (1 - EPS) * hit / Math.max(1, n) + EPS / 50;
      }, p => {
        const s = b.spread(p);
        return `${p.v}|${abilityForCalc(b, p, defMon)}|${defItemKey(heldItem(p), mv.id, eff, hitType)}|${s.nature}|${s.sp.hp}|${s.sp[defStat]}`;
      });
      // a super-effective hit that the matching resist berry did not weaken
      const berry = hitType && RESIST_BERRY[hitType];
      if (eff > 1 && berry && !defMon.itemKnown) b.excludeItem(berry);
    }
  }

  fieldFor(atkSide, defSide, atkMon, defMon) {
    const t = this.tracker;
    const sc = s => t.sides[s].conditions;
    const f = {weather: t.field.weather, terrain: t.field.terrain, gravity: !!t.field.pseudo.gravity,
      attacker: {helpingHand: !!(atkMon && atkMon.volatiles.helpinghand), tailwind: !!sc(atkSide).tailwind},
      defender: {reflect: !!sc(defSide).reflect, lightScreen: !!sc(defSide).lightscreen,
        auroraVeil: !!sc(defSide).auroraveil}};
    // abilities of the active Pokemon that act on the whole field or on an ally: Cloud Nine / Air Lock suppress
    // weather, Fairy Aura (Mega Floette) powers every Fairy move by 1.33x, an ally's Friend Guard takes 0.75x
    for (const sid of ['p1', 'p2']) for (const m of t.sides[sid].active) {
      if (!m || m.fainted) continue;
      const ab = this.knownAbility(sid, m);
      if (['cloudnine', 'airlock'].includes(ab)) f.weather = '';
      if (ab === 'fairyaura') f.fairyAura = true;
      if (ab === 'friendguard' && sid === defSide && m !== defMon) f.defender.friendGuard = true;
    }
    return () => C.mkField(f);
  }

  /** The ability of an active mon as far as this side knows it (own sets, Mega formes, revealed abilities). */
  knownAbility(sid, m) {
    if (m.megaEvolved) return toID(Object.values(dex.species.get(m.species).abilities)[0]);
    if (m.ability) return m.ability;
    if (sid === this.side) {
      const set = this.ownSet(m.name);
      return set ? toID(set.ability) : '';
    }
    return '';
  }

  // --- speed / end-of-turn evidence ---------------------------------------------------------------------------

  endTurn() {
    this.counted(() => this.speedEvidence());
    this.counted(() => this.turnEvidence());
    this.turnMoves = [];
    this.turnActed = new Set();
    this.turnUnmoved = new Map();
    this.preResidual = null;
    this.upkeepSeen = false;
    this.applyItemClause();
  }

  effectivePriority(move, ability, hpPct, terrain) {
    const mv = dex.moves.get(move);
    let pr = mv.priority || 0;
    if (ability === 'prankster' && mv.category === 'Status') pr += 1;
    if (ability === 'galewings' && mv.type === 'Flying' && hpPct >= 100) pr += 1;
    if (ability === 'triage' && mv.flags && mv.flags.heal) pr += 3;
    if (mv.id === 'grassyglide' && terrain === 'grassyterrain') pr += 1;
    return pr;
  }

  snapAbility(sm, fallback) {
    if (sm.megaEvolved) return toID(Object.values(dex.species.get(sm.species).abilities)[0]);
    if (sm.ability && sm.ability !== sm.baseAbility) return sm.ability;
    return fallback;
  }

  /** Who moved first among same-priority moves of ours and theirs: evidence on their Speed. */
  speedEvidence() {
    const t = this.tracker;
    if (t.events.some(e => e.turn === t.turn - 1 && e.type === 'item' && /Quick Claw|Custap/i.test(e.item || ''))) return;
    const moves = this.turnMoves.filter(e => e.own && !e.from && dex.moves.get(e.move).exists);
    if (this.unmoved) this.unmovedEvidence(moves);
    for (let i = 0; i < moves.length; i++) {
      for (let j = i + 1; j < moves.length; j++) {
        const a = moves[i], b = moves[j];
        if (a.side === b.side) continue;
        const ours = a.side === this.side ? a : b;
        const theirs = a.side === this.side ? b : a;
        const theyFirst = theirs === a;
        const snap = a.snapshot;  // the queue was last sorted just before the earlier mover acted
        const set = this.ownSet(ours.mon);
        const bel = this.beliefFor(theirs.mon);
        const so = snap.mons[`${this.side}:${ours.mon}`];
        const st = snap.mons[`${this.foe}:${theirs.mon}`];
        if (!set || !bel || !so || !st) continue;
        const ownItem = so.itemLost ? '' : toID(set.item);
        const ownAbility = this.snapAbility(so, toID(set.ability));
        if (['quickclaw', 'laggingtail', 'fullincense', 'custapberry'].includes(ownItem) || ownAbility === 'stall' ||
            ownAbility === 'quickdraw' || ownAbility === 'myceliummight') continue;
        const prOurs = this.effectivePriority(ours.move, ownAbility, so.hpPct, snap.terrain);
        const ownBase = dex.species.get(so.species).baseStats.spe;
        const ownSpe = this.modSpeed(C.statValue('spe', ownBase, (set.evs && set.evs.spe) || 0, set.nature), so,
          ownAbility, ownItem, snap, this.side);
        const theirBase = dex.species.get(st.species).baseStats.spe;
        bel.reweight(p => {
          const ab = this.snapAbility(st, p.ability);
          const prTheirs = this.effectivePriority(theirs.move, ab, st.hpPct, snap.terrain);
          if (prTheirs !== prOurs) {
            const ok = theyFirst ? prTheirs > prOurs : prOurs > prTheirs;
            return ok ? 1 : EPS;
          }
          const item = st.itemLost ? '' : p.item;
          let pFirst;
          if (['laggingtail', 'fullincense'].includes(item) || ab === 'stall') pFirst = 0;
          else {
            const s = bel.spread(p);
            const theirSpe = this.modSpeed(C.statValue('spe', theirBase, s.sp.spe, s.nature), st, ab, item, snap, this.foe);
            if (theirSpe === ownSpe) pFirst = 0.5;
            else pFirst = (theirSpe > ownSpe) !== snap.tr ? 1 : 0;
            if (item === 'quickclaw') pFirst = 0.2 + 0.8 * pFirst;
          }
          const l = theyFirst ? pFirst : 1 - pFirst;
          return (1 - EPS) * l + EPS;
        }, p => {
          const s = bel.spread(p);
          const it = ['choicescarf', 'ironball', 'laggingtail', 'fullincense', 'quickclaw'].includes(p.item) ? p.item : '';
          return `${p.ability}|${it}|${s.nature}|${s.sp.spe}`;
        });
      }
    }
  }

  /**
   * A Pokémon knocked out before it could move was the slower one too (or lost a Speed tie): the only sign there is where whoever
   * is first knocks the other out, as in a mirror. What it had chosen isn't seen, so it tells less if that could have had another priority.
   */
  unmovedEvidence(moves) {
    const t = this.tracker;
    if (moves.some(e => ['quash', 'afteryou', 'pursuit', 'instruct'].includes(toID(e.move)))) return;
    const acted = new Set([...this.turnMoves.map(e => `${e.side}:${e.mon}`), ...this.turnActed]);
    for (const e of moves) {
      const snap = e.snapshot, ours = e.side === this.side;
      const mv = dex.moves.get(e.move);
      for (const m of t.sides[ours ? this.foe : this.side].mons) {
        const key = `${ours ? this.foe : this.side}:${m.name}`;
        // (in when the other moved; then down, or flinched when its own turn came, without having done anything)
        if (acted.has(key) || !snap.mons[key] || !(this.turnUnmoved.get(key) > this.turnMoves.indexOf(e))) continue;
        const ownName = ours ? e.mon : m.name, foeName = ours ? m.name : e.mon;
        const set = this.ownSet(ownName), bel = this.beliefFor(foeName);
        const so = snap.mons[`${this.side}:${ownName}`], st = snap.mons[`${this.foe}:${foeName}`];
        if (!set || !bel || !so || !st) continue;
        const ownItem = so.itemLost ? '' : toID(set.item), ownAbility = this.snapAbility(so, toID(set.ability));
        if (['quickclaw', 'laggingtail', 'fullincense', 'custapberry'].includes(ownItem) || ['stall', 'quickdraw', 'myceliummight'].includes(ownAbility)) continue;
        const ownSpe = this.modSpeed(C.statValue('spe', dex.species.get(so.species).baseStats.spe, (set.evs && set.evs.spe) || 0, set.nature),
          so, ownAbility, ownItem, snap, this.side);
        const theirBase = dex.species.get(st.species).baseStats.spe;
        bel.reweight(p => {
          const ab = this.snapAbility(st, p.ability), item = st.itemLost ? '' : p.item;
          const sm = ours ? st : so;   // the one that never moved, and what it could have chosen
          const could = ours ? bel.variants[p.v].moves : set.moves.map(x => [x, 1]);
          const pr = this.effectivePriority(mv.id, ours ? ownAbility : ab, (ours ? so : st).hpPct, snap.terrain);
          let all = 0, same = 0, lower = 0;
          for (const [x, f] of could) {
            const q = this.effectivePriority(x, ours ? ab : ownAbility, sm.hpPct, snap.terrain);
            all += f;
            if (q === pr) same += f;
            else if (q < pr) lower += f;
          }
          if (!all || ['laggingtail', 'fullincense', 'quickclaw'].includes(item) || ab === 'stall') return 1;
          const s = bel.spread(p);
          const theirSpe = this.modSpeed(C.statValue('spe', theirBase, s.sp.spe, s.nature), st, ab, item, snap, this.foe);
          const [a, b] = ours ? [ownSpe, theirSpe] : [theirSpe, ownSpe];   // a moved first
          const l = (lower + same * (a === b ? 0.5 : (a > b) !== snap.tr ? 1 : 0)) / all;
          return (1 - UNMOVED) * l + UNMOVED;
        }, p => {
          const s = bel.spread(p);
          return `${p.v}|${p.ability}|${p.item}|${s.nature}|${s.sp.spe}`;
        });
      }
    }
  }

  modSpeed(spe, sm, ability, item, snap, side) {
    const b = sm.boost;
    let s = Math.floor(spe * (b >= 0 ? (2 + b) / 2 : 2 / (2 - b)));
    let mult = 1;
    if (item === 'choicescarf') mult *= 1.5;
    if (item === 'ironball') mult *= 0.5;
    const w = snap.weather;
    if ((ability === 'swiftswim' && w === 'raindance') || (ability === 'chlorophyll' && w === 'sunnyday') ||
        (ability === 'sandrush' && w === 'sandstorm') || (ability === 'slushrush' && w === 'snowscape') ||
        (ability === 'surgesurfer' && snap.terrain === 'electricterrain') || (ability === 'unburden' && sm.itemLost)) {
      mult *= 2;
    }
    if (ability === 'quickfeet' && sm.par) mult *= 1.5;
    s = Math.floor(s * mult);
    if (snap.tailwind[side]) s *= 2;
    if (sm.par && ability !== 'quickfeet') s = Math.floor(s * 0.5);
    return s;
  }

  /** Called on the bare "|" line that opens the residual phase (the last one before |upkeep|). */
  markResidual() {
    const t = this.tracker;
    this.preResidual = new Map();
    for (const m of t.sides[this.foe].active) {
      if (m && !m.fainted) this.preResidual.set(m.name, m.hpPercent);
    }
  }

  /** End-of-turn negative evidence on items. */
  turnEvidence() {
    const t = this.tracker;
    const turn = t.turn - 1;
    const turnEvs = t.events.filter(e => e.turn === turn);
    const unnerve = t.sides[this.side].active.some(m => m && !m.fainted && ['unnerve', 'asoneglastrier',
      'asonespectrier'].includes(m.ability));
    const magicRoom = (t.field.pseudo.magicroom || 0) > 0;
    for (const mon of t.sides[this.foe].mons) {
      const b = this.beliefFor(mon.name);
      if (!b || b.item || b.tainted || mon.fainted || mon.itemKnown || magicRoom) continue;
      const mine = turnEvs.filter(e => e.side === this.foe && e.mon === mon.name);
      // Sitrus Berry: below half without eating it (50% shown can still be above half)
      if (mon.hp < 50 && !unnerve && !mon.volatiles.healblock && !mine.some(e => e.type === 'enditem')) {
        b.reweight(p => (p.item === 'sitrusberry' && p.ability !== 'klutz' ? 1e-6 : 1), p => `${p.item}|${p.ability}`);
      }
      // Leftovers: below full when the residual phase began, still in and no Leftovers heal
      const pre = this.preResidual ? this.preResidual.get(mon.name) : undefined;
      if (pre !== undefined && pre < 100 && mon.slot !== null && !mon.volatiles.healblock &&
          !mine.some(e => e.type === 'heal' && /Leftovers/.test(e.from || ''))) {
        b.reweight(p => (p.item === 'leftovers' && p.ability !== 'klutz' ? 1e-6 : 1), p => `${p.item}|${p.ability}`);
      }
      // items that would already have been used up (they activate at once): seeds in their terrain, White Herb
      // after a drop, status / confusion berries, Mental Herb, Room Service
      const unused = [];
      if (mon.slot !== null) {
        const seed = {grassyterrain: 'grassyseed', electricterrain: 'electricseed', psychicterrain: 'psychicseed',
          mistyterrain: 'mistyseed'}[t.field.terrain];
        if (seed) unused.push(seed);
        if ((t.field.pseudo.trickroom || 0) > 0) unused.push('roomservice');
      }
      if (Object.values(mon.boosts).some(v => v < 0)) unused.push('whiteherb');
      const berries = [];
      if (mon.status) {
        berries.push('lumberry', {par: 'cheriberry', slp: 'chestoberry', psn: 'pechaberry', tox: 'pechaberry',
          brn: 'rawstberry', frz: 'aspearberry'}[mon.status]);
      }
      if (mon.volatiles.confusion) berries.push('lumberry', 'persimberry');
      if (!unnerve) unused.push(...berries);
      if (mon.volatiles.taunt || mon.volatiles.encore || mon.volatiles.disable) unused.push('mentalherb');
      for (const it of new Set(unused)) {
        if (!it || b.noItems.has(it)) continue;
        b.noItems.add(it);
        b.reweight(p => (p.item === it && p.ability !== 'klutz' ? 1e-6 : 1), p => `${p.item}|${p.ability}`);
      }
      // Life Orb: a damaging move that hit without recoil
      const hit = turnEvs.some(e => e.type === 'move' && e.side === this.foe && e.mon === mon.name && e.own &&
        e.damages && e.damages.length && dex.moves.get(e.move).category !== 'Status');
      if (hit && !mine.some(e => e.type === 'damage' && /Life Orb/.test(e.from || ''))) {
        b.reweight(p => (p.item === 'lifeorb' && !['sheerforce', 'magicguard', 'klutz'].includes(p.ability) ? 1e-6 : 1),
          p => `${p.item}|${p.ability}`);
      }
      // Rocky Helmet: hit by one of our contact moves without helmet damage back
      const contact = turnEvs.some(e => {
        if (e.type !== 'damage' || !e.move || e.side !== this.foe || e.mon !== mon.name || e.sourceSide !== this.side) {
          return false;
        }
        const mv = dex.moves.get(e.move);
        const set = this.ownSet(e.source);
        if (!mv.flags || !mv.flags.contact || !set) return false;
        const it = toID(set.item);
        if (it === 'protectivepads' || toID(set.ability) === 'longreach' || (it === 'punchingglove' && mv.flags.punch)) {
          return false;
        }
        return true;
      });
      if (contact && !turnEvs.some(e => e.type === 'damage' && /Rocky Helmet/.test(e.from || '') &&
          String(e.of || '').includes(mon.name))) {
        b.reweight(p => (p.item === 'rockyhelmet' && p.ability !== 'klutz' ? 1e-6 : 1), p => `${p.item}|${p.ability}`);
      }
    }
  }

  // --- output -----------------------------------------------------------------------------------------------

  /** For state.js: array aligned with tracker.sideRoster(foe) (preview order). */
  forState(tracker) {
    if (!this.beliefs) return null;
    const t = tracker || this.tracker;
    const roster = t.sideRoster(this.foe);
    const marg = this.itemClauseMarginals();
    const nRevealed = roster.filter(r => r.mon && r.mon.revealed).length;
    const picked = 4;   // VGC: bring 4 of 6
    const nUn = roster.length - nRevealed;
    // unrevealed Pokémon share the slots left; with memory, in proportion to how often each was brought before
    const bp = this.bringPrior;
    let unW = 0;
    if (bp) roster.forEach((r, idx) => { if (!(r.mon && r.mon.revealed)) unW += bp.has(idx) ? bp.get(idx) : 4 / 6; });
    const left = Math.max(0, picked - nRevealed);
    return roster.map((r, idx) => {
      const b = this.beliefs[idx];
      if (!b) return null;
      // the particles reweighted by the Item Clause marginals (items a teammate holds become unlikely)
      const itemW = marg[idx];
      const itemM = b.marginal(p => p.item);
      const ratio = new Map([...itemM].map(([it, m]) => [it, (itemW.get(it) || 0) / Math.max(1e-300, m)]));
      const sets = b.topSets(this.k, p => ratio.get(p.item));
      const round = m => Object.fromEntries([...m].sort((a, c) => c[1] - a[1]).filter(x => x[1] >= 0.005)
        .map(([k, v]) => [k, +v.toFixed(3)]));
      return {
        brought: r.mon && r.mon.revealed ? 1 : bp && unW > 0
          ? Math.min(1, left * (bp.has(idx) ? bp.get(idx) : 4 / 6) / unW)
          : (nUn ? left / nUn : 0),
        sets,
        itemProbs: round(itemW),
        abilityProbs: round(b.marginal(p => p.ability)),
        moveProbs: round(b.moveProbs()),
      };
    });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// CLI: inspect / evaluate on logged games

function truthFor(team, previewSpecies) {
  const t = team.find(s => baseIdOf(s.species) === baseIdOf(previewSpecies));
  // a packed team drops an all-zero spread, so unpacked sets may have no evs
  return t && {...t, evs: {...Object.fromEntries(STATS.map(k => [k, 0])), ...(t.evs || {})}};
}

function runOnGame(game, side, opts = {}) {
  const {parseInputLog} = require('./lib/replay');
  const {Teams} = require('./lib/sd');
  const {players} = parseInputLog(game.inputLog);
  const foe = side === 'p1' ? 'p2' : 'p1';
  const team = Teams.unpack(players[side].team);
  const oppTeam = Teams.unpack(players[foe].team);
  const inf = new Inference({side, team});
  const lines = side === 'p1' ? game.p1Log : game.p2Log;
  let snapshots = [];
  let priorOut = null;
  for (const l of lines) {
    inf.feed(l);
    if (!priorOut && inf.beliefs) priorOut = inf.forState();
    if (opts.turn !== undefined && /^\|turn\|/.test(l) && +l.split('|')[2] === opts.turn) snapshots.push(inf.forState());
  }
  return {inf, out: inf.forState(), prior: priorOut, oppTeam, snapshots};
}

function score(out, inf, oppTeam) {
  // per revealed opponent mon: P(true item), P(true ability), P(true spread exact), |E[spe] - true spe|
  const rows = [];
  const roster = inf.tracker.sideRoster(inf.foe);
  roster.forEach((r, idx) => {
    const b = inf.beliefs[idx];
    const truth = truthFor(oppTeam, r.preview ? r.preview.species : r.mon.species);
    if (!truth || !r.mon || !r.mon.revealed) return;
    const o = out[idx];
    const pItem = o.itemProbs[toID(truth.item)] || 0;
    const pAb = b.marginal(p => p.ability).get(toID(truth.ability)) || 0;
    const trueKey = spreadKey({nature: truth.nature, sp: Object.fromEntries(STATS.map(k => [k, truth.evs[k] || 0]))});
    const sm = b.marginal(p => spreadKey(b.spread(p)));
    const pSpread = sm.get(trueKey) || 0;
    // expected speed stat vs truth
    let eSpe = 0, eAtk = 0;
    const sp = dex.species.get(b.variants[0].species);
    for (const p of b.particles) {
      const w = Math.exp(p.logw);
      const s = b.spread(p);
      eSpe += w * C.statValue('spe', sp.baseStats.spe, s.sp.spe, s.nature);
    }
    const tSpe = C.statValue('spe', sp.baseStats.spe, truth.evs.spe || 0, truth.nature);
    const moveP = truth.moves.map(m => o.moveProbs[toID(m)] || 0);
    rows.push({species: truth.species, pItem, pAb, pSpread, speErr: Math.abs(eSpe - tSpe),
      pMoves: moveP.reduce((a, x) => a + x, 0) / 4});
  });
  return rows;
}

function main() {
  const args = process.argv.slice(2);
  const fs = require('fs');
  const path = require('path');
  let side = 'p1', turn, evalDir, file;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--side') side = args[++i];
    else if (args[i] === '--turn') turn = +args[++i];
    else if (args[i] === '--eval') evalDir = args[++i];
    else file = args[i];
  }
  if (evalDir) {
    const files = fs.readdirSync(evalDir).filter(f => f.endsWith('.json')).sort();
    const acc = {prior: [], post: []};
    for (const f of files) {
      const game = JSON.parse(fs.readFileSync(path.join(evalDir, f), 'utf8'));
      for (const s of ['p1', 'p2']) {
        const {inf, out, prior, oppTeam} = runOnGame(game, s);
        if (!out) continue;
        acc.post.push(...score(out, inf, oppTeam));
        // prior: the same mons scored against the team-preview belief
        const fresh = new Inference({side: s, team: []});
        const lines = s === 'p1' ? game.p1Log : game.p2Log;
        for (const l of lines) { fresh.feed(l); if (fresh.beliefs) break; }
        // score the prior on the same revealed mons
        fresh.tracker = inf.tracker;
        fresh.byName = new Map();
        acc.prior.push(...score(fresh.forState(inf.tracker), fresh, oppTeam));
      }
    }
    const mean = (rows, k) => rows.reduce((a, r) => a + r[k], 0) / Math.max(1, rows.length);
    for (const k of ['prior', 'post']) {
      const r = acc[k];
      console.log(`${k.padEnd(5)} n=${r.length}  P(item)=${mean(r, 'pItem').toFixed(3)}  P(ability)=${mean(r, 'pAb').toFixed(3)}` +
        `  P(spread exact)=${mean(r, 'pSpread').toFixed(3)}  |E[spe]-spe|=${mean(r, 'speErr').toFixed(1)}` +
        `  mean P(true move)=${mean(r, 'pMoves').toFixed(3)}`);
    }
    return;
  }
  if (!file) {
    console.error('usage: node harness/infer.js GAME.json [--side p1] [--turn N] | --eval DIR');
    process.exit(2);
  }
  const game = JSON.parse(fs.readFileSync(file, 'utf8'));
  const {inf, out, oppTeam} = runOnGame(game, side, {turn});
  const roster = inf.tracker.sideRoster(inf.foe);
  roster.forEach((r, idx) => {
    const truth = truthFor(oppTeam, r.preview ? r.preview.species : r.mon.species);
    const o = out[idx];
    console.log(`\n== ${r.preview ? r.preview.species : r.mon.species}  revealed=${!!(r.mon && r.mon.revealed)} brought=${o.brought.toFixed(2)}`);
    if (truth) console.log(`   truth: ${truth.item} / ${truth.ability} / ${truth.nature} ${STATS.map(k => truth.evs[k] || 0).join('/')} / ${truth.moves.join(', ')}`);
    console.log(`   items: ${JSON.stringify(o.itemProbs)}`);
    console.log(`   abilities: ${JSON.stringify(o.abilityProbs)}`);
    console.log(`   moves: ${JSON.stringify(o.moveProbs)}`);
    for (const s of o.sets.slice(0, 4)) {
      console.log(`   ${s.w.toFixed(3)} ${s.item} ${s.ability} ${s.nature} ${STATS.map(k => s.sp[k]).join('/')} [${s.moves.join(', ')}]`);
    }
  });
}

if (require.main === module) main();

module.exports = {CARRY, Inference, Belief, variantsFor, spreadsFor, itemsFor, abilitiesFor, runOnGame, score};
