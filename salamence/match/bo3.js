#!/usr/bin/env node
'use strict';
// Best of three with open team sheets, as on the ladder: node bo3.js PART PARTS. Two Salamences (or any two specs), one harness.
//   ENGINE (engine/ folder whose harness plays; A_ENGINE, B_ENGINE: that player's own)  A_SPEC B_SPEC (engine_player.js; MEM = a memory file of its own)  A_KEY B_KEY  TEAMS  SETS  SEED  OUT  SHOWDOWN_DIR
//   Settings that go by environment (SAL_SET ...) belong in a small script that the spec's path= names, one for each engine.
// Sets come in pairs: teams (i, j), then (j, i), and the other side first. A set is up to three games, first to two, sides kept; every set
// has new names, so the memory only spans a set. (After engine/tools/logs/bo3_match.js.) Carries on with the next unfinished set.
const fs = require('fs'), path = require('path'), E = process.env, [part, parts] = process.argv.slice(2).map(Number);
const at = (f, e = E.ENGINE) => require(path.join(path.resolve(e), 'harness', f));
const {runBattle} = at('battle.js'), {loadTeams} = at('lib/teams'), {rng, hashSeed} = at('lib/stats');
const T = loadTeams(E.TEAMS), K = [E.A_KEY, E.B_KEY], file = path.join(E.OUT, `sets.${part}.jsonl`);
fs.mkdirSync(path.join(E.OUT, 'mem'), {recursive: true});
const done = new Set(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).s) : []);
const STATS = ['fallbacks', 'rejected', 'trapped', 'illegal', 'errors', 'timeouts', 'crashes', 'restarts'];
(async () => {
  const P = ['A', 'B'].map((x, z) => at('engine_player.js', E[`${x}_ENGINE`] || E.ENGINE).fromSpec(E[`${x}_SPEC`].replace('MEM', path.resolve(E.OUT, 'mem', `${K[z]}.${part}.${Date.now()}.json`))));
  for (let s = part; s < +E.SETS; s += parts) {
    if (done.has(s)) continue;
    const r = rng(hashSeed(`${E.SEED}:${s >> 1}`)), i = r.int(T.length); let j = r.int(T.length - 1); if (j >= i) j++;
    const t = s % 2 ? [j, i] : [i, j], first = ((s >> 1) + s) % 2 === 0, names = K.map(k => `${k}s${s}`), g = [], w = [0, 0];
    const before = P.map(p => ({...p.stats})), slow = [0, 0], slowPv = [0, 0];
    const spy = z => ({choose: async (q, c) => { const t0 = Date.now(); const a = await P[z].choose(q, c), ms = Date.now() - t0; if (q.teamPreview) slowPv[z] = Math.max(slowPv[z], ms); else slow[z] = Math.max(slow[z], ms); return a; },
      endGame: (c, x) => P[z].endGame && P[z].endGame(c, x)});
    for (let k = 0; k < 3 && Math.max(...w) < 2; k++) {
      const pl = [0, 1].map(z => ({name: names[z], team: T[t[z]].sets, player: spy(z)}));
      const res = await runBattle({seed: `${E.SEED}:${s}:${k}`, p1: pl[first ? 0 : 1], p2: pl[first ? 1 : 0]});
      const x = res.winner ? (res.winner === (first ? 'p1' : 'p2') ? 0 : 1) : null; if (x !== null) w[x]++;
      g.push({winner: x === null ? null : K[x], turns: res.turns});
    }
    fs.appendFileSync(file, JSON.stringify({s, teams: t.map(x => T[x].name), won: w, g, slow, slowPv, trouble: P.map((p, z) => Object.fromEntries(STATS.map(q => [q, (p.stats[q] || 0) - (before[z][q] || 0)]).filter(y => y[1])))}) + '\n');
  }
  for (const p of P) await p.close();
  process.exit(0);
})().catch(e => { console.error(`part ${part}:`, e); process.exit(1); });
