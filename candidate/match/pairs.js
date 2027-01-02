#!/usr/bin/env node
'use strict';
// Garchomp's copy of metagross/match/match.js (7c52c5f27) with one addition: a WARM-UP. Whenever engines are started, both first play the preview and turn 1 of an invented game (WARM, a file with two
// teams nobody plays), so that reading their networks doesn't count in the first real preview. Nothing of it is kept: no result, no memory, no count of faults; a failure there stops the match.
// A paired match between two players in Pokémon Showdown with closed team sheets, each playing through its own harness.
//
//   SHOWDOWN_DIR=... node pairs.js PART PARTS      (run every PART of 0..PARTS-1, one process each) with, in the environment:
//     A, B            the two checkouts' engine folders (their harness/ plays); A's battle.js referees
//     A_SPEC, B_SPEC  harness/engine_player.js specs; MEM in them becomes a memory file that starts empty every BLOCK pairs
//     A_KEY, B_KEY    names in the results     TEAMS  team file     PAIRS  pairs in all     SEED     OUT  results folder
//     ONCE=1          no two teams meet twice within one memory: a pair that came before is drawn again. LIST=1: prints every pair of this part (block, pair, both teams' numbers) and plays nothing
//     BLOCK           pairs a memory lasts (default 50)     UNTIL  unix time after which no new pair starts     WARM  teams of the warm-up (default warm.txt here; 'no': none)
//
//     CLOCK           the record of clock.py, which runs beside the match: a pair with a game during which the machine stood still goes to void.PART.jsonl with that record and is played again with the memories it had before
//                     (exit 75: start the same command again). Nothing else makes a game void. Without CLOCK nothing is looked at
//
// A pair is two games: teams (i, j) and then (j, i), so each player has each team once, and p1 changes hands too.
// Stopped, it carries on with the next unfinished pair. begun.PART.jsonl keeps every start of a game (at the second game with the first one's winner) and, if this program dies, where and in whose
// answer: so a pair played again can be seen afterwards. (An engine that dies doesn't end up there: its harness starts it again, the game goes on, and it counts under trouble.)
const fs = require('fs'), path = require('path'), {stood} = require('./clock'), {refusals, standIn} = require('./refused');
const E = process.env, [part, parts] = process.argv.slice(2).map(Number), at = (d, f) => require(path.join(path.resolve(d), 'harness', f));
const {runBattle} = at(E.REF || E.A, 'battle.js'), {loadTeams} = at(E.A, 'lib/teams'), {rng, hashSeed} = at(E.A, 'lib/stats');
const K = [E.A_KEY, E.B_KEY], teams = loadTeams(E.TEAMS), PAIRS = +E.PAIRS, SEED = E.SEED || '1', BLOCK = +(E.BLOCK || 50);
fs.mkdirSync(path.join(E.OUT, 'mem'), {recursive: true});
const file = path.join(E.OUT, `games.${part}.jsonl`);
const lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
const n = {}; for (const r of lines) n[r.pair] = (n[r.pair] || 0) + 1;
const done = new Set(Object.keys(n).filter(k => n[k] === 2).map(Number));
// a pair cut in half is played again from its start
fs.writeFileSync(file, lines.filter(r => done.has(r.pair)).map(r => JSON.stringify(r) + '\n').join(''));

const draw = (pair, k) => { const r = rng(hashSeed(`${SEED}:${pair}${k ? `:again${k}` : ''}`)), i = r.int(teams.length); let j = r.int(teams.length - 1); if (j >= i) j++; return [i, j]; }, blockOf = pair => Math.floor(pair / parts / BLOCK);
let met = {b: -1};
function drawn(pair) {
  if (E.ONCE !== '1') return draw(pair, 0);
  const b = blockOf(pair); if (met.b !== b) met = {b, seen: new Set(), of: {}};
  for (let p = part + b * BLOCK * parts; p <= pair; p += parts) if (!met.of[p]) { let k = 0, q, key; do { q = draw(p, k++); key = [...q].sort().join(); } while (met.seen.has(key)); met.seen.add(key); met.of[p] = q; }
  return met.of[pair];
}
if (E.LIST === '1') { for (let p = part; p < PAIRS; p += parts) console.log([SEED, part, blockOf(p), p, ...drawn(p)].join(' ')); process.exit(0); }

const note = x => fs.appendFileSync(path.join(E.OUT, `begun.${part}.jsonl`), JSON.stringify(x) + '\n'); let now = {pair: null, g: null};
// the memories as they were before the pair that is being played; a pair begun again starts from them
const keep = path.join(E.OUT, 'mem', `before.${part}.json`), put = (f, t) => { fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f); }, get = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
function memories(pair, mem) { let k = null; try { k = JSON.parse(get(keep)); } catch {} if (k && k.pair === pair) mem.forEach((f, x) => k.mem[x] === null ? fs.rmSync(f, {force: true}) : put(f, k.mem[x])); else put(keep, JSON.stringify({pair, mem: mem.map(get)})); }
/** The machine stood still between t0 and now: what was played of this pair doesn't count. */
async function still(t0, rows) { if (!E.CLOCK) return; const jumps = await stood(E.CLOCK, t0, Date.now()); if (!jumps.length) return; const f = path.join(E.OUT, `void.${part}.jsonl`); fs.appendFileSync(f, JSON.stringify({...now, at: t0, until: Date.now(), void: jumps, rows}) + '\n'); console.error(`pair ${now.pair} game ${now.g}: the machine stood still, played again`); for (const p of players || []) try { await p.close(); } catch {} process.exit(fs.readFileSync(f, 'utf8').split('\n').length > 50 ? 1 : 75); }
let players = null, begun = 0, warmed = null;      // warmed: what the warm-up of the programs now playing took, by side, preview and move; stands in every counted game (`warm`), so that the reader sees that there was one
const cold = E.WARM === 'no' ? [] : loadTeams(E.WARM || path.join(__dirname, 'warm.txt'));
/** One invented game: each engine plans its preview and one turn, then Showdown's default choices end it. The memory file is only read. */
async function warm(players) {
  const t0 = Date.now(), n = [0, 0], slow = [], own = [[], []];
  const quick = z => ({choose: async (q, c) => { if (n[z] >= 2 || (n[z] && q.forceSwitch)) return 'default'; n[z]++; const t = Date.now(), a = await players[z].choose(q, c), ms = Date.now() - t; slow.push(ms); own[z].push(ms); return a; }});
  await runBattle({seed: `warm:${SEED}`, p1: {name: 'warm1', team: cold[0].sets, player: quick(0)}, p2: {name: 'warm2', team: cold[1].sets, player: quick(1)}});
  if (n.some(x => x < 2) || players.some(p => p.stats.fallbacks || p.stats.crashes || p.stats.timeouts)) throw new Error(`warm-up failed: ${JSON.stringify(players.map(p => p.stats))}`);
  console.error(`warm-up: ${slow.join(', ')} ms, ${Date.now() - t0} ms in all`); warmed = own;
}

(async () => {
  let mem = null, block = -1;
  for (let pair = part; pair < PAIRS; pair += parts) {
    if (done.has(pair)) continue;
    if (Date.now() / 1000 > +(E.UNTIL || Infinity)) break;
    const b = blockOf(pair);
    if (b !== block) {
      if (players) for (const p of players) await p.close();
      mem = K.map(k => path.resolve(E.OUT, 'mem', `${k}.${part}.${b}.json`));
      begun = Date.now(); memories(pair, mem); players = [E.A, E.B].map((d, x) => at(d, 'engine_player.js').fromSpec(E[x ? 'B_SPEC' : 'A_SPEC'].replace('MEM', mem[x])));
      block = b; now = {pair, g: 'warm-up'}; warmed = null;
      if (E.WARM !== 'no') { await warm(players); await still(begun, []); }
    } else memories(pair, mem);
    const [i, j] = drawn(pair);
    const rows = [];
    for (const g of [0, 1]) {
      const [ta, tb] = g ? [j, i] : [i, j], sides = (pair + g) % 2 ? [1, 0] : [0, 1], memo = [], slow = [0, 0], slowPv = [0, 0], took = [[], []], whole = [0, 0], told = [0, 0];      // told: how often a player was asked again; slow: the longest time for one choice, asking again after a refusal included
      now = {pair, g}; note(g ? {...now, first: rows[0].winner} : now);
      const before = players.map(p => ({...p.stats})), t0 = Date.now(); begun = t0;
      const spy = z => ({
        choose: async (q, c) => { memo[z] = c.memo; if (c.error) told[z]++; const t = Date.now(), a = await players[z].choose(q, c).catch(e => { now.side = K[z]; throw e; }); let ms = Date.now() - t; if (q.teamPreview) { slowPv[z] = Math.max(slowPv[z], ms); return a; } took[z].push(ms); whole[z] = c.error ? whole[z] + ms : ms; slow[z] = Math.max(slow[z], whole[z]); return a; },
        endGame: (c, w) => players[z].endGame && players[z].endGame(c, w)});
      const spec = sides.map(z => ({name: K[z], team: teams[z ? tb : ta].sets, player: spy(z)}));
      const res = await runBattle({seed: `${SEED}:${pair}:${g}`, p1: spec[0], p2: spec[1], keepLog: !!E.LOGS});
      const w = {p1: K[sides[0]], p2: K[sides[1]]}[res.winner] || null, refused = refusals(res, {p1: K[sides[0]], p2: K[sides[1]]});
      rows.push({pair, g, teams: [teams[ta].name, teams[tb].name], p1: K[sides[0]], winner: w, turns: res.turns, at: [t0, Date.now()], seconds: Math.round((Date.now() - t0) / 100) / 10,
        warm: warmed, slow, slowPv, moves: took.map(x => x.length), quick: took.map(x => x.filter(t => t < 1000).length), mean: took.map(x => Math.round(x.reduce((s, y) => s + y, 0) / Math.max(1, x.length))),
        trouble: Object.fromEntries(K.map((k, z) => [k, Object.fromEntries(['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts'].map(s => [s, (players[z].stats[s] || 0) - (before[z][s] || 0)]).filter(y => y[1]).concat(standIn(refused, k, told[z])))])), refused,
        why: memo.flatMap((m, z) => ((m && m.thinking) || []).filter(t => t.why).map(t => `${K[z]} turn ${t.turn}: ${t.why}`))});
      await still(t0, rows); if (E.LOGS) fs.appendFileSync(path.join(E.OUT, `logs.${part}.jsonl`), JSON.stringify({pair, g, p1: K[sides[0]], log: res.log || res.logs || null}) + '\n');
    }
    fs.appendFileSync(file, rows.map(x => JSON.stringify(x) + '\n').join(''));
  }
  if (players) for (const p of players) await p.close();
  process.exit(0);
})().catch(async e => { console.error(`part ${part}:`, e); try { await still(begun, []); } catch (x) { console.error(String(x)); } note({...now, died: String(e && e.message || e).slice(0, 300)}); process.exit(1); });
