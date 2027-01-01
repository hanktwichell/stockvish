#!/usr/bin/env node
'use strict';
// series.js RUN ARM: one run of the reader's real test: GAMES games in a row in Pokémon Showdown with the same pair of teams, our build against one engine that remembers nothing. Our side keeps its memory (and, in the arm `read`, what it learned of their replies) through the run and starts it empty.
// In the environment: OURS, FOE  engine folders (each side plays through its own harness)   OURS_OTS, OURS_CTS, FOE_OTS, FOE_CTS  specs; MEM in ours becomes the run's memory file; in the arm `read` `:rd=DIR` is added
//   TEAMS, SEED, GAMES (100), OUT, SHOWDOWN_DIR   WARM teams of the warm-up (../../../match/warm.txt)
// As in the simulator (../src/main.rs, `same`): runs 0, 1, 4, 5, ... with open sheets, the others closed; runs 2k and 2k + 1 have the same two teams, swapped; the seat changes with every game. Both arms get the same teams and seeds.
// Stopped, it goes on after the last whole game: what both files held then is kept beside them.
const fs = require('fs'), path = require('path'), E = process.env, run = +process.argv[2], ARM = process.argv[3]; if (!['read', 'twin'].includes(ARM)) throw new Error('ARM');
E.ENGINE = E.OURS; const {chosen, compare, fresh} = require('./truth'), at = (d, f) => require(path.join(path.resolve(d), 'harness', f)), {runBattle} = at(E.OURS, 'battle.js'), {loadTeams} = at(E.OURS, 'lib/teams'), {rng, hashSeed} = at(E.OURS, 'lib/stats');
const GAMES = +(E.GAMES || 100), teams = loadTeams(E.TEAMS), name = `${ARM}.${run}`, file = path.join(E.OUT, `${name}.jsonl`), W = path.join(E.OUT, 'state', name), OK = W + '.ok', open = run % 4 < 2; fs.mkdirSync(E.OUT, {recursive: true});
const copy = (a, b) => { fs.rmSync(b, {recursive: true, force: true}); fs.cpSync(a, b, {recursive: true}); };
let rows = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : []; const at0 = fs.existsSync(path.join(OK, 'n')) ? +fs.readFileSync(path.join(OK, 'n'), 'utf8') : 0;
// the kept state is that after game at0 - 1; rows beyond it are played again
rows = rows.slice(0, at0); if (rows.length !== at0) throw new Error(`${name}: ${rows.length} rows, state of ${at0} games`); fs.writeFileSync(file, rows.map(r => JSON.stringify(r) + '\n').join('')); if (at0 >= GAMES) process.exit(0); if (at0) copy(OK, W); else { fs.rmSync(W, {recursive: true, force: true}); fs.mkdirSync(W, {recursive: true}); }
const pick = rng(hashSeed(`${E.SEED}:teams:${run >> 1}`)), i = pick.int(teams.length); let j = pick.int(teams.length - 1); if (j >= i) j++; const [x, y] = run % 2 ? [j, i] : [i, j];
const ours = at(E.OURS, 'engine_player.js').fromSpec((open ? E.OURS_OTS : E.OURS_CTS).replace('MEM', path.join(path.resolve(W), 'mem.json')) + (ARM === 'read' ? `:rd=${path.resolve(W)}/rd` : '')), foe = at(E.FOE, 'engine_player.js').fromSpec(open ? E.FOE_OTS : E.FOE_CTS), players = [ours, foe];
async function warm() { const cold = loadTeams(E.WARM || path.join(__dirname, '../../../match/warm.txt')), n = [0, 0], quick = z => ({choose: async (q, c) => { if (n[z] >= 2 || (n[z] && q.forceSwitch)) return 'default'; n[z]++; return players[z].choose(q, c); }});
  await runBattle({seed: `warm:${run}`, p1: {name: 'warm1', team: cold[0].sets, player: quick(0)}, p2: {name: 'warm2', team: cold[1].sets, player: quick(1)}}); if (n.some(x => x < 2) || players.some(p => p.stats.fallbacks || p.stats.crashes || p.stats.timeouts)) throw new Error(`warm-up failed: ${JSON.stringify(players.map(p => p.stats))}`); }
const turnOf = c => { const l = c.log().filter(l => l.startsWith('|turn|')).pop(); return l ? +l.slice(6) : 0; };
(async () => { await warm();
  for (let g = at0; g < GAMES; g++) {
    const me = g % 2, seats = me ? [1, 0] : [0, 1], memo = [], slow = [0, 0], slowPv = [0, 0], whole = [0, 0], n = [0, 0], truth = {}, before = players.map(p => ({...p.stats})), t0 = Date.now(); let log = null;
    const spy = z => ({choose: async (q, c) => { memo[z] = c.memo; const t = Date.now(), a = await players[z].choose(q, c), ms = Date.now() - t; if (q.teamPreview) { slowPv[z] = Math.max(slowPv[z], ms); return a; } n[z]++; whole[z] = c.error ? whole[z] + ms : ms; slow[z] = Math.max(slow[z], whole[z]); if (z === 1 && q.active && !q.forceSwitch) truth[turnOf(c)] = chosen(q, a); return a; },
      endGame: async (c, w) => { if (z === 0) log = c.log().slice(); const t = Date.now(); if (players[z].endGame) await players[z].endGame(c, w); if (z === 0) memo.after = Date.now() - t; }});
    const res = await runBattle({seed: `${E.SEED}:${run}:${g}`, p1: {name: ['ours', 'foe'][seats[0]], team: teams[[x, y][seats[0]]].sets, player: spy(seats[0])}, p2: {name: ['ours', 'foe'][seats[1]], team: teams[[x, y][seats[1]]].sets, player: spy(seats[1])}, keepLog: false});
    const count = fresh(); for (const [turn, ...w] of memo[0].replies || []) if (truth[turn]) compare(count, w, truth[turn], log, {turn}); const info = (memo[0].thinking || []).flatMap(t => t.info || []).map(l => /^read games (\d+) way (\d+) other (\d) us (\d+)/.exec(l)).filter(Boolean);
    const row = {run, g, arm: ARM, sheets: open ? 'ots' : 'cts', teams: [teams[x].name, teams[y].name], me: `p${me + 1}`, won: res.winner ? +(res.winner === `p${me + 1}`) : 0.5, turns: res.turns, seconds: Math.round((Date.now() - t0) / 100) / 10, slow, slowPv, moves: n, after: memo.after,
      trouble: players.map((p, z) => Object.fromEntries(['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts'].map(s => [s, (p.stats[s] || 0) - (before[z][s] || 0)]).filter(y => y[1])))};
    if (ARM === 'read') Object.assign(row, {way: info.length ? +info[0][2] : null, other: info.filter(x => x[3] === '1').length, us: Math.max(0, ...info.map(x => +x[4])), learned: memo[0].learned || null, log: ['replies', 'replies full', 'replies part', 'replies nothing'].map(k => count[k]), wrong: count.wrong, show: count.show});
    fs.appendFileSync(file, JSON.stringify(row) + '\n'); fs.writeFileSync(path.join(W, 'n'), String(g + 1)); copy(W, OK + '.new'); fs.rmSync(OK, {recursive: true, force: true}); fs.renameSync(OK + '.new', OK); }
  for (const p of players) await p.close(); fs.rmSync(W, {recursive: true, force: true}); process.exit(0);
})().catch(e => { console.error(`run ${name}:`, e); process.exit(1); });
