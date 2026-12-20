'use strict';
// The engine's worker (docs/ENGINE.md, "Browser (WebAssembly)").
// Review: a pasted Showdown log -> per-turn positions (tools/logs/ingest.js, bundled with the battle tracker) -> the
// engine (vgc.wasm) reviews each turn. Messages in: {log, ms}. Out: {type: 'start', turns, teams, names, winner} |
// {type: 'rows', turn, rows} | {type: 'done'} | {type: 'error', error}.
// Best: {op: 'best', id, log, request, ms, sheets: 'open'|'closed', teams: [p1Export, p2Export], top} -> {op: 'best',
// id, choice, policy, values, value, p1_win, sims} (team preview too: the request says which), or {op: 'best', id,
// error}. The position is built from the log as the player sees it and the request, as the ladder player builds it
// (harness/state.js); on closed sheets the engine fills what wasn't seen from usage.
const {ingest} = require('../../tools/logs/ingest');
const {makeTracker, buildState} = require('../../harness/state');
const {Teams} = require('../../harness/lib/sd');

let E = null;
const enc = new TextEncoder(), dec = new TextDecoder();

async function engine() {
  if (E) return E;
  const env = {now_ms: () => performance.now()};
  const res = await fetch('vgc.wasm');
  const {instance} = await WebAssembly.instantiate(await res.arrayBuffer(), {env});
  E = instance.exports;
  return E;
}

function call(fn, s, ...rest) {
  const b = enc.encode(s);
  const p = E.vgc_alloc(b.length);
  new Uint8Array(E.memory.buffer, p, b.length).set(b);
  const o = fn(p, b.length, ...rest);
  const n = E.vgc_out_len();
  const out = dec.decode(new Uint8Array(E.memory.buffer, o, n));
  E.vgc_free(p, b.length);
  return out;
}

/** The decision for one player: see the header. */
async function best(d) {
  const req = typeof d.request === 'string' ? JSON.parse(d.request) : d.request;
  if (!req || !req.side) throw new Error('no request');
  const side = req.side.id;
  const foe = side === 'p1' ? 'p2' : 'p1';
  const lines = String(d.log || '').split('\n');
  const teams = d.teams || [];
  const fromText = t => (t ? Teams.import(t) : null);
  // our sets: the export text if given (for stat points), else what the request shows
  let team = fromText(teams[side === 'p1' ? 0 : 1]);
  if (!team || !team.length) {
    team = req.side.pokemon.map(p => ({name: p.ident.slice(p.ident.indexOf(': ') + 2), species: p.details.split(', ')[0],
      item: p.item || '', ability: p.ability || p.baseAbility || '', moves: p.moves, nature: '', evs: {}}));
  }
  let oppSheet = null;
  if (d.sheets !== 'closed') {
    oppSheet = fromText(teams[side === 'p1' ? 1 : 0]);
    if (!oppSheet || !oppSheet.length) {
      const l = lines.find(x => x.startsWith(`|showteam|${foe}|`));
      oppSheet = l ? Teams.unpack(l.slice(`|showteam|${foe}|`.length)) : null;
    }
  }
  const mode = oppSheet && oppSheet.length ? 'ots' : 'cts';
  const tracker = makeTracker(side, {team, oppSheet, mode});
  for (const l of lines) tracker.feed(l);
  const state = buildState({request: req, tracker, side, mode, team, oppSheet});
  if (!state) throw new Error('no decision to make for this request');
  await engine();
  const out = JSON.parse(call(E.vgc_best, JSON.stringify(state), d.ms || 1000, (d.seed || 1) >>> 0, d.top || 10));
  return {op: 'best', id: d.id, sheets: mode === 'ots' ? 'open' : 'closed', ...out};
}

self.onmessage = async e => {
  if (e.data && e.data.op === 'best') {
    try {
      self.postMessage(await best(e.data));
    } catch (err) {
      self.postMessage({op: 'best', id: e.data.id, error: String(err && err.message || err)});
    }
    return;
  }
  try {
    const {log, ms} = e.data;
    const out = [];
    const why = ingest({id: 'game', t: 0, log}, out, {unfinished: true});
    if (why) {
      self.postMessage({type: 'error', error: why});
      return;
    }
    await engine();
    const first = JSON.parse(out[0]);
    const names = {p1: '', p2: ''};
    for (const l of log.split('\n')) {
      const m = /^\|player\|(p[12])\|([^|]*)/.exec(l);
      if (m && m[2]) names[m[1]] = m[2];
    }
    self.postMessage({type: 'start', turns: out.length, teams: JSON.parse(call(E.vgc_teams, out[0])), names,
      winner: first.winner});
    let seed = 1;
    for (const line of out) {
      const rec = JSON.parse(line);
      const rows = JSON.parse(call(E.vgc_review, line, ms, 2, seed++));
      self.postMessage({type: 'rows', turn: rec.turn, rows: Array.isArray(rows) ? rows : []});
    }
    self.postMessage({type: 'done'});
  } catch (err) {
    self.postMessage({type: 'error', error: String(err && err.message || err)});
  }
};
