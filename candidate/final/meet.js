#!/usr/bin/env node
'use strict';
// Bars 3 and 4 of the final test: one of our players (an "arm": cand, twin, best) against one opponent, GAMES games in a row in real Showdown. The arms of a unit get the same SEED and so the same teams, sides and dice;
// only our player differs, and the difference between arms is taken game by game. Like ../match/pairs.js (same warm-up, clocks, record of trouble), but a game is the unit of work, because memories grow from game to game.
//
//   node meet.js        with, in the environment:
//     A, B            engine folders (their harness/ plays); REF's battle.js referees     A_SPEC, B_SPEC  players (B may be one of the harness's own, e.g. heuristic-cts)     KEY  the arm's name in the results
//     GAMES           games in all        NAMES  games that share a name: after them both sides have a new name, so nobody remembers anybody (1: strangers in every game)
//     FIX=1           both sides keep one team through the whole unit, as on the ladder; else teams change every two games and are swapped for the second
//     SEED, TEAMS, OUT, WARM (as in pairs.js), LOGS=1
//     CLOCK           the record of ../match/clock.py (optional): a game during which the machine stood still goes to void.KEY.jsonl with that record and is played again from the memories before it (exit 75: start the same command again). Nothing else makes a game void
// Stopped, it carries on with the next unfinished game, from the memories as they were before it. begun.KEY.jsonl keeps every start and, if this program dies, where and in whose player.
const fs = require('fs'), path = require('path'), {stood} = require('../match/clock'), {refusals, standIn} = require('../match/refused');
const E = process.env, at = (d, f) => require(path.join(path.resolve(d), 'harness', f));
const {runBattle} = at(E.REF || E.A, 'battle.js'), {loadTeams} = at(E.A, 'lib/teams'), {rng, hashSeed} = at(E.A, 'lib/stats');
const teams = loadTeams(E.TEAMS), GAMES = +E.GAMES, NAMES = +E.NAMES, FIX = E.FIX === '1', K = E.KEY;
if (!(GAMES > 0 && NAMES > 0 && (FIX || GAMES % 2 === 0))) throw new Error('GAMES, NAMES');
fs.mkdirSync(path.join(E.OUT, 'mem'), {recursive: true});
const file = path.join(E.OUT, `games.${K}.jsonl`), lines = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }) : [];
if (lines.some((r, i) => r.g !== i)) throw new Error('games out of order');
fs.writeFileSync(file, lines.map(r => JSON.stringify(r) + '\n').join(''));
const note = x => fs.appendFileSync(path.join(E.OUT, `begun.${K}.jsonl`), JSON.stringify(x) + '\n'); let now = {pair: K, g: null};
const cold = E.WARM === 'no' ? [] : loadTeams(E.WARM || path.join(__dirname, '../match/warm.txt'));
const make = (d, spec, who) => { const s = spec.replace('MEM', path.resolve(E.OUT, 'mem', `${K}.${who}.json`)); return s.startsWith('eng:') ? at(d, 'engine_player.js').fromSpec(s) : at(d, 'players.js').makePlayer(s); };
async function warm(players) {
  const n = [0, 0], slow = [], own = [[], []];
  const quick = z => ({choose: async (q, c) => { if (n[z] >= 2 || (n[z] && q.forceSwitch)) return 'default'; n[z]++; const t = Date.now(), a = await players[z].choose(q, c), ms = Date.now() - t; slow.push(ms); own[z].push(ms); return a; }});
  await runBattle({seed: `warm:${E.SEED}`, p1: {name: 'warm1', team: cold[0].sets, player: quick(0)}, p2: {name: 'warm2', team: cold[1].sets, player: quick(1)}});
  if (n.some(x => x < 2) || players.some(p => p.stats && (p.stats.fallbacks || p.stats.crashes || p.stats.timeouts))) throw new Error(`warm-up failed: ${JSON.stringify(players.map(p => p.stats))}`);
  console.error(`warm-up: ${slow.join(', ')} ms`); warmed = own;
}
// the memories as they were before the game that is being played
const keep = path.join(E.OUT, 'mem', `before.${K}.json`), mems = ['us', 'them'].map(w => path.resolve(E.OUT, 'mem', `${K}.${w}.json`)), put = (f, t) => { fs.writeFileSync(f + '.tmp', t); fs.renameSync(f + '.tmp', f); }, get = f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
function back(g) { let k = null; try { k = JSON.parse(get(keep)); } catch {} if (k && k.g === g) mems.forEach((f, z) => k.mem[z] === null ? fs.rmSync(f, {force: true}) : put(f, k.mem[z])); }
let players = [], begun = 0, warmed = null;      // warmed: as in ../match/pairs.js, in every counted game as `warm`
async function still(t0, row) { if (!E.CLOCK) return; const jumps = await stood(E.CLOCK, t0, Date.now()); if (!jumps.length) return; const f = path.join(E.OUT, `void.${K}.jsonl`); fs.appendFileSync(f, JSON.stringify({...now, at: t0, until: Date.now(), void: jumps, row}) + '\n'); console.error(`${K} game ${now.g}: the machine stood still, played again`); for (const p of players) try { if (p.close) await p.close(); } catch {} process.exit(fs.readFileSync(f, 'utf8').split('\n').length > 50 ? 1 : 75); }
const pick = s => { const r = rng(hashSeed(s)), i = r.int(teams.length); let j = r.int(teams.length - 1); if (j >= i) j++; return [i, j]; };

(async () => {
  if (lines.length >= GAMES) return;
  back(lines.length); begun = Date.now(); players = [make(E.A, E.A_SPEC, 'us'), make(E.B, E.B_SPEC, 'them')]; now = {pair: K, g: 'warm-up'};
  if (E.WARM !== 'no') { await warm(players); await still(begun); }
  for (let g = lines.length; g < GAMES; g++) {
    const p = Math.floor(g / 2), h = g % 2, s = Math.floor(g / NAMES), [i, j] = pick(FIX ? E.SEED : `${E.SEED}:${p}`), [us, them] = FIX || !h ? [i, j] : [j, i], first = (FIX ? g : p + g) % 2;      // first 0: we are p1
    now = {pair: K, g}; note(now); put(keep, JSON.stringify({g, mem: mems.map(get)})); const memo = [], slow = [0, 0], slowPv = [0, 0], took = [[], []], whole = [0, 0], told = [0, 0], before = players.map(x => ({...(x.stats || {})})), t0 = begun = Date.now(), name = [`us${s}`, `them${s}`];
    const spy = z => ({
      choose: async (q, c) => { memo[z] = c.memo; if (c.error) told[z]++; const t = Date.now(), a = await (async () => players[z].choose(q, c))().catch(e => { now.side = z ? 'them' : 'us'; throw e; }), ms = Date.now() - t; if (q.teamPreview) { slowPv[z] = Math.max(slowPv[z], ms); return a; } took[z].push(ms); whole[z] = c.error ? whole[z] + ms : ms; slow[z] = Math.max(slow[z], whole[z]); return a; },
      endGame: (c, w) => players[z].endGame && players[z].endGame(c, w)});
    const side = z => ({name: name[z], team: teams[z ? them : us].sets, player: spy(z)}), o = first ? [1, 0] : [0, 1];
    const res = await runBattle({seed: `${E.SEED}:${g}`, p1: side(o[0]), p2: side(o[1]), keepLog: !!E.LOGS}), w = {p1: o[0], p2: o[1]}[res.winner], refused = refusals(res, {p1: o[0] ? 'them' : 'us', p2: o[1] ? 'them' : 'us'});
    const row = {arm: K, pair: K, g, names: s, teams: [teams[us].name, teams[them].name], p1: o[0] ? 'them' : 'us', winner: w === undefined ? null : w ? 'them' : 'us', turns: res.turns, at: [t0, Date.now()], seconds: Math.round((Date.now() - t0) / 100) / 10,
      warm: warmed, slow, slowPv, moves: took.map(x => x.length), quick: took.map(x => x.filter(t => t < 1000).length), mean: took.map(x => Math.round(x.reduce((a, y) => a + y, 0) / Math.max(1, x.length))),
      trouble: Object.fromEntries(['us', 'them'].map((k, z) => [k, Object.fromEntries(['fallbacks', 'rejected', 'trapped', 'illegal', 'corrected', 'errors', 'timeouts', 'crashes', 'restarts'].map(q => [q, ((players[z].stats || {})[q] || 0) - (before[z][q] || 0)]).filter(y => y[1]).concat(standIn(refused, k, told[z])))])), refused,
      why: memo.flatMap((m, z) => ((m && m.thinking) || []).filter(t => t.why).map(t => `${z ? 'them' : 'us'} turn ${t.turn}: ${t.why}`))};
    await still(t0, row); if (E.LOGS) fs.appendFileSync(path.join(E.OUT, `logs.${K}.jsonl`), JSON.stringify({pair: K, g, log: res.log || res.logs || null}) + '\n'); fs.appendFileSync(file, JSON.stringify(row) + '\n');
  }
  for (const x of players) if (x.close) await x.close();
})().then(() => process.exit(0)).catch(async e => { console.error(`${K}:`, e); try { await still(begun); } catch (x) { console.error(String(x)); } note({...now, died: String(e && e.message || e).slice(0, 300)}); process.exit(1); });
