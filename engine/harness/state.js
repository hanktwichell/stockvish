#!/usr/bin/env node
'use strict';
// Engine state JSON (docs/ARCHITECTURE.md) for one side's decision.
//
//   OTS: the opponent's species, moves, items, abilities and natures (Champions' sheets show them) come from the open
//        team sheet; their stat points are omitted. Item loss / changes seen in the log override the sheet.
//   CTS: the opponent is built only from the protocol log (Tracker): revealed moves, items ("?" until seen),
//        abilities ("" until seen, or when the species has only one), HP percentages.
// The dynamic state of both sides (HP, status, boosts, volatiles, field, side conditions, durations) always comes
// from the tracker, i.e. from the side's protocol view. Our own sets (nature, SP, items, exact HP, PP) come from
// our team and the request, which our side legitimately knows.
//
// Fields beyond the ARCHITECTURE schema (all optional; engines may ignore them):
//   "forceSwitch": [bool, bool]   on "switch" requests, which active slots must be replaced
//   "reviving": [bool, bool]      only when true for a slot: its Pokémon used Revival Blessing and picks who comes back
//   "options": [[...], [...]]     per active slot, every legal choice string (harness/lib/choices.js)
//   "midTurn": true, "lastChoice": "..."  on switch requests in the middle of a turn (U-turn, Parting Shot, Eject
//                                 Button): the rest of the turn still runs; active pokemon get "acted": bool
//   "transform": {species, baseSpecies, side, moves + pp | ppUsed}   on a transformed Pokémon: whom it copied, and which side's
//   opponent pokemon "brought": P(brought to this game), "hpPercent" instead of hp/maxhp, and with CTS inference
//   (harness/infer.js): "sets": [{w, species, ability, item, moves, nature, sp}] (top-k, weights sum to 1),
//   "moveProbs" / "itemProbs" / "abilityProbs": {id: P} marginals.
//
// CLI: node harness/state.js GAME.json [--side p1] [--mode ots|cts] [--turn N] [--infer]
//   GAME.json is a game log from `battle.js --logs DIR`; prints one state JSON line per decision of that side.
const {dex, toID, FORMAT} = require('./lib/sd');
const {Tracker, parseDetails} = require('./tracker');
const {isRandom} = require('./random_sets');
const {perSlot, revivingSlot} = require('./lib/choices');

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function maxPP(moveId) {
  const m = dex.moves.get(moveId);
  if (!m.exists) return 0;
  const base = Math.min(m.pp, 20);
  return m.noPPBoosts ? base : (base / 5 + 1) * 4; // Champions calculatePP
}

function baseSpeciesOf(name) {
  const s = dex.species.get(name);
  if (!s.exists) return toID(name);
  if (s.battleOnly) return toID(Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly);
  return s.id;
}

function singleAbility(species) {
  const s = dex.species.get(species);
  if (!s.exists) return '';
  const abs = Object.values(s.abilities);
  return abs.length === 1 ? toID(abs[0]) : '';
}

function parseCondition(cond) {
  // own side: "135/207 par" | "0 fnt"
  const [hpPart, status] = cond.split(' ');
  if (status === 'fnt' || hpPart === '0') return {hp: 0, maxhp: null, status: '', fainted: true};
  const [hp, maxhp] = hpPart.split('/').map(Number);
  return {hp, maxhp, status: status || '', fainted: false};
}

function conditions(side) {
  const c = side.conditions;
  const out = {tailwind: 0, reflect: 0, lightscreen: 0, auroraveil: 0};
  for (const [k, v] of Object.entries(c)) out[k] = v.turns || v.layers || 1;
  return out;
}

/** Weather, terrain and screens whose setter may hold the item for 8 turns: known to, 3 turns more; unknown, the setter
 * (`setters` in the state: {effect: [side, index in its list]}), for the engine to add them where its guess holds it. */
function longEffects(tracker, state, foe) {
  const at = tracker.sides[foe];
  const roster = tracker.sideRoster(foe);
  const setters = {};
  const look = (key, name, o, field) => {
    const s = o[field] > 0 && tracker.mayLast(key);
    if (!s) return;
    if (s.more) { o[field] += s.more; return; }
    const i = s.mon.side === foe ? roster.findIndex(r => r.mon === s.mon) : -1;
    if (i >= 0) setters[name] = [foe === 'p1' ? 0 : 1, i];
  };
  look('weather', 'weather', state.field, 'weatherTurns');
  look('terrain', 'terrain', state.field, 'terrainTurns');
  const c = state.sides[foe === 'p1' ? 0 : 1].conditions;
  for (const k of ['reflect', 'lightscreen', 'auroraveil']) if (at.conditions[k]) look(`${foe}:${k}`, k, c, k);
  if (Object.keys(setters).length) state.setters = setters;
}

function identName(ident) { return ident.slice(ident.indexOf(': ') + 2); }

/** What a transformed Pokémon (Ditto) became: whose looks it has, on which side; its copied moves and their PP where we
 * see them (our own active one). */
function transformOf(mon, act) {
  const t = mon && mon.slot !== null && mon.volatiles.transform;
  if (!t || mon.fainted) return null;
  const out = {species: toID(t.species), baseSpecies: toID(t.baseSpecies), side: t.side === 'p1' ? 0 : 1};
  // (a request with a forced move, Struggle or a locked Outrage, lists only that one)
  if (act && act.moves.length > 1) { out.moves = act.moves.map(m => m.id); out.pp = act.moves.map(m => m.pp ?? 5); } else out.ppUsed = {...t.ppUsed};
  return out;
}

/** Our own side, from the request (order = Showdown's side.pokemon order) + team sets + tracker dynamics. */
function ownSide(request, tracker, sideId, team, points) {
  const trSide = tracker.sides[sideId];
  const nActive = request.teamPreview ? 0 : 2;
  const pokemon = request.side.pokemon.map((p, idx) => {
    const name = identName(p.ident);
    const tm = trSide.mons.find(m => m.name === name);
    let species = p.details.split(', ')[0];
    // a forme it takes only in battle (Aegislash's Blade) isn't in the request's details; the log has it
    if (tm && tm.slot !== null && toID(tm.species) !== toID(species) && !dex.species.get(tm.species).isMega &&
      dex.species.get(tm.species).battleOnly && baseSpeciesOf(tm.species) === baseSpeciesOf(species)) species = tm.species;
    const set = team.find(s => (s.name || s.species) === name) ||
      team.find(s => baseSpeciesOf(s.species) === baseSpeciesOf(species)) || {};
    const c = parseCondition(p.condition);
    const moves = p.moves.map(m => toID(m));
    let pp = moves.map(m => Math.max(0, maxPP(m) - ((tm && tm.ppUsed[m]) || 0)));
    const act = request.active && idx < nActive ? request.active[idx] : null;
    if (act && act.moves.length === moves.length) pp = act.moves.map(m => m.pp ?? maxPP(m.id));
    const out = {
      species: toID(species), baseSpecies: baseSpeciesOf(species),
      ability: toID(p.ability || p.baseAbility || ''), item: toID(p.item || ''),
      moves, pp,
      nature: toID(set.nature || 'serious'),
      sp: Object.fromEntries(STATS.map(s => [s, (set.evs && set.evs[s]) || 0])),
      hp: c.hp, maxhp: c.maxhp ?? (tm && tm.exact ? tm.maxhp : null),
      status: c.status, statusTurns: tm ? tm.statusTurns : 0,
      boosts: tm ? {...tm.boosts} : {},
      active: !request.teamPreview && idx < nActive ? idx : null,
      fainted: c.fainted,
      volatiles: tm ? tracker.volatileStrings(tm) : [],
      revealed: true,
    };
    const tf = transformOf(tm, act);
    if (tf) out.transform = tf;
    if (tracker.midTurn && tm && tm.slot !== null) out.acted = !!tm.actedThisTurn;
    if (c.fainted && out.maxhp === null) {
      const sp = dex.species.get(species);
      out.maxhp = sp.baseStats.hp + ((set.evs && set.evs.hp) || 0) + 75;
    }
    if (request.teamPreview) out.active = null;
    if (points) {
      out.level = parseDetails(p.details).level;
      out.sp = points(name, p, c);
      hiddenForme(out, require('./random_sets').setSpecies);
      if (out.maxhp === null) out.maxhp = tm && tm.maxhp > 100 ? tm.maxhp : 1;
    }
    return out;
  });
  return {conditions: conditions(trSide), megaUsed: trSide.megaUsed, pokemon};
}

/** Random formats: each of our Pokémon's stat points, worked out once from the first request that shows it (a forme change
 * later on changes the stats shown). */
function pointsReader() {
  const {ownPoints, setSpecies} = require('./random_sets');
  const known = new Map();
  return (name, p, c) => {
    if (!known.has(name)) {
      const d = parseDetails(p.details);
      known.set(name, ownPoints(setSpecies(d.species), d.level, p.stats, c.maxhp));
    }
    return known.get(name);
  };
}

/** Greninja-Bond is written as Greninja, in the log and in our own requests: the forme the generator deals. */
function hiddenForme(p, setSpecies) {
  const id = setSpecies(p.baseSpecies);
  if (id === p.baseSpecies) return;
  if (p.species === p.baseSpecies) p.species = id;
  p.baseSpecies = id;
}

/** Random formats: the opponent's side as far as the generator tells. Each one seen gets the sets it can still have, and
 * `unseen` the guesses at the rest of the team (kept while nobody new appears). */
function randomFoe(foe, trSide, memo, size, guesses) {
  const {setsFor, unseen, setSpecies} = require('./random_sets');
  const mons = foe.pokemon.map(p => trSide.mons.find(m => toID(m.species) === p.species));
  foe.pokemon.forEach((p, i) => {
    const m = mons[i];
    hiddenForme(p, setSpecies);
    p.level = m.level;
    p.brought = 1;
    p.sets = setsFor(m.species, m.level, {item: m.firstItem, ability: m.megaEvolved ? '' : m.baseAbility || m.ability, moves: m.moves});
  });
  const seen = foe.pokemon.map((p, i) => ({species: p.species, level: mons[i].level}));
  const key = seen.map(x => x.species).join();
  if (memo.key !== key) { memo.key = key; memo.unseen = unseen(seen, size, guesses); }
  if (memo.unseen.length) foe.unseen = memo.unseen;
}

/** The opponent, from the tracker (and the open team sheet in OTS mode). */
function oppSide(tracker, sideId, mode, sheet, inference, pickedSize) {
  const trSide = tracker.sides[sideId];
  const roster = tracker.sideRoster(sideId);
  const sheetFor = species => sheet && sheet.find(s => baseSpeciesOf(s.species) === baseSpeciesOf(species));
  const nRevealed = roster.filter(r => r.mon && r.mon.revealed).length;
  const unrevealedBrought = Math.max(0, pickedSize - nRevealed);
  const nUnrevealed = roster.length - nRevealed;
  const pokemon = roster.map(({preview, mon}, idx) => {
    const species = mon ? mon.species : preview.species;
    const sh = mode === 'ots' ? sheetFor(species) : null;
    let ability;
    let item;
    let moves;
    const single = singleAbility(species);
    if (mon && mon.ability) ability = mon.ability;
    else if (single) ability = single;
    else if (sh) ability = toID(sh.ability);
    else ability = '';
    if (mon && mon.itemKnown) item = mon.item || '';
    else if (sh) item = toID(sh.item);
    else item = '?';
    if (sh) {
      moves = sh.moves.map(toID);
      for (const m of (mon ? mon.moves : [])) if (!moves.includes(m)) moves.push(m);
    } else moves = mon ? [...mon.moves] : [];
    const out = {
      species: toID(species), baseSpecies: baseSpeciesOf(species), ability, item, moves,
      hpPercent: mon ? mon.hpPercent : 100,
      status: mon ? mon.status : '', statusTurns: mon ? mon.statusTurns : 0,
      boosts: mon ? {...mon.boosts} : {},
      active: mon && mon.slot !== null ? mon.slot : null,
      fainted: mon ? mon.fainted : false,
      volatiles: mon ? tracker.volatileStrings(mon) : [],
      revealed: !!(mon && mon.revealed),
      brought: mon && mon.revealed ? 1 : (nUnrevealed ? unrevealedBrought / nUnrevealed : 0),
    };
    // Showdown marks a shown 50% or 20% that is exactly that (or less): "50/100y", "20/100r"
    if (mon && !mon.exact && ((mon.hpTag === 'y' && mon.hp === 50) || (mon.hpTag === 'r' && mon.hp === 20))) out.hpExact = true;
    if (sh && sh.nature) out.nature = toID(sh.nature);
    if (tracker.midTurn && mon && mon.slot !== null) out.acted = !!mon.actedThisTurn;
    const tf = transformOf(mon);
    if (tf) out.transform = tf;
    if (mon && mon.ppUsed && Object.keys(mon.ppUsed).length) out.ppUsed = {...mon.ppUsed};
    const inf = inference && inference[idx];
    if (inf) {
      if (inf.sets && inf.sets.length) out.sets = inf.sets;
      for (const k of ['moveProbs', 'itemProbs', 'abilityProbs']) if (inf[k]) out[k] = inf[k];
      if (typeof inf.brought === 'number' && !out.revealed) out.brought = inf.brought;
    }
    return out;
  });
  return {conditions: conditions(trSide), megaUsed: trSide.megaUsed, pokemon};
}

/**
 * Builds the engine state for `side`'s current decision.
 * opts: {request, tracker, side: 'p1'|'p2', mode: 'ots'|'cts', team, oppSheet, inference, format}
 */
function buildState(opts) {
  const {request, tracker, side, mode = 'ots', team, oppSheet, inference} = opts;
  if (!request || request.wait) return null;
  const sideIndex = side === 'p1' ? 0 : 1;
  const foe = side === 'p1' ? 'p2' : 'p1';
  const kind = request.teamPreview ? 'teampreview' : request.forceSwitch ? 'switch' : 'move';
  const f = tracker.field;
  const pickedSize = request.maxChosenTeamSize || tracker.sides[foe].teamSize || 4;
  const sides = [];
  tracker.applyRequest(request);   // our locks (Outrage, charge turn, recharge) are exact in the request
  const random = isRandom(opts.format);
  const memo = opts.memo || {};
  sides[sideIndex] = ownSide(request, tracker, side, random ? [] : team, random ? (memo.points ||= pointsReader()) : null);
  sides[1 - sideIndex] = oppSide(tracker, foe, mode, mode === 'ots' ? oppSheet : null, inference, pickedSize);
  if (random) randomFoe(sides[1 - sideIndex], tracker.sides[foe], memo, request.side.pokemon.length);
  const state = {
    format: opts.format || FORMAT,
    request: kind,
    side: sideIndex,
    turn: tracker.turn,
    field: {
      weather: f.weather, weatherTurns: f.weatherTurns, terrain: f.terrain, terrainTurns: f.terrainTurns,
      trickRoom: f.pseudo.trickroom || 0, gravity: f.pseudo.gravity || 0,
    },
    sides,
    cts: mode === 'cts',
  };
  longEffects(tracker, state, foe);
  if (random) state.teamSize = request.side.pokemon.length;
  for (const k of ['magicroom', 'wonderroom']) if (f.pseudo[k]) state.field[k] = f.pseudo[k];
  if (kind === 'switch') {
    state.forceSwitch = request.forceSwitch.slice();
    const reviving = request.forceSwitch.map((_, slot) => revivingSlot(request, slot));
    if (reviving.some(Boolean)) state.reviving = reviving;
    if (tracker.midTurn) {
      // mid-turn switch (U-turn, Volt Switch, Parting Shot, Eject Button/Pack ...): the rest of the turn still runs.
      // "acted" marks active pokemon that already moved this turn; lastChoice is our choice for this turn.
      state.midTurn = true;
      if (opts.lastChoice) state.lastChoice = opts.lastChoice;
    }
  }
  if (kind !== 'teampreview') state.options = perSlot(request).map(list => list.map(o => o.choice));
  else state.pickedSize = pickedSize;
  return state;
}

/** Makes a tracker for `side` whose item knowledge (for Light Clay / rock durations) includes the OTS sheet. */
function makeTracker(side, opts = {}) {
  const foe = side === 'p1' ? 'p2' : 'p1';
  const ownTeam = opts.team || [];
  const sheet = opts.mode === 'ots' ? opts.oppSheet || [] : [];
  const knownItems = (s, mon) => {
    const list = s === side ? ownTeam : s === foe ? sheet : [];
    const set = list.find(x => (x.name || x.species) === mon.name) ||
      list.find(x => baseSpeciesOf(x.species) === baseSpeciesOf(mon.species));
    return set ? toID(set.item) : null;
  };
  return new Tracker({perspective: side, knownItems});
}

/** A per-game helper for players: keeps a tracker fed from ctx.log() and builds states on demand. */
class StateBuilder {
  constructor(ctx, mode = 'ots') {
    this.ctx = ctx;
    this.mode = isRandom(ctx.format) ? 'cts' : mode;
    mode = this.mode;
    this.memo = {};
    this.tracker = makeTracker(ctx.side, {team: ctx.team, oppSheet: ctx.oppSheet, mode});
    this.fed = 0;
  }
  update() {
    const lines = this.ctx.log();
    for (; this.fed < lines.length; this.fed++) this.tracker.feed(lines[this.fed]);
    return this.tracker;
  }
  build(request, inference) {
    this.update();
    return buildState({request, tracker: this.tracker, side: this.ctx.side, mode: this.mode, team: this.ctx.team,
      oppSheet: this.ctx.oppSheet, inference, format: this.ctx.format, memo: this.memo, lastChoice: this.lastChoice});
  }
  /** Call with every choice made, so mid-turn states can carry this turn's choice. */
  chose(request, choice) {
    if (request && request.active) this.lastChoice = choice;
  }
}

function main() {
  const args = process.argv.slice(2);
  const opt = {side: 'p1', mode: 'ots'};
  let file = null;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--side') opt.side = args[++i];
    else if (args[i] === '--mode') opt.mode = args[++i];
    else if (args[i] === '--turn') opt.turn = +args[++i];
    else if (args[i] === '--infer') opt.infer = true;
    else if (args[i] === '--pretty') opt.pretty = true;
    else file = args[i];
  }
  if (!file) {
    console.error('usage: node harness/state.js GAME.json [--side p1|p2] [--mode ots|cts] [--turn N] [--infer] [--pretty]');
    process.exit(2);
  }
  const game = JSON.parse(require('fs').readFileSync(file, 'utf8'));
  const {replay, parseInputLog} = require('./lib/replay');
  const {Teams} = require('./lib/sd');
  const {players} = parseInputLog(game.inputLog);
  const team = Teams.unpack(players[opt.side].team);
  const foe = opt.side === 'p1' ? 'p2' : 'p1';
  const oppSheet = Teams.unpack(players[foe].team).map(s => ({species: s.species, item: s.item, ability: s.ability,
    moves: s.moves, nature: s.nature}));
  const tracker = makeTracker(opt.side, {team, oppSheet, mode: opt.mode});
  let fed = 0;
  const Infer = opt.infer ? require('./infer') : null;
  const inferrer = Infer ? new Infer.Inference({side: opt.side, team}) : null;
  replay(game.inputLog, (battle, side, request, logs) => {
    const lines = logs.get(opt.side);
    for (; fed < lines.length; fed++) { tracker.feed(lines[fed]); if (inferrer) inferrer.feed(lines[fed]); }
    if (side !== opt.side) return;
    if (opt.turn !== undefined && tracker.turn !== opt.turn) return;
    const inference = inferrer ? inferrer.forState(tracker) : null;
    const st = buildState({request, tracker, side: opt.side, mode: opt.mode, team, oppSheet, inference});
    if (st) console.log(opt.pretty ? JSON.stringify(st, null, 1) : JSON.stringify(st));
  });
}

if (require.main === module) main();

module.exports = {oppSide, randomFoe, buildState, makeTracker, StateBuilder, maxPP, baseSpeciesOf, singleAbility};
