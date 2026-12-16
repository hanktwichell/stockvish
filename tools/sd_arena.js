#!/usr/bin/env node
'use strict';
// Matches in real Showdown between harness players and the engine:
//   node tools/sd_arena.js --p1 eng:300 --p2 heuristic --games 100 [--jobs 4] [--teams teams/sample] [--seed 1]
// Players: everything harness/players.js knows, plus "eng[:MS][:ots|cts][:tN]" (tools/engine_player.js).
const path = require('path');
const {runMatch, report} = require('../harness/battle');
const {makePlayer} = require('../harness/players');
const {loadTeams} = require('../harness/lib/teams');
const {fromSpec} = require('./engine_player');

const make = spec => spec.startsWith('eng') ? fromSpec(spec) : makePlayer(spec);

function args() {
  const a = {p1: 'eng:300', p2: 'heuristic', games: 20, seed: 1, jobs: 1, teams: path.join(__dirname, '..', 'teams', 'sample')};
  const v = process.argv.slice(2);
  for (let i = 0; i < v.length; i++) {
    const k = v[i].replace(/^--/, '');
    a[k] = /^\d+$/.test(v[i + 1]) ? +v[++i] : v[++i];
  }
  return a;
}

async function shard(a, start, games, onGame) {
  const teams = loadTeams(a.teams);
  const A = make(a.p1), B = make(a.p2);
  const s = await runMatch({makeA: () => A, makeB: () => B, nameA: a.p1, nameB: a.p2, games, start, teamsA: teams,
    teamsB: teams, seed: a.seed, logsDir: a.logs, onGame});
  return {s, stats: [A.stats, B.stats]};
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
  const per = Math.ceil(a.games / a.jobs);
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
