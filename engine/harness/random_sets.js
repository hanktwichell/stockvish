'use strict';
// Random Doubles: what a foe can be holding, from Showdown's own team generator (data/random_doubles.json, made by
// tools/random_sets.js). A Pokémon's species and level say which few sets it can have; what it has shown narrows them.
// The rest of the team is unknown until it appears (no team preview): `unseen` draws whole teams the generator could have
// made around those seen. Everything here is public: the generator is Showdown's, the level is on the screen.
const fs = require('fs');
const path = require('path');
const {dex, toID, SD_DIR} = require('./lib/sd');

const FILE = path.join(__dirname, '..', 'data', 'random_doubles.json');
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const TYPES = dex.types.names().filter(t => t !== 'Stellar');

/** Whether a format deals its teams (no team of ours, no preview, no sheets). */
const isRandom = format => /random/.test(toID(format || ''));

/** Which generator a Showdown checkout has (a hash of its files): the table says which one it was made from. */
function generatorId() {
  const dir = path.join(SD_DIR, 'dist', 'data', 'random-battles', 'champions');
  const h = require('crypto').createHash('sha1');
  for (const f of ['doubles-sets.json', 'teams.js']) h.update(fs.readFileSync(path.join(dir, f)));
  return h.digest('hex').slice(0, 12);
}
/** The generator the table was made from. */
const tableId = (file = FILE) => JSON.parse(fs.readFileSync(file, 'utf8')).generator;

let table = null;
/** species id -> [{level, n, mega, sets: [{w, item, ability, moves, sp, nature}]}] */
function load(file = FILE) {
  if (table) return table;
  table = new Map();
  for (const [key, m] of Object.entries(JSON.parse(fs.readFileSync(file, 'utf8')).mons)) {
    const [id, level] = key.split('|');
    if (!table.has(id)) table.set(id, []);
    table.get(id).push({id, level: +level, n: m.n, mega: !!m.mega, sets: m.sets.map(([w, item, ability, moves, sp]) => (
      {w, item, ability, moves, sp: Object.fromEntries(STATS.map((s, i) => [s, sp[i]])), nature: 'serious'}))});
  }
  return table;
}

/** The species a set is listed under: no battle forme, no cosmetic one. */
function setSpecies(name) {
  let s = dex.species.get(name);
  if (s.battleOnly) s = dex.species.get(Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly);
  if (load().has(s.id) && !s.isCosmeticForme) return s.id;
  const base = toID(s.baseSpecies);
  if (s.isCosmeticForme || load().has(base)) return base;
  // a forme the log doesn't tell from its base: a Greninja is the generator's Greninja-Bond
  return dex.species.get(base).otherFormes?.map(toID).find(f => load().has(f)) || s.id;
}

/** The generator's entry for a species at a level (the nearest level if this one was never drawn), or null. */
function entryOf(species, level) {
  const list = load().get(setSpecies(species));
  if (!list) return null;
  return list.reduce((a, b) => (Math.abs(b.level - level) < Math.abs(a.level - level) ? b : a));
}

/** The sets a foe can still have. seen: {item (id, '' if none known to be its own), ability, moves}. What fits nothing is let go:
 * first the ability, then the item, then the moves (a move or item can come from another Pokémon). */
function setsFor(species, level, seen = {}) {
  const e = entryOf(species, level);
  if (!e) return [];
  const moves = (seen.moves || []).filter(m => e.sets.some(s => s.moves.includes(m)));
  const tests = [
    s => moves.every(m => s.moves.includes(m)),
    s => !seen.item || s.item === seen.item,
    s => !seen.ability || s.ability === seen.ability,
  ];
  let left = e.sets;
  for (const t of tests) {
    const next = left.filter(t);
    if (next.length) left = next;
  }
  const total = left.reduce((a, s) => a + s.w, 0);
  return left.map(s => ({...s, w: s.w / total}));
}

const profile = new Map();
/** Types, and how many times a species is weak to each (1 weak, 2 doubly weak): what the generator balances. */
function profileOf(id) {
  if (!profile.has(id)) {
    const s = dex.species.get(id);
    const weak = TYPES.map(t => (dex.getImmunity(t, s) ? Math.max(0, dex.getEffectiveness(t, s)) : 0));
    profile.set(id, {base: toID(s.baseSpecies), types: s.types, weak});
  }
  return profile.get(id);
}

/** Whether `ids` could be on one team: no species twice, at most two of a type, three weak to a type, one doubly weak. */
function fits(ids) {
  const ps = ids.map(profileOf);
  if (new Set(ps.map(p => p.base)).size < ps.length) return false;
  const n = {};
  for (const p of ps) for (const t of p.types) if ((n[t] = (n[t] || 0) + 1) > 2) return false;
  return TYPES.every((_, i) => ps.filter(p => p.weak[i] > 0).length <= 3 && ps.filter(p => p.weak[i] > 1).length <= 1);
}

function draw(list, weight, random) {
  let u = random() * list.reduce((a, x) => a + weight(x), 0);
  for (const x of list) if ((u -= weight(x)) < 0) return x;
  return list[list.length - 1];
}

/** An unseen Pokémon as the engine's state has them: a whole set, at full HP, on the bench. */
function benched(e, s) {
  return {species: e.id, baseSpecies: e.id, level: e.level, ability: s.ability, item: s.item, moves: s.moves, nature: s.nature, sp: s.sp,
    hpPercent: 100, status: '', statusTurns: 0, boosts: {}, active: null, fainted: false, volatiles: [], revealed: false, brought: 1};
}

/** `n` guesses at the Pokémon not seen yet. seen: [{species, level}]. A team has one Mega Stone holder: if none is among
 * those seen, one of the rest is it. */
function unseen(seen, size = 6, n = 24, random = Math.random) {
  const missing = size - seen.length;
  if (missing <= 0) return [];
  const have = seen.map(m => setSpecies(m.species));
  const mega = seen.some(m => (entryOf(m.species, m.level) || {}).mega);
  const all = [...load().values()].flat();
  const megas = all.filter(e => e.mega);
  const plain = all.filter(e => !e.mega);
  const out = [];
  for (let g = 0; g < n; g++) {
    const team = [];
    const megaLeft = !mega && random() < 0.92;   // one team in twelve has none
    for (let k = 0; k < missing; k++) {
      const pool = k === 0 && megaLeft ? megas : plain;
      let pick = null;
      for (let t = 0; t < 60; t++) {
        pick = draw(pool, e => e.n, random);
        if (fits([...have, ...team.map(e => e.id), pick.id])) break;
      }
      // (those seen may break the balance themselves, an Illusion among them: then only the species clause holds)
      while ([...have, ...team.map(e => e.id)].some(id => profileOf(id).base === profileOf(pick.id).base)) pick = draw(pool, e => e.n, random);
      team.push(pick);
    }
    out.push(team.map(e => benched(e, draw(e.sets, s => s.w, random))));
  }
  return out;
}

/** Our own stat points, from what the request shows: a Pokémon's stats, max HP and level (every nature is neutral). */
function ownPoints(species, level, stats, maxhp) {
  const base = dex.species.get(species).baseStats;
  const at = (k, p) => Math.floor((2 * base[k] + 31 + Math.max(2 * p - 1, 0)) * level / 100) + (k === 'hp' ? level + 10 : 5);
  return Object.fromEntries(STATS.map(k => {
    const want = k === 'hp' ? maxhp : stats && stats[k];
    if (!want) return [k, 11];
    const fit = [...Array(33).keys()].filter(p => at(k, p) === want);
    // 11 is the generator's number; else the least that gives the stat
    return [k, fit.includes(11) ? 11 : fit.length ? fit[0] : 11];
  }));
}

module.exports = {isRandom, setsFor, entryOf, setSpecies, unseen, ownPoints, fits, load, generatorId, tableId};
