#!/usr/bin/env node
'use strict';
// Turns Showdown spectator battle logs (open team sheets) into training records, one per turn.
//
//   node tools/logs/ingest.js IN.jsonl OUT.jsonl [--max N]
//
// IN: one battle per line, {"id", "t", "log"} (tools/logs/split.py makes these from the VGC-Bench dataset files).
// OUT: per turn of each battle that ended in a win, one JSON line:
//   {g: battle id, turn, winner: 0|1 (p1|p2), rating: [p1, p2] (null if unrated), state: engine position JSON
//    (both sides from the open sheets: species, items, abilities, moves, natures; stat points from usage; HP as
//    percentages; the four each player brought, known in hindsight), acts: per side, per active slot, what the
//    Pokémon did that turn: {move, target: [side, slot] | null, mega} | {switchTo: species} | null (couldn't act,
//    fainted first, or nothing seen)}.
// Battles with a species, move, item or ability our dex lacks are skipped.

// Static requires, so that web/build.js can bundle this file for the browser (with a stand-in for lib/sd).
const {Tracker} = require('../../harness/tracker');
const {Teams, toID} = require('../../harness/lib/sd');

const dexData = require('../../data/dex.json');
const known = {
  species: new Set(dexData.species.map(s => toID(s.name))),
  moves: new Set(dexData.moves.map(s => toID(s.name))),
  items: new Set(dexData.items.map(s => toID(s.name))),
  abilities: new Set(dexData.abilities.map(s => toID(s.name))),
};
// A battle-only forme (a Mega, Primal, ...) to its out-of-battle species; every other forme is itself (Ninetales-Alola
// stays Ninetales-Alola: the line's baseSpecies would make it a Fire type), as harness/state.js's baseSpeciesOf.
const baseOf = new Map(dexData.species.map(s => [toID(s.name),
  toID(s.battleOnly ? (Array.isArray(s.battleOnly) ? s.battleOnly[0] : s.battleOnly) : s.name)]));
// cosmetic formes Showdown names but the dex folds into the base species
function speciesId(name) {
  let id = toID(name);
  if (known.species.has(id)) return id;
  const base = toID(name.split('-')[0]);
  return known.species.has(base) ? base : null;
}

function parseSheets(lines) {
  const sheets = {};
  for (const l of lines) {
    if (!l.startsWith('|showteam|')) continue;
    const i = l.indexOf('|', 10);
    const side = l.slice(10, i);
    const team = Teams.unpack(l.slice(i + 1));
    if (!team) return null;
    sheets[side] = team;
  }
  return sheets.p1 && sheets.p2 ? sheets : null;
}

function sheetOk(team) {
  for (const s of team) {
    if (!speciesId(s.species)) return `species ${s.species}`;
    if (s.item && !known.items.has(toID(s.item))) return `item ${s.item}`;
    if (s.ability && !known.abilities.has(toID(s.ability))) return `ability ${s.ability}`;
    for (const m of s.moves) if (!known.moves.has(toID(m))) return `move ${m}`;
  }
  return null;
}

/** Both players' names. From the first line that has one: a player who leaves gets a line without, and its rating comes after. */
function playerNames(lines) {
  const names = {p1: '', p2: ''};
  for (const l of lines) {
    const m = /^\|player\|(p[12])\|([^|]+)/.exec(l);
    if (m && !names[m[1]]) names[m[1]] = m[2];
  }
  return names;
}

function ratings(lines, names) {
  // "|raw|NAME's rating: 1234 &rarr; <strong>1250</strong>..."
  const r = {p1: null, p2: null};
  for (const l of lines) {
    const m = /^\|raw\|(.+?)'s rating: (\d+)/.exec(l);
    if (!m) continue;
    for (const s of ['p1', 'p2']) if (names[s] === m[1]) r[s] = +m[2];
  }
  return [r.p1, r.p2];
}

/** One side of the position, for the engine's importer. `brought`: base species seen in this battle. */
function sideState(tr, sid, sheet, brought) {
  const trSide = tr.sides[sid];
  const roster = tr.sideRoster(sid);
  const sheetFor = sp => sheet.find(s => baseOf.get(speciesId(s.species)) === baseOf.get(speciesId(sp)));
  const nSeen = brought.size;
  const pokemon = [];
  for (const {preview, mon} of roster) {
    const species = mon ? mon.species : preview.species;
    const sid2 = speciesId(species);
    const base = baseOf.get(sid2);
    const isBrought = brought.has(base);
    if (!isBrought && nSeen >= 4) continue;
    const sh = sheetFor(species);
    if (!sh) continue;
    const moves = sh.moves.map(toID);
    const out = {
      species: sid2, baseSpecies: known.species.has(base) ? base : sid2,
      ability: mon && mon.ability && known.abilities.has(mon.ability) ? mon.ability : toID(sh.ability || ''),
      item: mon && mon.itemKnown ? (mon.item || '') : toID(sh.item || ''),
      moves, nature: toID(sh.nature || ''),
      hpPercent: mon ? mon.hpPercent : 100,
      status: mon ? mon.status : '', statusTurns: mon ? mon.statusTurns : 0,
      boosts: mon ? {...mon.boosts} : {},
      active: mon && mon.slot !== null && mon.slot !== undefined ? mon.slot : null,
      fainted: mon ? mon.fainted : false,
      volatiles: mon ? tr.volatileStrings(mon) : [],
      revealed: isBrought,
      brought: isBrought ? 1 : (4 - nSeen) / Math.max(1, sheet.length - nSeen),
    };
    if (mon && mon.ppUsed && Object.keys(mon.ppUsed).length) out.ppUsed = {...mon.ppUsed};
    pokemon.push(out);
  }
  const c = trSide.conditions;
  const conditions = {tailwind: 0, reflect: 0, lightscreen: 0, auroraveil: 0};
  for (const [k, v] of Object.entries(c)) conditions[k] = v.turns || v.layers || 1;
  return {conditions, megaUsed: trSide.megaUsed, pokemon};
}

function snapshot(tr, sheets, brought) {
  const f = tr.field;
  const state = {
    request: 'move', side: 0, turn: tr.turn,
    field: {
      weather: f.weather, weatherTurns: f.weatherTurns, terrain: f.terrain, terrainTurns: f.terrainTurns,
      trickRoom: f.pseudo.trickroom || 0, gravity: f.pseudo.gravity || 0,
    },
    sides: [sideState(tr, 'p1', sheets.p1, brought.p1), sideState(tr, 'p2', sheets.p2, brought.p2)],
  };
  return state;
}

/** What each active slot did in the turn whose events are `evs` (from the turn's start). */
function actions(evs, activeAtStart) {
  const acts = {p1: [null, null], p2: [null, null]};
  const done = new Set();
  const megas = new Set();
  for (const e of evs) if (e.type === 'mega') megas.add(`${e.side}:${e.mon}`);
  for (const e of evs) {
    const key = `${e.side}:${e.mon}`;
    // a Pokémon that faints before acting chose nothing we saw; its replacement isn't a choice
    if (e.type === 'faint') done.add(key);
    if (!['move', 'switch', 'cant'].includes(e.type)) continue;
    if (e.type === 'switch') {
      // a switch action replaces the Pokémon that was in that slot at the turn's start
      const slot = e.slot === 'a' ? 0 : e.slot === 'b' ? 1 : e.slot;
      const was = activeAtStart[e.side][slot];
      if (was && !done.has(`${e.side}:${was}`) && e.mon !== was) {
        acts[e.side][slot] = {switchTo: e.species};
        done.add(`${e.side}:${was}`);
      }
      continue;
    }
    const slot = activeAtStart[e.side].indexOf(e.mon);
    if (slot < 0 || done.has(key)) continue;
    done.add(key);
    if (e.type === 'cant' || e.from) continue; // couldn't act, or a move called by another effect
    const t = e.target ? [e.target.side === 'p1' ? 0 : 1, e.target.slot === 'a' ? 0 : e.target.slot === 'b' ? 1 : e.target.slot] : null;
    acts[e.side][slot] = {move: e.move, target: t, mega: megas.has(key)};
  }
  return [acts.p1, acts.p2];
}

/** One battle into per-turn records (pushed to `out` as JSON lines); returns why it was skipped, or null. With
 * `opts.unfinished`, a game without a winner is kept (its records' winner is null): the web review takes any game. */
function ingest(rec, out, opts = {}) {
  const lines = rec.log.split('\n');
  const sheets = parseSheets(lines);
  if (!sheets) return 'no sheets';
  const bad = sheetOk(sheets.p1) || sheetOk(sheets.p2);
  if (bad) return bad;
  // hindsight pass: winner, names, which species each side brought
  const all = new Tracker({perspective: null});
  for (const l of lines) all.feed(l);
  if ((!all.ended || !all.winner) && !opts.unfinished) return 'no winner';
  const names = playerNames(lines);
  const winner = all.winner === names.p1 ? 0 : all.winner === names.p2 ? 1 : null;
  if (winner === null && !opts.unfinished) return 'winner name';
  const brought = {};
  for (const s of ['p1', 'p2']) brought[s] = new Set(all.sides[s].mons.map(m => baseOf.get(speciesId(m.species))).filter(Boolean));
  const rating = ratings(lines, names);
  const tr = new Tracker({perspective: null});
  let pending = null;
  let n = 0;
  const flush = () => {
    if (!pending) return;
    const evs = tr.events.slice(pending.evStart);
    pending.rec.acts = actions(evs, pending.activeAtStart);
    out.push(JSON.stringify(pending.rec));
    n++;
    pending = null;
  };
  for (const l of lines) {
    if (l.startsWith('|turn|') || l.startsWith('|win|')) flush();
    tr.feed(l);
    if (l.startsWith('|turn|')) {
      const activeAtStart = {};
      for (const s of ['p1', 'p2']) activeAtStart[s] = tr.sides[s].active.map(m => (m && !m.fainted ? m.name : null));
      pending = {
        evStart: tr.events.length,
        activeAtStart,
        rec: {g: rec.id, turn: tr.turn, winner, rating, state: snapshot(tr, sheets, brought)},
      };
    }
  }
  return n ? null : 'no turns';
}

async function main() {
  const fs = require('fs');
  const readline = require('readline');
  const [inp, outp] = process.argv.slice(2);
  const max = process.argv.includes('--max') ? +process.argv[process.argv.indexOf('--max') + 1] : Infinity;
  const ws = fs.createWriteStream(outp);
  const rl = readline.createInterface({input: fs.createReadStream(inp), crlfDelay: Infinity});
  const why = {};
  let games = 0;
  let ok = 0;
  let rows = 0;
  for await (const line of rl) {
    if (!line.trim()) continue;
    if (games >= max) break;
    games++;
    const out = [];
    let err;
    try {
      err = ingest(JSON.parse(line), out);
    } catch (e) {
      err = 'error: ' + String(e.message || e).slice(0, 60);
    }
    if (err) {
      const k = err.split(' ')[0];
      why[k] = (why[k] || 0) + 1;
      continue;
    }
    ok++;
    rows += out.length;
    if (!ws.write(out.join('\n') + '\n')) await new Promise(r => ws.once('drain', r));
  }
  ws.end();
  process.stderr.write(`${inp}: ${games} battles, ${ok} used, ${rows} turns; skipped ${JSON.stringify(why)}\n`);
}

module.exports = {playerNames, ingest, actions, ratings, speciesId};
if (require.main === module) main();
