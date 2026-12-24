#!/usr/bin/env node
'use strict';
// A stand-in engine speaking the docs/ARCHITECTURE.md protocol: random legal answers taken from the state's
// "options", so the harness side (engine_player.js, state export) can be tested without the Rust engine.
// It also checks each state against the schema and reports problems as "info error schema: ...".
//
//   > vgc                       < id name stub-engine / vgcok
//   > isready                   < readyok
//   > position <json>
//   > go movetime N ...         < info ... / bestmove <choice> / policy [...]
//   > teampreview <json> ...    < info ... / bestmove team NNNN / policy [...]
//   > quit
//
// Faults for testing the player (env STUB_FAULT, with STUB_FAULT_AT = decision number, default 3):
//   crash    exit without answering        hang     never answer
//   illegal  answer an illegal choice      garbage  answer something that is not a choice
//   slow     answer after STUB_SLOW_MS (default 3000)
// STUB_STATES=FILE: every state it is sent is added to FILE, a line each.
const readline = require('readline');

let seed = +(process.env.STUB_SEED || Date.now()) >>> 0;
function rand() {
  seed = (seed + 0x6D2B79F5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = a => a[Math.floor(rand() * a.length)];

const FAULT = process.env.STUB_FAULT || '';
const FAULT_AT = +(process.env.STUB_FAULT_AT || 3);
let decisions = 0;
let state = null;
const out = s => process.stdout.write(s + '\n');

/** Schema problems of a state (empty when fine). */
function schemaErrors(st) {
  const e = [];
  const need = (obj, k, type, where) => {
    if (!(k in obj)) e.push(`${where}.${k} missing`);
    else if (type && typeof obj[k] !== type) e.push(`${where}.${k} not ${type}`);
  };
  need(st, 'format', 'string', 'state');
  need(st, 'request', 'string', 'state');
  need(st, 'side', 'number', 'state');
  need(st, 'turn', 'number', 'state');
  need(st, 'field', 'object', 'state');
  if (!Array.isArray(st.sides) || st.sides.length !== 2) { e.push('state.sides not a pair'); return e; }
  st.sides.forEach((side, si) => {
    need(side, 'conditions', 'object', `sides[${si}]`);
    if (!Array.isArray(side.pokemon) || !side.pokemon.length) { e.push(`sides[${si}].pokemon empty`); return; }
    side.pokemon.forEach((p, pi) => {
      const w = `sides[${si}].pokemon[${pi}]`;
      for (const k of ['species', 'ability', 'item', 'status']) need(p, k, 'string', w);
      need(p, 'boosts', 'object', w);
      if (!Array.isArray(p.moves)) e.push(`${w}.moves not an array`);
      if (!Array.isArray(p.volatiles)) e.push(`${w}.volatiles not an array`);
      if (!('hp' in p) && !('hpPercent' in p)) e.push(`${w} has neither hp nor hpPercent`);
      if (p.sets) {
        const tot = p.sets.reduce((a, s) => a + s.w, 0);
        if (Math.abs(tot - 1) > 0.02) e.push(`${w}.sets weights sum to ${tot}`);
      }
    });
  });
  if (st.request !== 'teampreview' && st.request !== 'wait' && !Array.isArray(st.options)) e.push('state.options missing');
  return e;
}

/**
 * A random joint choice from per-slot options: no two slots switching to the same pokemon, one mega at most, and on
 * a forced switch exactly min(pokemon left, slots to fill) switches (a slot may list "pass" when too few are left).
 */
function randomJoint(options, forced) {
  const isSw = x => /^switch /.test(x);
  const need = forced ? Math.min(new Set(options.flat().filter(isSw)).size, options.filter(o => o.some(isSw)).length) : -1;
  for (let tries = 0; tries < 200; tries++) {
    const c = options.map(o => pick(o));
    const sw = c.filter(isSw);
    if (new Set(sw).size !== sw.length) continue;
    if (c.filter(x => / mega[xy]?$/.test(x)).length > 1) continue;
    if (forced && sw.length !== need) continue;
    return c;
  }
  return options.map(o => o.find(x => !/ mega/.test(x)) || o[0]);
}

function answer(choice, policy) {
  const send = () => {
    out(`info stub decisions ${decisions}`);
    out(`bestmove ${choice}`);
    out(`policy ${JSON.stringify(policy || [{choice, p: 1}])}`);
  };
  if (FAULT === 'slow' && decisions === FAULT_AT) setTimeout(send, +(process.env.STUB_SLOW_MS || 3000));
  else send();
}

function decide(kind) {
  decisions++;
  if (decisions === FAULT_AT) {
    if (FAULT === 'crash') process.exit(3);
    if (FAULT === 'hang') return;
    if (FAULT === 'illegal') return answer(kind === 'teampreview' ? 'team 9' : 'move 9 9, move 9 9');
    if (FAULT === 'garbage') { out('bestmove ¯\\_(ツ)_/¯'); return; }
  }
  if (!state) return answer('default');
  if (kind === 'teampreview') {
    const n = state.sides[state.side].pokemon.length;
    const k = Math.min(n, state.pickedSize || 4);
    const order = [...Array(n).keys()].map(i => i + 1).sort(() => rand() - 0.5).slice(0, k);
    return answer(`team ${order.join('')}`);
  }
  if (!Array.isArray(state.options) || !state.options.length) return answer('default');
  const forced = state.request === 'switch';
  const a = randomJoint(state.options, forced).join(', ');
  const b = randomJoint(state.options, forced).join(', ');
  return answer(a, a === b ? [{choice: a, p: 1}] : [{choice: a, p: 0.6}, {choice: b, p: 0.4}]);
}

function setState(json) {
  try {
    state = JSON.parse(json);
  } catch (e) {
    state = null;
    out(`info error bad json: ${e.message}`);
    return;
  }
  if (process.env.STUB_STATES) require('fs').appendFileSync(process.env.STUB_STATES, json + '\n');
  const errs = schemaErrors(state);
  if (errs.length) out(`info error schema: ${errs.slice(0, 5).join('; ')}`);
}

readline.createInterface({input: process.stdin}).on('line', raw => {
  const line = raw.trim();
  const sp = line.indexOf(' ');
  const cmd = sp < 0 ? line : line.slice(0, sp);
  const rest = sp < 0 ? '' : line.slice(sp + 1);
  switch (cmd) {
  case 'vgc': out('id name stub-engine'); out('vgcok'); break;
  case 'isready':
    // answers come in order: a slow answer delays readyok too
    if (FAULT === 'slow' && decisions === FAULT_AT) setTimeout(() => out('readyok'), +(process.env.STUB_SLOW_MS || 3000) + 1);
    else if (!(FAULT === 'hang' && decisions >= FAULT_AT)) out('readyok');
    break;
  case 'position': setState(rest); break;
  case 'teampreview': setState(rest.slice(0, rest.lastIndexOf('}') + 1)); decide('teampreview'); break;
  case 'go': decide('move'); break;
  case 'quit': process.exit(0); break;
  case '': break;
  default: out(`info error unknown command ${cmd}`);
  }
});
