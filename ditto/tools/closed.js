#!/usr/bin/env node
'use strict';
// Random Doubles replays into positions as each player knew them, with what the other one really did: the input of `lab` (src/bin/lab.rs).
//
//   node ditto/tools/closed.js GAMES.jsonl OUT.jsonl [--since 2026-12-25] [--until DATE] [--max N]
//
// GAMES: engine/tools/logs/fetch_replays.py. One line a turn and side: {g, turn, me, win, bot, rating, state (as the finished game shows it), closed (as `me` knew it), acts}.
// The other side is always a person: a side facing one of our own programs, or a player with "bot" in the name, is left out. `bot`: `me` is one of our own.
// No names are written.
process.env.VGC_FORMAT ||= 'gen9championsrandomdoublesbattle';
const fs = require('fs');
const path = require('path');
const {ingest} = require(path.join(__dirname, '..', '..', 'engine', 'tools', 'logs', 'ingest_random.js'));

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const [inp, outp] = args;
const time = x => (x ? Date.parse(x) / 1000 : null);
const since = time(opt('since')) ?? 0, until = time(opt('until')) ?? Infinity, max = +opt('max', 'Infinity');
const program = name => /stockvish|\bbot\b|bot$|^bot/i.test(name);

const fd = fs.openSync(outp, 'w');
let games = 0, sides = 0, rows = 0, ours = 0;
const why = {};
for (const line of fs.readFileSync(inp, 'utf8').split('\n')) {
  if (!line || games >= max) continue;
  const rec = JSON.parse(line);
  if (rec.t < since || rec.t >= until) continue;
  games++;
  const name = [1, 2].map(k => (new RegExp(`^\\|player\\|p${k}\\|([^|\\n]*)`, 'm').exec(rec.log) || [])[1] || '');
  for (const me of [0, 1]) {
    if (program(name[1 - me])) continue;
    // ingest() draws the side it writes `closed` for by the game's ID: try endings of the ID until it draws ours
    let out, err = 'side';
    for (let k = 0; k < 40 && err === 'side'; k++) {
      out = [];
      try { err = ingest({...rec, id: `${rec.id}~${k}`}, out, {closed: true}); } catch (e) { err = 'error: ' + String(e.message || e).slice(0, 60); }
      if (!err && JSON.parse(out[0]).closed.side !== me) err = 'side';
    }
    if (err) { why[err] = (why[err] || 0) + 1; continue; }
    sides++;
    const bot = /stockvish/i.test(name[me]);
    if (bot) ours++;
    for (const l of out) {
      const r = JSON.parse(l);
      fs.writeSync(fd, JSON.stringify({g: rec.id, t: rec.t, turn: r.turn, me, win: +(r.winner === me), bot, rating: r.rating, state: r.state, closed: r.closed.x, acts: r.acts}) + '\n');
      rows++;
    }
  }
}
fs.closeSync(fd);
console.error(`${games} games, ${sides} sides (${ours} of them our own programs), ${rows} positions; left out ${JSON.stringify(why)}`);
