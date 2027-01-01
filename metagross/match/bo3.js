#!/usr/bin/env node
'use strict';
// A paired match in sets of three with open team sheets, as on Showdown's best-of-three ladder, each player through its own harness.
//
//   SHOWDOWN_DIR=... node bo3.js PART PARTS      (run every PART of 0..PARTS-1, one process each) with, in the environment:
//     A, B            the two checkouts' engine folders (their harness/ plays); REF's battle.js referees (default A's): it must put the
//                     natures on the sheets, as the ladder does
//     A_SPEC, B_SPEC  harness/engine_player.js specs (`ots` in them); MEM in them becomes a memory file
//     A_KEY, B_KEY    names in the results     TEAMS  team file     PAIRS  pairs of sets in all     SEED     OUT  results folder
//     STOP=1          a set ends when one side has two wins, as on the ladder (default: all three games are played, as in versus/)
//     UNTIL           unix time after which no new pair starts     LOGS=1  keep Showdown's logs (never commit them)
//
// A pair is two sets: teams (i, j) for three games, then (j, i) for three games, so each player has each team for one set. Player 1
// changes hands every game. In every set both players have a new name, so all that a player with a memory knows of the other is the
// earlier games of this set, as when two strangers meet on the ladder. The teams of pair P are those of match.js's pair P with the same SEED.
// Stopped, it carries on with the next unfinished pair; a pair cut short is played again from its start (under new names, so that
// nothing is remembered of the cut one).
const fs = require('fs'), path = require('path');
const E = process.env, [part, parts] = process.argv.slice(2).map(Number), at = (d, f) => require(path.join(path.resolve(d), 'harness', f));
const {runBattle} = at(E.REF || E.A, 'battle.js'), {loadTeams} = at(E.A, 'lib/teams'), {rng, hashSeed} = at(E.A, 'lib/stats');
const K = [E.A_KEY, E.B_KEY], teams = loadTeams(E.TEAMS), PAIRS = +E.PAIRS, SEED = E.SEED || '1', STOP = E.STOP === '1';
const TROUBLE = ['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts'];
fs.mkdirSync(path.join(E.OUT, 'mem'), {recursive: true});
const file = path.join(E.OUT, `games.${part}.jsonl`);
const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const done = new Set(lines.filter(r => r.last).map(r => r.pair));   // the last game of a pair says so
fs.writeFileSync(file, lines.filter(r => done.has(r.pair)).map(r => JSON.stringify(r) + '\n').join(''));
const run = Date.now().toString(36).slice(-5);   // this start of the process, in the names

(async () => {
  // one memory file for each start: nothing of an earlier start, or of a pair cut short, is known
  const mem = K.map(k => path.resolve(E.OUT, 'mem', `${k}.${part}.${run}.json`));
  const players = [E.A, E.B].map((d, x) => at(d, 'engine_player.js').fromSpec(E[x ? 'B_SPEC' : 'A_SPEC'].replace('MEM', mem[x])));
  for (let pair = part; pair < PAIRS; pair += parts) {
    if (done.has(pair)) continue;
    if (Date.now() / 1000 > +(E.UNTIL || Infinity)) break;
    const r = rng(hashSeed(`${SEED}:${pair}`)), i = r.int(teams.length); let j = r.int(teams.length - 1); if (j >= i) j++;
    const rows = [], logs = [];
    for (const set of [0, 1]) {
      const [ta, tb] = set ? [j, i] : [i, j], name = K.map(k => `${k}x${pair}s${set}r${run}`), wins = [0, 0];
      for (let n = 0; n < 3 && !(STOP && Math.max(...wins) === 2); n++) {
        const sides = (pair + set + n) % 2 ? [1, 0] : [0, 1], memo = [], slow = [0, 0], slowPv = [0, 0], took = [[], []];
        const before = players.map(p => ({...p.stats})), t0 = Date.now();
        const spy = z => ({
          choose: async (q, c) => { memo[z] = c.memo; const t = Date.now(), a = await players[z].choose(q, c), ms = Date.now() - t; if (q.teamPreview) slowPv[z] = Math.max(slowPv[z], ms); else { slow[z] = Math.max(slow[z], ms); took[z].push(ms); } return a; },
          endGame: (c, w) => players[z].endGame && players[z].endGame(c, w)});
        const spec = sides.map(z => ({name: name[z], team: teams[z ? tb : ta].sets, player: spy(z)}));
        const res = await runBattle({seed: `${SEED}:${pair}:${set}:${n}`, p1: spec[0], p2: spec[1], keepLog: !!E.LOGS});
        const z = {p1: sides[0], p2: sides[1]}[res.winner], w = z === undefined ? null : K[z];
        if (z !== undefined) wins[z]++;
        rows.push({pair, set, n, teams: [teams[ta].name, teams[tb].name], p1: K[sides[0]], winner: w, turns: res.turns, seconds: Math.round((Date.now() - t0) / 100) / 10,
          slow, slowPv, moves: took.map(x => x.length), mean: took.map(x => Math.round(x.reduce((s, y) => s + y, 0) / Math.max(1, x.length))),
          // what each side remembered of the other as the game began (games of this set), for those that keep a memory
          met: Object.fromEntries(K.map((k, y) => [k, memo[y] && memo[y].memEntry ? memo[y].memEntry.n : 0])),
          trouble: Object.fromEntries(K.map((k, y) => [k, Object.fromEntries(TROUBLE.map(s => [s, (players[y].stats[s] || 0) - (before[y][s] || 0)]).filter(x => x[1]))])),
          why: memo.flatMap((m, y) => ((m && m.thinking) || []).filter(t => t.why).map(t => `${K[y]} turn ${t.turn}: ${t.why}`))});
        if (E.LOGS) logs.push({pair, set, n, p1: K[sides[0]], log: res.log || res.logs || null});
      }
    }
    rows[rows.length - 1].last = true;
    if (E.LOGS) fs.appendFileSync(path.join(E.OUT, `logs.${part}.jsonl`), logs.map(x => JSON.stringify(x) + '\n').join(''));
    fs.appendFileSync(file, rows.map(x => JSON.stringify(x) + '\n').join(''));
  }
  for (const p of players) await p.close();
  process.exit(0);
})().catch(e => { console.error(`part ${part}:`, e); process.exit(1); });
