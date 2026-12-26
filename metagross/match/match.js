#!/usr/bin/env node
'use strict';
// A paired match between two players in Pokémon Showdown with closed team sheets, each playing through its own harness.
//
//   SHOWDOWN_DIR=... node match.js PART PARTS      (run every PART of 0..PARTS-1, one process each) with, in the environment:
//     A, B            the two checkouts' engine folders (their harness/ plays); A's battle.js referees
//     A_SPEC, B_SPEC  harness/engine_player.js specs; MEM in them becomes a memory file that starts empty every BLOCK pairs
//     A_KEY, B_KEY    names in the results     TEAMS  team file     PAIRS  pairs in all     SEED     OUT  results folder
//     FIRST=1         every pair has the file's first team on one side, the others taking turns against it (one matchup at a time)
//     BLOCK           pairs a memory lasts (default 50)     UNTIL  unix time after which no new pair starts
//
// A pair is two games: teams (i, j) and then (j, i), so each player has each team once, and p1 changes hands too.
// Stopped, it carries on with the next unfinished pair.
const fs = require('fs'), path = require('path');
const E = process.env, [part, parts] = process.argv.slice(2).map(Number), at = (d, f) => require(path.join(path.resolve(d), 'harness', f));
const {runBattle} = at(E.REF || E.A, 'battle.js'), {loadTeams} = at(E.A, 'lib/teams'), {rng, hashSeed} = at(E.A, 'lib/stats');
const K = [E.A_KEY, E.B_KEY], teams = loadTeams(E.TEAMS), PAIRS = +E.PAIRS, SEED = E.SEED || '1', BLOCK = +(E.BLOCK || 50);
fs.mkdirSync(path.join(E.OUT, 'mem'), {recursive: true});
// Ceiling tests: MG_CHEAT tells player A what it couldn't know, read off the referee's battle. "sp": their stat points and natures;
// "backs": which two they kept in the back. (Their items, moves and abilities together: give A an `ots` spec; one of them alone:
// "items", "moves", "abil" in a comma list.) THINK=1 keeps each engine's own win chance per decision in the game's row.
if (E.MG_CHEAT) {
  const S = at(E.A, 'state.js'), build = S.StateBuilder.prototype.build, id = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  S.StateBuilder.prototype.build = function (req, inf) {
    const st = build.call(this, req, inf), c = this.ctx, truth = c.memo.cheat;
    if (!st || !truth) return st;
    const foe = st.sides[c.side === 'p1' ? 1 : 0], base = x => S.baseSpeciesOf(x);
    if (E.MG_CHEAT.includes('sp')) for (const p of foe.pokemon) {
      const set = truth.find(t => base(t.species) === p.baseSpecies); if (!set) continue;
      p.nature = id(set.nature || 'serious'); p.sp = Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].map(k => [k, (set.evs && set.evs[k]) || 0]));
    }
    // their items, their moves or their abilities alone (cts spec; what an ots spec gives together), to price each unknown apart
    const part3 = ['items', 'moves', 'abil'].filter(k => E.MG_CHEAT.split(',').includes(k));
    if (part3.length) for (const p of foe.pokemon) {
      const set = truth.find(t => base(t.species) === p.baseSpecies); if (!set) continue;
      if (part3.includes('items') && p.item === '?') p.item = id(set.item);
      if (part3.includes('abil') && !p.ability) p.ability = id(set.ability);
      if (part3.includes('moves')) for (const m of (set.moves || []).map(id)) if (!p.moves.includes(m)) p.moves.push(m);
    }
    if (E.MG_CHEAT.includes('backs') && !req.teamPreview && foe.pokemon.length > 4) {
      const four = c.battle.sides[c.side === 'p1' ? 1 : 0].pokemon.map(p => base(p.set.species));
      const own = foe.pokemon.map((p, i) => (four.includes(p.baseSpecies) && !p.revealed && p.active === null && !p.fainted ? i : -1)).filter(i => i >= 0);
      if (own.length) foe.backs = [[own, 1]];
    }
    return st;
  };
}
const file = path.join(E.OUT, `games.${part}.jsonl`);
const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const n = {}; for (const r of lines) n[r.pair] = (n[r.pair] || 0) + 1;
const done = new Set(Object.keys(n).filter(k => n[k] === 2).map(Number));
// a pair cut in half is played again from its start
fs.writeFileSync(file, lines.filter(r => done.has(r.pair)).map(r => JSON.stringify(r) + '\n').join(''));

(async () => {
  let players = null, mem = null, block = -1;
  for (let pair = part; pair < PAIRS; pair += parts) {
    if (done.has(pair)) continue;
    if (Date.now() / 1000 > +(E.UNTIL || Infinity)) break;
    const b = Math.floor(pair / parts / BLOCK);
    if (b !== block) {
      if (players) for (const p of players) await p.close();
      mem = K.map(k => path.resolve(E.OUT, 'mem', `${k}.${part}.${b}.json`));
      players = [E.A, E.B].map((d, x) => at(d, 'engine_player.js').fromSpec(E[x ? 'B_SPEC' : 'A_SPEC'].replace('MEM', mem[x])));
      block = b;
    }
    const r = rng(hashSeed(`${SEED}:${pair}`)), i = E.FIRST ? 0 : r.int(teams.length); let j = r.int(teams.length - 1); if (j >= i) j++;
    const rows = [];
    for (const g of [0, 1]) {
      const [ta, tb] = g ? [j, i] : [i, j], sides = (pair + g) % 2 ? [1, 0] : [0, 1], memo = [], slow = [0, 0], slowPv = [0, 0], took = [[], []];
      const before = players.map(p => ({...p.stats})), t0 = Date.now();
      const spy = z => ({
        choose: async (q, c) => { memo[z] = c.memo; if (!z && E.MG_CHEAT) c.memo.cheat = teams[tb].sets; const t = Date.now(), a = await players[z].choose(q, c), ms = Date.now() - t; if (q.teamPreview) slowPv[z] = Math.max(slowPv[z], ms); else { slow[z] = Math.max(slow[z], ms); took[z].push(ms); } return a; },
        endGame: (c, w) => players[z].endGame && players[z].endGame(c, w)});
      const spec = sides.map(z => ({name: K[z], team: teams[z ? tb : ta].sets, player: spy(z)}));
      const res = await runBattle({seed: `${SEED}:${pair}:${g}`, p1: spec[0], p2: spec[1], keepLog: !!E.LOGS});
      const w = {p1: K[sides[0]], p2: K[sides[1]]}[res.winner] || null;
      rows.push({pair, g, teams: [teams[ta].name, teams[tb].name], p1: K[sides[0]], winner: w, turns: res.turns, seconds: Math.round((Date.now() - t0) / 100) / 10,
        slow, slowPv, moves: took.map(x => x.length), mean: took.map(x => Math.round(x.reduce((s, y) => s + y, 0) / Math.max(1, x.length))),
        trouble: Object.fromEntries(K.map((k, z) => [k, Object.fromEntries(['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts'].map(s => [s, (players[z].stats[s] || 0) - (before[z][s] || 0)]).filter(y => y[1]))])),
        ...(E.THINK ? {think: memo.map(m => ((m && m.thinking) || []).map(t => { const v = /value ([0-9.]+)/.exec((t.info || []).join(' ')); return [t.turn, v ? +v[1] : null, t.preview ? 1 : 0]; }))} : {}),
        why: memo.flatMap((m, z) => ((m && m.thinking) || []).filter(t => t.why).map(t => `${K[z]} turn ${t.turn}: ${t.why}`))});
      if (E.LOGS) fs.appendFileSync(path.join(E.OUT, `logs.${part}.jsonl`), JSON.stringify({pair, g, p1: K[sides[0]], log: res.log || res.logs || null}) + '\n');
    }
    fs.appendFileSync(file, rows.map(x => JSON.stringify(x) + '\n').join(''));
  }
  if (players) for (const p of players) await p.close();
  process.exit(0);
})().catch(e => { console.error(`part ${part}:`, e); process.exit(1); });
