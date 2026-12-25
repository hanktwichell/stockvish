#!/usr/bin/env node
'use strict';
// Random Doubles replays into the same per-turn records as ingest.js (which needs open team sheets), for logacts,
// logcheck, logfeat and offeval:
//
//   node tools/logs/ingest_random.js IN.jsonl OUT.jsonl [--max N] [--closed]
//
// Nobody shows a team in these games, but a species and level say which few sets the generator gave it, and the whole
// game narrows them (harness/random_sets.js). Each side's six are read off the finished game: those seen with one of
// the sets that fit everything they showed, the others from a team the generator could have made around them (one draw
// a game). With --closed a record also has, for one side of the game (drawn by its ID), the position as that player's
// engine gets it (`closed: {side, x}`, for offeval's `cl=x`). The state has "teamSize": 6, the record and "known": how many of each side's six were seen by then.
const {Tracker} = require('../../harness/tracker');
const {dex, toID} = require('../../harness/lib/sd');
const {setsFor, unseen, setSpecies} = require('../../harness/random_sets');
const {oppSide, randomFoe} = require('../../harness/state');
const {actions, ratings, speciesId} = require('./ingest');

function pick(sets, random) {
  let u = random();
  for (const s of sets) if ((u -= s.w) < 0) return s;
  return sets[sets.length - 1];
}

/** A small seeded generator, so that a file always gives the same records. */
function seeded(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The six of a side as the finished game shows them: [{name, id, level, set, seen}]. */
function teamOf(trSide, random) {
  const seen = trSide.mons.map(m => {
    const id = setSpecies(m.species);
    const sets = setsFor(m.species, m.level, {item: m.firstItem, ability: m.megaEvolved ? '' : m.baseAbility || m.ability, moves: m.moves});
    return sets.length ? {name: m.name, id, level: m.level, set: pick(sets, random), seen: true} : null;
  });
  if (seen.some(x => !x)) return null;
  const rest = (unseen(seen.map(x => ({species: x.id, level: x.level})), 6, 1, random)[0] || [])
    .map(p => ({name: null, id: p.species, level: p.level, set: p, seen: false}));
  return [...seen, ...rest].slice(0, 6);
}

function sideState(tr, sid, team) {
  const side = tr.sides[sid];
  const pokemon = team.map(t => {
    const mon = t.name && side.mons.find(m => m.name === t.name);
    const s = t.set;
    const out = {
      species: mon && dex.species.get(mon.species).battleOnly ? speciesId(mon.species) || t.id : t.id, baseSpecies: t.id, level: t.level,
      ability: mon && mon.ability ? mon.ability : s.ability, item: mon && mon.itemKnown ? (mon.item || '') : s.item,
      moves: s.moves, nature: s.nature, sp: s.sp,
      hpPercent: mon ? mon.hpPercent : 100, status: mon ? mon.status : '', statusTurns: mon ? mon.statusTurns : 0,
      boosts: mon ? {...mon.boosts} : {}, active: mon && mon.slot !== null ? mon.slot : null, fainted: mon ? mon.fainted : false,
      volatiles: mon ? tr.volatileStrings(mon) : [], revealed: !!mon, brought: 1,
    };
    const tf = mon && mon.slot !== null && mon.volatiles.transform;
    if (tf) out.transform = {species: toID(tf.species), baseSpecies: toID(tf.baseSpecies), side: tf.side === 'p1' ? 0 : 1, ppUsed: {...tf.ppUsed}};
    if (mon && Object.keys(mon.ppUsed).length) out.ppUsed = {...mon.ppUsed};
    return out;
  });
  const conditions = {tailwind: 0, reflect: 0, lightscreen: 0, auroraveil: 0};
  for (const [k, v] of Object.entries(side.conditions)) conditions[k] = v.turns || v.layers || 1;
  return {conditions, megaUsed: side.megaUsed, pokemon};
}

/** What the player of `me` knew: its own six, of the others those seen, with the sets they can still have. */
function closedState(tr, state, me, memo) {
  const sid = me === 0 ? 'p2' : 'p1';
  const foe = oppSide(tr, sid, 'cts', null, null, 6);
  randomFoe(foe, tr.sides[sid], memo, 6, 8);
  for (const p of foe.pokemon) p.hpPercent = Math.ceil(p.hpPercent);
  const sides = state.sides.slice();
  sides[1 - me] = foe;
  return {...state, side: me, cts: true, sides};
}

/** One battle's records pushed to `out` as JSON lines; returns why it was skipped, or null. */
function ingest(rec, out, opts = {}) {
  const lines = rec.log.split('\n');
  const all = new Tracker({perspective: null});
  for (const l of lines) all.feed(l);
  if (!all.ended || !all.winner) return 'no winner';
  const names = {p1: all.sides.p1.name, p2: all.sides.p2.name};
  const winner = all.winner === names.p1 ? 0 : all.winner === names.p2 ? 1 : null;
  if (winner === null) return 'winner name';
  const random = seeded(rec.id);
  const teams = {p1: teamOf(all.sides.p1, random), p2: teamOf(all.sides.p2, random)};
  if (!teams.p1 || !teams.p2) return 'unknown species';
  const rating = ratings(lines, names);
  const tr = new Tracker({perspective: null});
  const me = random() < 0.5 ? 0 : 1, memo = {};
  let pending = null, n = 0;
  for (const l of lines) {
    if (pending && (l.startsWith('|turn|') || l.startsWith('|win|'))) {
      pending.rec.acts = actions(tr.events.slice(pending.evStart), pending.activeAtStart);
      out.push(JSON.stringify(pending.rec));
      n++;
      pending = null;
    }
    tr.feed(l);
    if (!l.startsWith('|turn|')) continue;
    const activeAtStart = {};
    for (const s of ['p1', 'p2']) activeAtStart[s] = tr.sides[s].active.map(m => (m && !m.fainted ? m.name : null));
    const f = tr.field;
    const state = {
      request: 'move', side: 0, turn: tr.turn, teamSize: 6,
      field: {weather: f.weather, weatherTurns: f.weatherTurns, terrain: f.terrain, terrainTurns: f.terrainTurns,
        trickRoom: f.pseudo.trickroom || 0, gravity: f.pseudo.gravity || 0},
      sides: [sideState(tr, 'p1', teams.p1), sideState(tr, 'p2', teams.p2)],
    };
    pending = {evStart: tr.events.length, activeAtStart,
      rec: {g: rec.id, turn: tr.turn, winner, rating, known: ['p1', 'p2'].map(s => tr.sides[s].mons.length), state}};
    if (opts.closed) pending.rec.closed = {side: me, x: closedState(tr, state, me, memo)};
  }
  return n ? null : 'no turns';
}

function main() {
  const fs = require('fs');
  const [inp, outp] = process.argv.slice(2);
  const max = process.argv.includes('--max') ? +process.argv[process.argv.indexOf('--max') + 1] : Infinity;
  const why = {};
  let games = 0, ok = 0, rows = 0;
  const fd = fs.openSync(outp, 'w');
  for (const line of fs.readFileSync(inp, 'utf8').split('\n')) {
    if (!line.trim() || games >= max) continue;
    games++;
    const out = [];
    let err;
    try { err = ingest(JSON.parse(line), out, {closed: process.argv.includes('--closed')}); } catch (e) { err = 'error: ' + String(e.message || e).slice(0, 60); }
    if (err) { why[err] = (why[err] || 0) + 1; continue; }
    ok++;
    rows += out.length;
    fs.writeSync(fd, out.join('\n') + '\n');
  }
  fs.closeSync(fd);
  process.stderr.write(`${inp}: ${games} battles, ${ok} used, ${rows} turns; skipped ${JSON.stringify(why)}\n`);
}

module.exports = {ingest};
if (require.main === module) main();
