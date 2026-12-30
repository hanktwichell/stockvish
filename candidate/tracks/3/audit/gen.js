'use strict';
// gen.js HARNESS TEAMS.txt OUT.jsonl FIRST COUNT: games of g3 against itself in local Showdown, input logs kept. Odd games closed sheets, even open. SEED, SPEC_TAIL, NEW_SH in the environment.
const fs = require('fs'), path = require('path');
const [H, TEAMS, OUT, FIRST, COUNT] = process.argv.slice(2);
const at = f => require(path.join(path.resolve(H), f));
const {runBattle} = at('battle.js'), {loadTeams} = at('lib/teams'), {rng, hashSeed} = at('lib/stats'), {fromSpec} = at('engine_player.js');
const teams = loadTeams(TEAMS), MS = +(process.env.MS || 300), SEED = +process.env.SEED;
(async () => {
  const have = new Set(fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).game) : []);
  for (let g = +FIRST; g < +FIRST + +COUNT; g++) {
    if (have.has(g)) continue;
    const mode = g % 2 ? 'cts' : 'ots', r = rng(hashSeed(`${SEED}:${g}`)), i = r.int(teams.length);
    let j = r.int(teams.length - 1); if (j >= i) j++;
    const spec = `eng:${MS}:${mode}:pv=1000:ad:again=300:path=${process.env.NEW_SH}`;
    const players = [fromSpec(spec), fromSpec(spec)];
    const res = await runBattle({seed: `${SEED}:${g}`, p1: {name: 'a', team: teams[i].sets, player: players[0]}, p2: {name: 'b', team: teams[j].sets, player: players[1]}});
    const bad = players.map(p => ({f: p.stats.fallbacks, c: p.stats.crashes, t: p.stats.timeouts, r: p.stats.rejected}));
    for (const p of players) await p.close();
    fs.appendFileSync(OUT, JSON.stringify({game: g, mode, teams: [i, j], inputLog: res.inputLog, turns: res.turns, bad}) + '\n');
  }
})().catch(e => { console.error(e); process.exit(1); });
