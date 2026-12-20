#!/usr/bin/env node
'use strict';
// Matches in real Showdown between harness players and the engine:
//   node tools/sd_arena.js --p1 eng:300 --p2 heuristic --games 100 [--jobs 4] [--teams teams/sample] [--seed 1]
// Players: everything harness/players.js knows, plus "eng[:MS][:ots|cts][:tN]" (tools/engine_player.js).
const path = require('path');
const {runBattle, report} = require('../harness/battle');
const {makePlayer} = require('../harness/players');
const {loadTeams} = require('../harness/lib/teams');
const {fromSpec} = require('./engine_player');

// "harness:SPEC" runs the ladder's player (harness/engine_player.js) as the ladder does; "eng..." this folder's
// "pilot:STYLE" the team builder's heuristic pilots (teambuilder/showdown/pilots.cjs), as the ladder runs them
const make = spec => spec.startsWith('harness:') ? require('../harness/engine_player').fromSpec(spec.slice(8))
  : spec.startsWith('pilot:') ? require('../../teambuilder/showdown/pilots.cjs').makePilot(spec.slice(6))
  : spec.startsWith('eng') ? fromSpec(spec) : makePlayer(spec);

function args() {
  const a = {p1: 'eng:300', p2: 'heuristic', games: 20, seed: 1, jobs: 1, teams: path.join(__dirname, '..', 'teams', 'sample')};
  const v = process.argv.slice(2);
  for (let i = 0; i < v.length; i++) {
    const k = v[i].replace(/^--/, '');
    if (k === 'fixed' || k === 'verbose') { a[k] = true; continue; }
    a[k] = /^\d+$/.test(v[i + 1]) ? +v[++i] : v[++i];
  }
  return a;
}

// Games come in pairs with the same two teams and battle seed, each player using each team once (A as p1 with
// the first team, then A as p2 with the second), so the teams' matchup cancels out.
async function shard(a, start, games, onGame) {
  const teams = loadTeams(a.teams);
  // --team1 FILE: player A's teams (then B plays the --teams pool); games still come in team-swapped pairs unless
  // --fixed (A always has its own team)
  const teamsA = a.team1 ? loadTeams(a.team1) : teams;
  const A = make(a.p1), B = make(a.p2);
  const {hashSeed, rng} = require('../harness/lib/stats');
  const fs = require('fs');
  for (let g = start; g < start + games; g++) {
    const pair = Math.floor(g / 2);
    const r = rng(hashSeed(`pairs:${a.seed}:${pair}`));
    const t1 = teamsA[r.int(teamsA.length)], t2 = teams[r.int(teams.length)];
    const second = g % 2 === 1;
    // first game: A (p1) has t1, B (p2) t2; second: B (p1) has t1, A (p2) t2 (with --fixed: A keeps t1, as p2)
    const swapTeams = second && !a.fixed;
    const pA = {name: 'A ' + a.p1, team: swapTeams ? t2.sets : t1.sets, player: A};
    const pB = {name: 'B ' + a.p2, team: swapTeams ? t1.sets : t2.sets, player: B};
    const res = await runBattle({seed: `${a.seed}:${pair}`, p1: second ? pB : pA, p2: second ? pA : pB, keepLog: !!a.logs});
    const aSide = second ? 'p2' : 'p1';
    const winner = res.winner === '' ? 'tie' : res.winner === aSide ? 'A' : 'B';
    const rec = {game: g, winner, turns: res.turns, errors: res.errors.length, teams: [t1.name, t2.name]};
    if (a.logs) {
      fs.mkdirSync(a.logs, {recursive: true});
      fs.writeFileSync(`${a.logs}/game${String(g).padStart(4, '0')}.json`, JSON.stringify({...rec, aSide, errorList: res.errors, log: res.log}));
    }
    onGame(rec);
  }
  if (A.close) A.close();
  if (B.close) B.close();
  return {stats: [A.stats, B.stats]};
}

async function main() {
  const {isMainThread, Worker, parentPort, workerData} = require('worker_threads');
  if (!isMainThread) {
    const {a, start, games} = workerData;
    const r = await shard(a, start, games, rec => parentPort.postMessage({rec}));
    parentPort.postMessage({done: true, stats: r.stats});
    return;
  }
  const a = args();
  const t0 = Date.now();
  const sum = {games: 0, aWins: 0, bWins: 0, ties: 0, turns: 0, errors: 0};
  const stats = [];
  const per = Math.ceil(a.games / a.jobs / 2) * 2; // whole pairs per job
  await Promise.all(Array.from({length: a.jobs}, (_, j) => new Promise((res, rej) => {
    const games = Math.min(per, a.games - j * per);
    if (games <= 0) return res();
    const w = new Worker(__filename, {workerData: {a, start: j * per, games}});
    w.on('message', m => {
      if (m.rec) {
        const r = m.rec;
        sum.games++; sum.turns += r.turns; sum.errors += r.errors;
        if (r.winner === 'A') sum.aWins++; else if (r.winner === 'B') sum.bWins++; else sum.ties++;
        if (a.verbose) console.error(`game ${r.game}: ${r.winner} ${r.turns} turns`);
      } else if (m.done) { stats.push(m.stats); res(); }
    });
    w.on('error', rej);
  })));
  console.log(report(a.p1, a.p2, sum));
  console.log('player stats', JSON.stringify(stats), `${((Date.now() - t0) / 1000).toFixed(0)}s`);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
