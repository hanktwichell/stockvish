#!/usr/bin/env node
'use strict';
// Runs local Pokémon Showdown battles in [Gen 9 Champions] VGC 2026 Reg M-D between two players.
//
// A player is a function (request, ctx) -> choice string (or a Promise of one), or an object with such a
// `choose` method plus optional `startGame(ctx)` / `endGame(ctx, result)` / `close()`.
// ctx = {battle, side: 'p1'|'p2', sideIndex, request, team, oppSheet, log(), error, memo, rng, format}
//   battle   - the live Showdown Battle. It is omniscient: players must only read public state from it
//              (or use ctx.log(), the protocol as that side's client sees it).
//   team     - own PokemonSets (full, with SPs/nature)
//   oppSheet - the opponent's open team sheet: species, item, ability, moves, nature (no SPs), as Champions' sheets show
//   log()    - this side's protocol lines so far (the |split| secrets of the other side removed)
//   memo     - per-game, per-side scratch object for player state
//
// CLI: node harness/battle.js --p1 heuristic --p2 random --games 200 [--teams teams/sample] [--seed 1]
//      [--jobs 4] [--logs DIR] [--no-swap] [--team1 FILE --team2 FILE] [--max-turns 100] [--verbose]
const path = require('path');
const fs = require('fs');
const {Battle, FORMAT, extractChannelMessages, dex} = require('./lib/sd');
const {wilson, eloDiff, rng, hashSeed} = require('./lib/stats');
const {randomChoice, hiddenRejection} = require('./lib/choices');
const {loadTeams, fixGenders} = require('./lib/teams');
const {isRandom} = require('./random_sets');

function openSheet(sets) {
  return sets.map(s => ({species: s.species, item: s.item || '', ability: s.ability || '', moves: [...s.moves],
    gender: s.gender || '', nature: s.nature || ''}));
}

/** Makes a Showdown PRNG seed string from any integer/string. */
function sdSeed(seed) {
  if (typeof seed === 'string' && /^(sodium|gen5|\d+,)/.test(seed)) return seed;
  const r = rng(typeof seed === 'number' ? seed : hashSeed(String(seed)));
  let hex = '';
  for (let i = 0; i < 8; i++) hex += Math.floor(r() * 2 ** 32).toString(16).padStart(8, '0');
  return `sodium,${hex}`;
}

function asPlayer(p) {
  if (typeof p === 'function') return {name: p.playerName || p.name || 'fn', choose: p};
  return p;
}

/**
 * Plays one battle. Returns {winner: 'p1'|'p2'|'', turns, seed, log, inputLog, p1Log, p2Log, errors}.
 * opts: {seed, format, maxTurns, p1: {name, team, player}, p2: {...}, keepLog,
 *        prng (a PRNG object used instead of the seed, e.g. harness/difftest.js's fixed one),
 *        onStep({battle, step, choices}) (after each decision; choices = [p1, p2] as accepted, null = no choice)}
 */
async function runBattle(opts) {
  const format = opts.format || FORMAT;
  const seed = sdSeed(opts.seed ?? Math.floor(Math.random() * 2 ** 31));
  const maxTurns = opts.maxTurns || 200;
  const specs = [opts.p1, opts.p2];
  const teams = specs.map(s => fixGenders(s.team, dex));
  const players = specs.map(s => asPlayer(s.player));
  // Showdown names the winner by its player name: two of the same name (an engine against itself) would always be p1's win
  const names = specs.map((s, i) => s.name || `p${i + 1}`);
  if (names[0] === names[1]) names[1] += ' (p2)';
  const battle = new Battle({
    formatid: format, seed, prng: opts.prng,
    p1: {name: names[0], team: teams[0]},
    p2: {name: names[1], team: teams[1]},
  });
  const sideLogs = [[], []];
  let logPos = 0;
  const syncLogs = () => {
    if (logPos >= battle.log.length) return;
    const chunk = battle.log.slice(logPos).join('\n');
    logPos = battle.log.length;
    const ch = extractChannelMessages(chunk, [1, 2]);
    sideLogs[0].push(...ch[1]);
    sideLogs[1].push(...ch[2]);
  };
  const ctxs = [0, 1].map(i => ({
    battle, side: `p${i + 1}`, sideIndex: i, format, team: isRandom(format) ? [] : teams[i],
    oppSheet: isRandom(format) ? [] : openSheet(teams[1 - i]),
    log: () => { syncLogs(); return sideLogs[i]; }, memo: {}, error: null,
    rng: rng(hashSeed(seed + ':' + i)), request: null,
  }));
  for (let i = 0; i < 2; i++) if (players[i].startGame) await players[i].startGame(ctxs[i]);

  const errors = [];
  let guard = 0;
  let steps = 0;
  while (!battle.ended) {
    if (battle.turn > maxTurns || ++guard > maxTurns * 6) {
      battle.tiebreak();
      break;
    }
    syncLogs();
    // Ask both sides first (simultaneous move), then apply.
    const pending = [];
    for (let i = 0; i < 2; i++) {
      const side = battle.sides[i];
      const req = side.activeRequest;
      if (!req || req.wait || side.isChoiceDone()) continue;
      pending.push(i);
    }
    if (!pending.length) throw new Error(`battle stuck at turn ${battle.turn} (no side to move)`);
    const accepted = [null, null];
    const choices = await Promise.all(pending.map(async i => {
      const ctx = ctxs[i];
      ctx.request = battle.sides[i].activeRequest;
      ctx.error = null;
      return players[i].choose(ctx.request, ctx);
    }));
    for (let k = 0; k < pending.length; k++) {
      const i = pending[k];
      const side = battle.sides[i];
      let choice = choices[k];
      let ok = false;
      for (let attempt = 0; attempt < 4 && !battle.ended; attempt++) {
        side.clearChoice();
        if (choice && battle.choose(side.id, choice)) { ok = true; accepted[i] = choice; break; }
        const err = side.choice.error || `invalid choice "${choice}"`;
        errors.push({turn: battle.turn, side: side.id, choice, error: err});
        if (attempt === 3) break;
        const ctx = ctxs[i];
        ctx.request = side.activeRequest; // may have been updated ([Unavailable choice])
        ctx.error = err;
        choice = attempt < 2 ? await players[i].choose(ctx.request, ctx) : randomChoice(ctx.request, ctx.rng);
      }
      if (!ok && !battle.ended) {
        side.clearChoice();
        if (!battle.choose(side.id, 'default')) throw new Error(`cannot make any choice for ${side.id}: ${side.choice.error}`);
        accepted[i] = 'default';
      }
    }
    if (opts.onStep) opts.onStep({battle, step: ++steps, choices: accepted});
  }
  syncLogs();
  const winnerName = battle.winner || '';
  const winner = winnerName === battle.p1.name ? 'p1' : winnerName === battle.p2.name ? 'p2' : '';
  const result = {winner, turns: battle.turn, seed: opts.prng ? battle.prngSeed : seed, errors, format};
  if (opts.keepLog !== false) {
    result.log = battle.log.slice();
    result.inputLog = battle.inputLog.slice();
    result.p1Log = sideLogs[0];
    result.p2Log = sideLogs[1];
  }
  for (let i = 0; i < 2; i++) if (players[i].endGame) await players[i].endGame(ctxs[i], result);
  return result;
}

/**
 * Plays a match of `games` games between player factories A and B, alternating sides.
 * teamsA/teamsB: arrays of {name, sets}; each game draws one team for each player (seeded).
 * Returns {a: {wins}, b: {wins}, ties, games, results}.
 */
async function runMatch({makeA, makeB, nameA = 'A', nameB = 'B', games = 100, teamsA, teamsB, seed = 1, swap = true,
  maxTurns, logsDir, onGame, start = 0}) {
  const A = asPlayer(makeA());
  const B = asPlayer(makeB());
  const r = rng(hashSeed('match:' + seed));
  const summary = {games: 0, aWins: 0, bWins: 0, ties: 0, results: [], errors: 0, turns: 0};
  // advance the team-draw rng to `start` so that sharded runs draw the same teams as a single run
  const draws = [];
  for (let g = 0; g < start + games; g++) draws.push([r.int(teamsA.length), r.int(teamsB.length)]);
  for (let g = start; g < start + games; g++) {
    const ta = teamsA[draws[g][0]];
    const tb = teamsB[draws[g][1]];
    const aIsP1 = !swap || g % 2 === 0;
    const pA = {name: nameA, team: ta.sets, player: A};
    const pB = {name: nameB, team: tb.sets, player: B};
    const res = await runBattle({seed: `${seed}:${g}`, maxTurns, p1: aIsP1 ? pA : pB, p2: aIsP1 ? pB : pA,
      keepLog: !!logsDir});
    const aSide = aIsP1 ? 'p1' : 'p2';
    const out = res.winner === '' ? 'tie' : res.winner === aSide ? 'A' : 'B';
    if (out === 'A') summary.aWins++; else if (out === 'B') summary.bWins++; else summary.ties++;
    summary.games++;
    summary.turns += res.turns;
    summary.errors += res.errors.length;
    // choices rejected for a hidden trap or Imprison: Showdown's normal way of revealing one, not a fault
    summary.trapped = (summary.trapped || 0) + res.errors.filter(e => hiddenRejection(e.error)).length;
    const rec = {game: g, seed: res.seed, aSide, teamA: ta.name, teamB: tb.name, winner: out, turns: res.turns,
      errors: res.errors.length};
    summary.results.push(rec);
    if (logsDir) {
      fs.mkdirSync(logsDir, {recursive: true});
      fs.writeFileSync(path.join(logsDir, `game${String(g).padStart(4, '0')}.json`), JSON.stringify({
        ...rec, nameA, nameB, log: res.log, inputLog: res.inputLog, p1Log: res.p1Log, p2Log: res.p2Log,
        errorList: res.errors,
      }));
    }
    if (onGame) onGame(rec, summary);
  }
  if (A.stats) summary.statsA = {...A.stats};
  if (B.stats) summary.statsB = {...B.stats};
  if (A.close) await A.close();
  if (B.close) await B.close();
  return summary;
}

/** Sums player stats from several workers (numbers add up; other fields keep the last value). */
function mergeStats(into, add) {
  if (!add) return into;
  const out = {...(into || {})};
  for (const [k, v] of Object.entries(add)) out[k] = k === 'slowest' ? Math.max(out[k] || 0, v) : typeof v === 'number' ? (out[k] || 0) + v : v;
  return out;
}

/** One line about an engine player's decisions, from its stats. */
function statsLine(name, st) {
  if (!st || !st.decisions) return '';
  const bad = ['illegal', 'corrected', 'rejected', 'timeouts', 'crashes', 'errors', 'restarts'].filter(k => st[k])
    .map(k => `${st[k]} ${k}`);
  const perDecision = st.ms / Math.max(1, st.engine + st.fallbacks) / 1000;
  return `${name}: ${st.decisions} decisions, ${st.engine} from the engine, ${st.fallbacks} fallbacks` +
    (st.ties ? `, ${st.ties} ties (${st.tiesChanged || 0} changed, ${st.tiesUnknown || 0} unknown)` : '') +
    (bad.length ? ` (${bad.join(', ')})` : '') + `, ${perDecision.toFixed(2)} s/decision` + (st.slowest ? `, slowest ${(st.slowest / 1000).toFixed(2)} s` : '') +
    (st.lastError ? `\n  last error: ${st.lastError}` : '');
}

function report(nameA, nameB, s) {
  const score = s.aWins + 0.5 * s.ties;
  const w = wilson(score, s.games);
  const fmt = x => (100 * x).toFixed(1) + '%';
  const elo = x => { const e = eloDiff(x); return isFinite(e) ? (e >= 0 ? '+' : '') + e.toFixed(0) : (e > 0 ? '+inf' : '-inf'); };
  return [
    `${nameA} vs ${nameB}: ${s.games} games, W-L-T ${s.aWins}-${s.bWins}-${s.ties}` +
      `, avg ${(s.turns / Math.max(1, s.games)).toFixed(1)} turns` + (s.errors ? `, ${s.errors} rejected choices` : ''),
    `score ${fmt(w.p)}  95% CI [${fmt(w.lo)}, ${fmt(w.hi)}]  Elo ${elo(w.p)} [${elo(w.lo)}, ${elo(w.hi)}]`,
    statsLine(nameA, s.statsA), statsLine(nameB, s.statsB),
  ].filter(Boolean).join('\n');
}

function parseArgs(argv) {
  const a = {p1: 'heuristic', p2: 'random', games: 100, seed: 1, swap: true, jobs: 1, teams: null, verbose: false};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--p1' || k === '-a') a.p1 = v();
    else if (k === '--p2' || k === '-b') a.p2 = v();
    else if (k === '--games' || k === '-n') a.games = +v();
    else if (k === '--seed') a.seed = v();
    else if (k === '--teams') a.teams = v();
    else if (k === '--team1') a.team1 = v();
    else if (k === '--team2') a.team2 = v();
    else if (k === '--jobs' || k === '-j') a.jobs = +v();
    else if (k === '--logs') a.logs = v();
    else if (k === '--max-turns') a.maxTurns = +v();
    else if (k === '--no-swap') a.swap = false;
    else if (k === '--verbose' || k === '-v') a.verbose = true;
    else if (k === '--json') a.json = true;
    else if (k === '--help' || k === '-h') a.help = true;
    else throw new Error('unknown argument ' + k);
  }
  return a;
}

const USAGE = `usage: node harness/battle.js [--p1 PLAYER] [--p2 PLAYER] [--games N] [--teams DIR|FILE]
       [--team1 FILE] [--team2 FILE] [--seed S] [--jobs N] [--logs DIR] [--no-swap] [--max-turns N] [--json] [-v]
players: ${'random, heuristic, engine[:PATH][@MS] (see players.js)'}`;

function teamPools(args) {
  const def = path.join(__dirname, '..', 'teams', 'sample');
  const pool = loadTeams(args.teams || def);
  const teamsA = args.team1 ? loadTeams(args.team1) : pool;
  const teamsB = args.team2 ? loadTeams(args.team2) : pool;
  if (!teamsA.length || !teamsB.length) throw new Error('no teams found');
  return {teamsA, teamsB};
}

async function workerMain() {
  const {parentPort, workerData} = require('worker_threads');
  const {args, start, games} = workerData;
  const {makePlayer} = require('./players');
  const {teamsA, teamsB} = teamPools(args);
  const s = await runMatch({makeA: () => makePlayer(args.p1), makeB: () => makePlayer(args.p2), nameA: args.p1,
    nameB: args.p2, games, start, teamsA, teamsB, seed: args.seed, swap: args.swap, maxTurns: args.maxTurns,
    logsDir: args.logs, onGame: rec => parentPort.postMessage({type: 'game', rec})});
  parentPort.postMessage({type: 'done', summary: {...s, results: undefined}});
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) { console.log(USAGE); return; }
  const {makePlayer} = require('./players');
  const {teamsA, teamsB} = teamPools(args);
  const t0 = Date.now();
  const onGame = (rec, s) => {
    if (args.verbose) console.error(`game ${rec.game}: ${rec.winner} (${rec.turns} turns) ${rec.teamA} vs ${rec.teamB}`);
    else if (process.stderr.isTTY && s.games % 10 === 0) process.stderr.write(`\r${s.games}/${args.games}`);
  };
  let summary;
  if (args.jobs <= 1) {
    summary = await runMatch({makeA: () => makePlayer(args.p1), makeB: () => makePlayer(args.p2), nameA: args.p1,
      nameB: args.p2, games: args.games, teamsA, teamsB, seed: args.seed, swap: args.swap, maxTurns: args.maxTurns,
      logsDir: args.logs, onGame});
  } else {
    const {Worker} = require('worker_threads');
    summary = {games: 0, aWins: 0, bWins: 0, ties: 0, errors: 0, turns: 0, results: []};
    const per = Math.ceil(args.games / args.jobs);
    const jobs = [];
    for (let j = 0; j < args.jobs; j++) {
      const start = j * per;
      const games = Math.min(per, args.games - start);
      if (games <= 0) break;
      jobs.push(new Promise((resolve, reject) => {
        const w = new Worker(__filename, {workerData: {args, start, games}});
        w.on('message', m => {
          if (m.type === 'game') {
            const r = m.rec;
            summary.games++; summary.turns += r.turns; summary.errors += r.errors;
            if (r.winner === 'A') summary.aWins++; else if (r.winner === 'B') summary.bWins++; else summary.ties++;
            summary.results.push(r);
            onGame(r, summary);
          } else if (m.type === 'done') {
            summary.statsA = mergeStats(summary.statsA, m.summary.statsA);
            summary.statsB = mergeStats(summary.statsB, m.summary.statsB);
            resolve();
          }
        });
        w.on('error', reject);
        w.on('exit', code => code ? reject(new Error('worker exited ' + code)) : resolve());
      }));
    }
    await Promise.all(jobs);
  }
  if (!args.verbose && process.stderr.isTTY) process.stderr.write('\r');
  const secs = (Date.now() - t0) / 1000;
  if (args.json) console.log(JSON.stringify({p1: args.p1, p2: args.p2, ...summary, seconds: secs}));
  else console.log(report(args.p1, args.p2, summary) + `\n(${secs.toFixed(1)}s, ${(summary.games / secs).toFixed(1)} games/s)`);
}

if (require.main === module) {
  const {isMainThread} = require('worker_threads');
  (isMainThread ? main() : workerMain()).catch(e => { console.error(e); process.exit(1); });
}

module.exports = {runBattle, runMatch, report, openSheet, sdSeed};
