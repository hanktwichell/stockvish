#!/usr/bin/env node
'use strict';
// An engine against one member of the panel in real Pokémon Showdown, each side through its own harness: the pairing,
// the seeds and the record of metagross/match/match.js (so match/score.py reads the result), and a member may also be
// one of the harness's own players (`heuristic`, `heuristic-cts`, `random`: engine/harness/players.js).
//
//   SHOWDOWN_DIR=... node showdown.js PART PARTS    with, in the environment:
//     A, B            engine folders (their harness/ plays); A's battle.js referees
//     A_SPEC, B_SPEC  player specs; MEM in them becomes a memory file      A_KEY, B_KEY  names in the results
//     TEAMS, PAIRS, SEED, OUT     UNTIL  unix time after which no new pair starts
// A pair is two games with the teams swapped; a stopped run carries on with the next unfinished pair.
const fs = require('fs'), path = require('path');
const E = process.env, [part, parts] = process.argv.slice(2).map(Number), at = (d, f) => require(path.join(path.resolve(d), 'harness', f));
const {runBattle} = at(E.A, 'battle.js'), {loadTeams} = at(E.A, 'lib/teams'), {rng, hashSeed} = at(E.A, 'lib/stats');
const K = [E.A_KEY, E.B_KEY], teams = loadTeams(E.TEAMS), PAIRS = +E.PAIRS, SEED = E.SEED || '1';
fs.mkdirSync(path.join(E.OUT, 'mem'), {recursive: true});
const file = path.join(E.OUT, `games.${part}.jsonl`);
const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const n = {}; for (const r of lines) n[r.pair] = (n[r.pair] || 0) + 1;
const done = new Set(Object.keys(n).filter(k => n[k] === 2).map(Number));
fs.writeFileSync(file, lines.filter(r => done.has(r.pair)).map(r => JSON.stringify(r) + '\n').join(''));
const make = (dir, spec, k) => at(dir, 'players.js').makePlayer(spec.replace('MEM', path.resolve(E.OUT, 'mem', `${k}.${part}.json`)));

(async () => {
  const players = [make(E.A, E.A_SPEC, K[0]), make(E.B, E.B_SPEC, K[1])];
  for (let pair = part; pair < PAIRS; pair += parts) {
    if (done.has(pair)) continue;
    if (Date.now() / 1000 > +(E.UNTIL || Infinity)) break;
    const r = rng(hashSeed(`${SEED}:${pair}`)), i = r.int(teams.length); let j = r.int(teams.length - 1); if (j >= i) j++;
    const rows = [];
    for (const g of [0, 1]) {
      const [ta, tb] = g ? [j, i] : [i, j], sides = (pair + g) % 2 ? [1, 0] : [0, 1], slow = [0, 0], slowPv = [0, 0], took = [[], []];
      const before = players.map(p => ({...(p.stats || {})})), t0 = Date.now();
      const spy = z => ({
        choose: async (q, c) => { const t = Date.now(), a = await players[z].choose(q, c), ms = Date.now() - t; if (q.teamPreview) slowPv[z] = Math.max(slowPv[z], ms); else { slow[z] = Math.max(slow[z], ms); took[z].push(ms); } return a; },
        endGame: (c, w) => players[z].endGame && players[z].endGame(c, w)});
      const spec = sides.map(z => ({name: K[z], team: teams[z ? tb : ta].sets, player: spy(z)}));
      const res = await runBattle({seed: `${SEED}:${pair}:${g}`, p1: spec[0], p2: spec[1]});
      const w = {p1: K[sides[0]], p2: K[sides[1]]}[res.winner] || null;
      rows.push({pair, g, teams: [teams[ta].name, teams[tb].name], p1: K[sides[0]], winner: w, turns: res.turns, seconds: Math.round((Date.now() - t0) / 100) / 10,
        slow, slowPv, moves: took.map(x => x.length), mean: took.map(x => Math.round(x.reduce((s, y) => s + y, 0) / Math.max(1, x.length))),
        trouble: Object.fromEntries(K.map((k, z) => [k, Object.fromEntries(['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts'].map(s => [s, ((players[z].stats || {})[s] || 0) - (before[z][s] || 0)]).filter(y => y[1]))]))});
    }
    fs.appendFileSync(file, rows.map(x => JSON.stringify(x) + '\n').join(''));
  }
  for (const p of players) if (p.close) await p.close();
  process.exit(0);
})().catch(e => { console.error(`part ${part}:`, e); process.exit(1); });
