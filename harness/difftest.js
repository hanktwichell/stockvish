#!/usr/bin/env node
'use strict';
// Differential-test runner for agent 1's simulator: plays a battle in Pokémon Showdown from given teams and
// choices with a fixed RNG mode, and prints the state after every decision as JSON lines.
//
// RNG modes (battle.prng is replaced before the battle is created, so every call goes through it):
//   f = 0 | 0.5 | 0.999 (any f in [0, 1)): random() = f, random(n) = floor(f*n), random(m, n) = m + floor(f*(n-m)),
//            randomChance(num, den) = random(den) < num, sample(a) = a[random(a.length)], shuffle = no-op.
//            Every call is a function of its arguments only: the order and number of calls do not matter.
//            --shuffle fy (spec "shuffle": "fy") runs Showdown's Fisher-Yates on speed ties with that random() instead
//            of the no-op, as agent 1's simulator does today; at f = 0 both are the same.
//   seed     Showdown's real PRNG from --seed (sodium/gen5 seed strings, or any number/string, hashed).
// Which PRNG calls Showdown makes, from where and with which ranges: docs/agent2/RNG.md (`--calls` regenerates
// the counts).
//
//   node harness/difftest.js SPEC.json [--rng 0.5]          a spec, or a JSON-lines file of specs
//   node harness/difftest.js --play 20 [--rng 0.5] [--seed 1] [--teams teams/real] [--players random|heuristic]
//        plays games with random (or heuristic) choices; the output is also a spec to replay elsewhere
//   node harness/difftest.js --replay OUT.jsonl              replays --play output and checks every state
//   target/release/difftrace TEAMS GAMES SEED F | node harness/difftest.js --trace [--max 5] [--shuffle none]
//        replays agent 1's difftrace JSON lines here and reports the first step whose state differs (speed ties:
//        Fisher-Yates unless the trace or --shuffle says none)
//   node harness/difftest.js --calls 200 [--rng seed|F] [--teams teams/real] [--md]   PRNG call sites with counts
//
// Spec (JSON): {"rng": 0.5 | "seed", "shuffle": "none" | "fy", "seed": "...", "format": "...", "teams": [P1, P2],
//   "preview": ["team 1234", "team 1234"], "choices": [[p1 | null, p2 | null], ...], "keepGenders": false}
//   teams: paste text, a packed team string or an array of sets. Sets without a gender get one before the battle
//   (the species' fixed gender, else M) unless keepGenders is true; then Showdown draws it with sample(['M', 'F']).
//   choices: one entry per decision after team preview (a turn's moves, or a mid-turn / end-of-turn switch),
//   with null for a side that has nothing to choose. Agent 1's difftrace "steps" ([{choices}], the first one
//   being team preview) are accepted too.
// Output lines: {"type": "start", rng, seed, format, teams: [paste, paste], preview}, then per decision
//   {"type": "step", step, choices, state, log}, and {"type": "end", winner, turns} (or {"type": "error", ...}).
//   step 0 is the state after team preview. log = this step's protocol lines with exact HP (|split| secrets).
// State: the fields of agent 1's tools/difftest.js sdState (turn, ended, winner 0/1/null, request, weather, terrain,
//   trickroom, per side tailwind/reflect/lightscreen/auroraveil and mons with set, species, hp, maxhp, status,
//   fainted, active, boosts [atk, def, spa, spd, spe, accuracy, evasion], item), plus weatherTurns, terrainTurns,
//   pseudo {id: turns}, per side conditions {id: turns | layers}, requests {state, forceSwitch}, and per mon
//   ability, statusTurns (sleep turns left, toxic stage), volatiles {id: duration | true}, moves [{id, pp}].
// --calls names call sites in Showdown's .ts sources: source maps apply only to modules loaded after this
if (require.main === module && process.argv.includes('--calls') && process.setSourceMapsEnabled) {
  process.setSourceMapsEnabled(true);
}
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const {Battle, Teams, PRNG, dex, toID, FORMAT, SD_DIR} = require('./lib/sd');
const {fixGenders, loadTeams, parseTeamsText} = require('./lib/teams');
const {runBattle, sdSeed} = require('./battle');
const {rng: makeRng, hashSeed} = require('./lib/stats');

// --- PRNG modes ------------------------------------------------------------------------------------------------

/**
 * Showdown's PRNG interface with every result a fixed fraction f of its range. shuffle: 'none' (the spec: speed ties
 * keep the order speedSort found them in) or 'fy' (Showdown's own Fisher-Yates, driven by the fixed random(), which
 * is what agent 1's src/sim speed_sort and tools/difftest.js do; the same as 'none' at f = 0).
 */
class FixedPRNG {
  constructor(f, shuffle = 'none') {
    if (!(f >= 0 && f < 1)) throw new Error(`fixed RNG: f must be in [0, 1), got ${f}`);
    if (!['none', 'fy'].includes(shuffle)) throw new Error(`fixed RNG: shuffle must be none or fy, got ${shuffle}`);
    this.f = f;
    this.shuffleMode = shuffle;
    // what Battle copies into prngSeed and the input log; not a seed Showdown can parse, so a replay that
    // expects the real PRNG fails loudly instead of diverging
    this.startingSeed = `fixed,${f}${shuffle === 'fy' ? ',fy' : ''}`;
  }
  random(from, to) {
    // argument handling as in sim/prng.ts: floor both, random() is a real, random(n) is [0, n), random(m, n) [m, n)
    if (from) from = Math.floor(from);
    if (to) to = Math.floor(to);
    if (from === undefined) return this.f;
    if (!to) return Math.floor(this.f * from);
    return Math.floor(this.f * (to - from)) + from;
  }
  randomChance(numerator, denominator) { return this.random(denominator) < numerator; }
  sample(items) {
    if (!items.length) throw new RangeError('Cannot sample an empty array');
    return items[this.random(items.length)];
  }
  shuffle(items, start = 0, end = items.length) {
    if (this.shuffleMode !== 'fy') return;
    while (start < end - 1) {
      const next = this.random(start, end);
      if (start !== next) [items[start], items[next]] = [items[next], items[start]];
      start++;
    }
  }
  getSeed() { return this.startingSeed; }
  setSeed() { throw new Error('fixed RNG: setSeed'); }
  clone() { return new FixedPRNG(this.f, this.shuffleMode); }
}

/** mode: a number f in [0, 1) or 'seed' (Showdown's PRNG from `seed`); shuffle: 'none' | 'fy' for fixed modes. */
function makePrng(mode, seed, shuffle = 'none') {
  if (mode === 'seed') return new PRNG(sdSeed(seed ?? 1));
  const f = typeof mode === 'number' ? mode : Number(mode);
  if (Number.isNaN(f)) throw new Error(`unknown RNG mode ${mode}`);
  return new FixedPRNG(f, shuffle);
}

function parseRng(v) {
  if (v === undefined || v === null || v === 'seed') return v ?? null;
  const f = Number(v);
  if (Number.isNaN(f)) throw new Error(`--rng takes seed or a number in [0, 1), not ${v}`);
  return f;
}

/**
 * Wraps the PRNG so every top-level call (not the random() inside randomChance / sample / shuffle) is reported:
 * rec(method, args, result, stack).
 */
function recordPrng(prng, rec) {
  let depth = 0;
  for (const m of ['random', 'randomChance', 'sample', 'shuffle']) {
    const orig = prng[m].bind(prng);
    prng[m] = (...a) => {
      depth++;
      try {
        const r = orig(...a);
        if (depth === 1) rec(m, a, r, new Error().stack);
        return r;
      } finally { depth--; }
    };
  }
  return prng;
}

// --- state ------------------------------------------------------------------------------------------------------

const BOOSTS = ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'];

function durationOf(state) {
  if (!state) return true;
  if (typeof state.duration === 'number') return state.duration;
  if (typeof state.layers === 'number') return state.layers;
  if (typeof state.time === 'number') return state.time;
  return true;
}

function monState(p) {
  const statusTurns = p.status === 'slp' ? p.statusState.time ?? null : p.status === 'tox' ? p.statusState.stage ?? null
    : null;
  const vol = {};
  for (const [id, st] of Object.entries(p.volatiles)) vol[id] = durationOf(st);
  return {
    set: p.set.species,
    species: p.species.name,
    hp: p.hp, maxhp: p.maxhp,
    status: p.status || '',
    fainted: p.fainted || p.hp === 0,
    active: p.isActive && !p.fainted ? p.position : null,
    boosts: BOOSTS.map(b => p.boosts[b]),
    item: p.item ? dex.items.get(p.item).name : '',
    ability: p.ability ? dex.abilities.get(p.ability).name : '',
    statusTurns,
    volatiles: vol,
    moves: p.moveSlots.map(m => ({id: m.id, pp: m.pp})),
  };
}

/** The battle's state: agent 1's sdState fields plus durations, volatiles, abilities and requests. */
function sdState(battle) {
  const req = battle.ended ? 'None' :
    battle.sides.some(s => s.requestState === 'switch') ? 'Switch' :
    battle.sides.some(s => s.requestState === 'teampreview') ? 'TeamPreview' : 'Move';
  const f = battle.field;
  const pseudo = {};
  for (const [id, st] of Object.entries(f.pseudoWeather)) pseudo[id] = durationOf(st);
  return {
    turn: battle.turn,
    ended: battle.ended,
    winner: battle.ended ? (battle.winner === battle.sides[0].name ? 0 : battle.winner === battle.sides[1].name ? 1 : null)
      : null,
    request: req,
    weather: f.weather || '',
    weatherTurns: f.weather ? durationOf(f.weatherState) : 0,
    terrain: f.terrain || '',
    terrainTurns: f.terrain ? durationOf(f.terrainState) : 0,
    trickroom: !!f.pseudoWeather.trickroom,
    pseudo,
    sides: battle.sides.map(side => {
      const conditions = {};
      for (const [id, st] of Object.entries(side.sideConditions)) conditions[id] = durationOf(st);
      const ar = side.activeRequest;
      return {
        tailwind: !!side.sideConditions.tailwind,
        reflect: !!side.sideConditions.reflect,
        lightscreen: !!side.sideConditions.lightscreen,
        auroraveil: !!side.sideConditions.auroraveil,
        conditions,
        requests: {state: battle.ended ? '' : side.requestState || '',
          forceSwitch: ar && ar.forceSwitch ? ar.forceSwitch : null},
        mons: side.pokemon.map(monState),
      };
    }),
  };
}

/** The new protocol lines of a step, with each |split| replaced by its secret (exact HP) line. */
function stepLog(lines) {
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].startsWith('|split|')) { out.push(lines[i + 1]); i += 2; continue; }
    if (lines[i] && lines[i] !== '|' && !lines[i].startsWith('|t:|')) out.push(lines[i]);
  }
  return out;
}

// --- running a spec ---------------------------------------------------------------------------------------------

function toSets(team) {
  if (Array.isArray(team)) return team;
  const text = String(team);
  if (!text.includes('\n') && text.includes('|') && text.includes(']')) return Teams.unpack(text);
  const sets = Teams.import(text);
  if (!sets || !sets.length) throw new Error(`cannot read team: ${text.slice(0, 80)}`);
  return sets;
}

/** Agent 1's difftrace game ({f, teams, preview, steps: [{choices}]}) or a spec, as a spec. */
function normaliseSpec(g, defaults = {}) {
  const spec = {...g};
  if (!spec.choices && Array.isArray(g.steps)) spec.choices = g.steps.slice(1).map(s => s.choices);
  if (spec.rng === undefined) spec.rng = g.f !== undefined ? g.f : defaults.rng ?? 0;
  if (!spec.preview) spec.preview = ['team 1234', 'team 1234'];
  return spec;
}

/**
 * Plays a spec in Showdown. emit(line) gets each output object; returns {ok, steps, error?}.
 * opts: {record(method, args, result, stack)}
 */
function runSpec(spec, emit, opts = {}) {
  const format = spec.format || FORMAT;
  const prng = makePrng(spec.rng ?? 0, spec.seed, spec.shuffle || 'none');
  if (opts.record) recordPrng(prng, opts.record);
  let teams = spec.teams.map(toSets);
  if (!spec.keepGenders) teams = teams.map(t => fixGenders(t, dex));
  const battle = new Battle({formatid: format, prng});
  for (let s = 0; s < 2; s++) battle.setPlayer(`p${s + 1}`, {name: `p${s + 1}`, team: Teams.pack(teams[s])});
  emit({type: 'start', rng: spec.rng ?? 0, shuffle: spec.rng === 'seed' ? undefined : spec.shuffle || 'none',
    seed: battle.prngSeed, format, teams: teams.map(t => Teams.export(t)), preview: spec.preview});
  let logPos = battle.log.length;
  const fail = (step, error) => {
    const reqs = battle.sides.map(side => `${side.id} ${side.requestState && !side.isChoiceDone() ? side.requestState
      : 'waits'}`).join(', ');
    error += ` [requests: ${reqs}]`;
    emit({type: 'error', step, error, log: stepLog(battle.log.slice(logPos))});
    return {ok: false, steps: step, error};
  };
  for (let s = 0; s < 2; s++) {
    if (!battle.choose(`p${s + 1}`, spec.preview[s])) {
      return fail(0, `team preview "${spec.preview[s]}" rejected for p${s + 1}: ${battle.sides[s].choice.error}`);
    }
  }
  emit({type: 'step', step: 0, choices: spec.preview, state: sdState(battle), log: stepLog(battle.log.slice(logPos))});
  const choices = spec.choices || [];
  for (let i = 0; i < choices.length && !battle.ended; i++) {
    logPos = battle.log.length;
    const step = i + 1;
    // who has to choose is read before any choice of the step is applied (a choice can run the rest of a turn)
    const wants = battle.sides.map(side => !!(side.activeRequest && !side.activeRequest.wait && !side.isChoiceDone()));
    for (let s = 0; s < 2; s++) {
      const side = battle.sides[s];
      const c = choices[i][s];
      const want = wants[s];
      if (c === null || c === undefined) {
        if (want) return fail(step, `p${s + 1} has a ${side.requestState} request but no choice`);
        continue;
      }
      if (!want) return fail(step, `a choice for p${s + 1} ("${c}") but it has nothing to choose`);
      if (!battle.choose(side.id, c)) return fail(step, `choice "${c}" rejected for p${s + 1}: ${side.choice.error}`);
    }
    emit({type: 'step', step, choices: choices[i], state: sdState(battle), log: stepLog(battle.log.slice(logPos))});
  }
  const winner = battle.ended ? (battle.winner === 'p1' ? 'p1' : battle.winner === 'p2' ? 'p2' : '') : null;
  emit({type: 'end', ended: battle.ended, winner, turns: battle.turn});
  return {ok: true, steps: choices.length + 1};
}

// --- playing games (the output doubles as specs) --------------------------------------------------------------

async function playGames({n, rng, seed = 1, teamsDir, players = 'random', emit, record, maxTurns = 100,
  shuffle = 'none'}) {
  const {makePlayer} = require('./players');
  const pool = loadTeams(teamsDir || path.join(__dirname, '..', 'teams', 'real'));
  if (pool.length < 2) throw new Error(`need two teams in ${teamsDir}`);
  const r = makeRng(hashSeed(`difftest:${seed}`));
  const results = [];
  for (let g = 0; g < n; g++) {
    const a = Math.floor(r() * pool.length);
    let b = Math.floor(r() * (pool.length - 1));
    if (b >= a) b++;
    const teams = [pool[a].sets, pool[b].sets].map(t => fixGenders(t, dex));
    const mode = rng ?? 0;
    const prng = makePrng(mode, `${seed}:${g}`, shuffle);
    if (record) recordPrng(prng, record);
    const out = obj => { if (emit) emit(obj); };
    const start = {type: 'start', game: g, rng: mode, shuffle: mode === 'seed' ? undefined : shuffle,
      seed: prng.startingSeed, format: FORMAT,
      teams: teams.map(t => Teams.export(t)), names: [pool[a].name, pool[b].name], preview: null};
    let logPos = 0;
    const res = await runBattle({seed: `${seed}:${g}`, prng, maxTurns, keepLog: false,
      p1: {name: 'p1', team: teams[0], player: makePlayer(players)},
      p2: {name: 'p2', team: teams[1], player: makePlayer(players)},
      onStep: ({battle, step, choices}) => {
        const lns = stepLog(battle.log.slice(logPos));
        logPos = battle.log.length;
        if (step === 1) { start.preview = choices; out(start); }   // the first step is team preview
        out({type: 'step', step: step - 1, choices, state: sdState(battle), log: lns});
      }});
    // a game cut at maxTurns ends in Showdown's tiebreak, after the last step
    out({type: 'end', winner: res.winner, turns: res.turns, rejected: res.errors.length});
    results.push(res);
  }
  return results;
}

/** Groups output lines into games: [{start, steps, end}]. */
function gamesFromLines(objs) {
  const games = [];
  let cur = null;
  for (const o of objs) {
    if (o.type === 'start') { cur = {start: o, steps: [], end: null}; games.push(cur); } else if (o.type === 'step') cur.steps.push(o);
    else if (o.type === 'end' || o.type === 'error') cur.end = o;
  }
  return games;
}

function specFromGame(g) {
  return {rng: g.start.rng, shuffle: g.start.shuffle, seed: g.start.seed, format: g.start.format, teams: g.start.teams,
    preview: g.steps[0] ? g.steps[0].choices : g.start.preview, choices: g.steps.slice(1).map(s => s.choices),
    keepGenders: true};
}

// --- comparing with agent 1's difftrace -------------------------------------------------------------------------

/**
 * Differences between a difftrace state (agent 1's simulator) and ours, on the fields theirs has. Pokémon are
 * matched by the set's species (Species Clause). Fields only one side has are skipped; `skipped` collects them.
 */
function compareStates(theirs, ours, skipped = new Set()) {
  const diffs = [];
  const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  for (const [k, v] of Object.entries(theirs)) {
    if (k === 'sides') continue;
    if (!(k in ours)) { skipped.add(k); continue; }
    if (k === 'request' && (theirs.ended || ours.ended)) continue;
    if (!eq(v, ours[k])) diffs.push(`${k}: theirs ${JSON.stringify(v)} sd ${JSON.stringify(ours[k])}`);
  }
  (theirs.sides || []).forEach((ts, s) => {
    const os = ours.sides[s];
    for (const [k, v] of Object.entries(ts)) {
      if (k === 'mons') continue;
      if (!(k in os)) { skipped.add(`side.${k}`); continue; }
      if (!eq(v, os[k])) diffs.push(`p${s + 1}.${k}: theirs ${JSON.stringify(v)} sd ${JSON.stringify(os[k])}`);
    }
    for (const m of ts.mons || []) {
      const o = os.mons.find(x => toID(x.set) === toID(m.set) || toID(x.species) === toID(m.species));
      if (!o) { diffs.push(`p${s + 1}: ${m.species} missing in Showdown`); continue; }
      for (const [k, v] of Object.entries(m)) {
        if (k === 'set') continue;
        if (!(k in o)) { skipped.add(`mon.${k}`); continue; }
        if ((k === 'active' || k === 'status') && m.fainted) continue;
        if (!eq(v, o[k])) diffs.push(`p${s + 1} ${m.species}.${k}: theirs ${JSON.stringify(v)} sd ${JSON.stringify(o[k])}`);
      }
    }
  });
  return diffs;
}

/** Replays one difftrace game here; returns {ok, step, diffs, ourLog, theirLog}. */
function checkTrace(g, skipped, shuffle = 'fy') {
  const spec = normaliseSpec(g);
  spec.keepGenders = true;   // the difftrace teams are played as written, as tools/difftest.js does
  spec.shuffle = g.shuffle || shuffle;
  const steps = [];
  let error = null;
  runSpec(spec, o => {
    if (o.type === 'step') steps.push(o);
    if (o.type === 'error') error = o;
  });
  for (let i = 0; i < g.steps.length; i++) {
    if (!steps[i]) {
      return {ok: false, step: i, diffs: [error ? error.error : 'Showdown stopped early'], ourLog: error && error.log,
        theirLog: g.steps[i].log};
    }
    const diffs = compareStates(g.steps[i].state, steps[i].state, skipped);
    if (diffs.length) return {ok: false, step: i, diffs, ourLog: steps[i].log, theirLog: g.steps[i].log};
  }
  return {ok: true, steps: g.steps.length};
}

// --- PRNG call report -------------------------------------------------------------------------------------------

/** "    at Fn (/abs/path/file.ts:12:3)" -> {fn, file, line} with the path relative to the Showdown checkout. */
function parseFrame(line) {
  const m = /at (?:(.+?) \()?(.+?):(\d+):\d+\)?$/.exec(line.trim());
  if (!m) return null;
  let file = m[2];
  if (file.startsWith(SD_DIR)) file = path.relative(SD_DIR, file);
  return {fn: m[1] || '', file, line: +m[3]};
}

const WRAPPER = f => /difftest\.js$/.test(f.file) || /prng\.[tj]s$/.test(f.file) ||
  (/sim\/battle\.[tj]s$/.test(f.file) && /\.(random|randomChance|sample)$/.test(f.fn));

/** Call site (first frame outside the PRNG and Battle's one-line wrappers) and its caller. */
function siteOf(stack) {
  const frames = stack.split('\n').slice(1).map(parseFrame).filter(Boolean);
  const i = frames.findIndex(f => !WRAPPER(f));
  if (i < 0) return {site: '?', via: ''};
  const fmt = f => `${f.file}:${f.line} ${f.fn.replace(/^Object\./, '')}`.trim();
  return {site: fmt(frames[i]), via: frames[i + 1] ? fmt(frames[i + 1]) : ''};
}

function argKey(method, args) {
  if (method === 'sample') return `[${args[0].map(x => (typeof x === 'object' ? x && (x.name || x.id || '?') : x)).join(',')}]`;
  if (method === 'shuffle') return `(${args[1] ?? 0}, ${args[2] ?? args[0].length}) of ${args[0].length}`;
  const a = [...args];
  while (a.length && a[a.length - 1] === undefined) a.pop();
  return `(${a.map(x => JSON.stringify(x)).join(', ')})`;
}

async function callReport({n, rng, teamsDir, players, seed, md, shuffle}) {
  Error.stackTraceLimit = 30;
  const sites = new Map();
  let total = 0;
  const record = (method, args, result, stack) => {
    total++;
    const {site, via} = siteOf(stack);
    const key = `${method} ${site}`;
    const e = sites.get(key) || {method, site, vias: new Map(), args: new Map(), n: 0};
    e.n++;
    e.vias.set(via, (e.vias.get(via) || 0) + 1);
    const ak = argKey(method, args);
    e.args.set(ak, (e.args.get(ak) || 0) + 1);
    sites.set(key, e);
  };
  await playGames({n, rng, seed, teamsDir, players, record, shuffle});
  const rows = [...sites.values()].sort((a, b) => b.n - a.n);
  const top = (m, k) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, k);
  if (md) {
    console.log(`| calls | method | site | arguments (count) | called from |`);
    console.log(`|---:|---|---|---|---|`);
    for (const e of rows) {
      const args = top(e.args, 4).map(([a, c]) => `\`${a}\` ${c}`).join(', ') + (e.args.size > 4 ? ', ...' : '');
      const vias = top(e.vias, 2).map(([v]) => `\`${v}\``).join(', ');
      console.log(`| ${e.n} | ${e.method} | \`${e.site}\` | ${args} | ${vias} |`);
    }
  } else {
    for (const e of rows) {
      console.log(`${String(e.n).padStart(7)}  ${e.method.padEnd(12)} ${e.site}`);
      console.log(`         args: ${top(e.args, 6).map(([a, c]) => `${a} x${c}`).join('  ')}`);
      console.log(`         from: ${top(e.vias, 3).map(([v, c]) => `${v} x${c}`).join('  ')}`);
    }
  }
  console.log(`\n${total} PRNG calls in ${n} games (${players} players, rng ${rng ?? 0}), ${rows.length} call sites`);
}

// --- CLI --------------------------------------------------------------------------------------------------------

function readJsonl(text) {
  const t = text.trim();
  if (!t) return [];
  if (t.startsWith('{') && !t.includes('\n{')) return [JSON.parse(t)];
  return t.split('\n').filter(l => l.trim()).map(l => JSON.parse(l));
}

async function main() {
  const argv = process.argv.slice(2);
  const opt = (name, dflt) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : dflt; };
  const has = name => argv.includes(name);
  const rng = parseRng(opt('--rng'));
  const shuffle = opt('--shuffle');
  const out = o => process.stdout.write(JSON.stringify(o) + '\n');
  if (has('--calls')) {
    await callReport({n: +opt('--calls', 100), rng: rng ?? 'seed', teamsDir: opt('--teams'), seed: opt('--seed', 1),
      players: opt('--players', 'heuristic'), md: has('--md'), shuffle: shuffle || 'none'});
    return;
  }
  if (has('--play')) {
    await playGames({n: +opt('--play', 10), rng: rng ?? 0, seed: opt('--seed', 1), teamsDir: opt('--teams'),
      players: opt('--players', 'random'), emit: out, maxTurns: +opt('--max-turns', 100), shuffle: shuffle || 'none'});
    return;
  }
  if (has('--replay')) {
    const games = gamesFromLines(readJsonl(fs.readFileSync(opt('--replay'), 'utf8')));
    let ok = 0;
    for (const g of games) {
      const steps = [];
      runSpec(specFromGame(g), o => { if (o.type === 'step') steps.push(o); });
      const bad = g.steps.findIndex((s, i) => !steps[i] || JSON.stringify(s.state) !== JSON.stringify(steps[i].state));
      if (bad < 0) ok++;
      else console.log(`game ${g.start.game ?? games.indexOf(g)}: state differs at step ${bad}`);
    }
    console.log(`${ok}/${games.length} games replayed identically`);
    process.exitCode = ok === games.length ? 0 : 1;
    return;
  }
  if (has('--trace')) {
    const maxShow = +opt('--max', 5);
    const rl = readline.createInterface({input: process.stdin, crlfDelay: Infinity});
    let n = 0, ok = 0, shown = 0, steps = 0;
    const kinds = {};
    const skipped = new Set();
    for await (const line of rl) {
      if (!line.trim()) continue;
      const g = JSON.parse(line);
      n++;
      let r;
      try { r = checkTrace(g, skipped, shuffle || 'fy'); } catch (e) { r = {ok: false, step: -1, diffs: [`exception: ${e.stack}`]}; }
      if (r.ok) { ok++; steps += r.steps; continue; }
      const kind = r.diffs[0].replace(/theirs .*/, '').replace(/^p\d /, '').replace(/^[^.:]*\./, '.').replace(/".*"/, '')
        .slice(0, 60);
      kinds[kind] = (kinds[kind] || 0) + 1;
      if (shown++ < maxShow) {
        console.log(`=== game ${g.game} (${(g.names || []).join(' vs ')}, f=${g.f}) step ${r.step}`);
        for (const d of r.diffs.slice(0, 12)) console.log('   ' + d);
        if (r.step > 0 && g.steps[r.step]) console.log('  choices:', JSON.stringify(g.steps[r.step].choices));
        console.log('  --- theirs'); for (const l of r.theirLog || []) console.log('   ' + l);
        console.log('  --- showdown'); for (const l of r.ourLog || []) console.log('   ' + l);
      }
    }
    console.log(`\n${ok}/${n} games identical to the end (${steps} steps)`);
    for (const [k, v] of Object.entries(kinds).sort((a, b) => b[1] - a[1])) console.log(`  ${v}  ${k}`);
    if (skipped.size) console.log(`fields not compared (not in Showdown's state here): ${[...skipped].join(', ')}`);
    return;
  }
  const file = argv.find(a => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--rng');
  if (!file) {
    console.error('usage: node harness/difftest.js SPEC.json [--rng F|seed] | --play N | --replay FILE | --trace | ' +
      '--calls N (see the header of harness/difftest.js)');
    process.exit(2);
  }
  for (const s of readJsonl(fs.readFileSync(file, 'utf8'))) {
    const spec = normaliseSpec(s, {rng: rng ?? 0});
    if (rng !== null && rng !== undefined) spec.rng = rng;
    if (shuffle) spec.shuffle = shuffle;
    runSpec(spec, out);
  }
}

if (require.main === module) main().catch(e => { console.error(e); process.exit(1); });

module.exports = {FixedPRNG, makePrng, recordPrng, sdState, runSpec, playGames, compareStates, checkTrace,
  normaliseSpec, gamesFromLines, specFromGame, siteOf};
