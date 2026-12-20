'use strict';
// The review page's worker: a pasted Showdown log -> per-turn positions (tools/logs/ingest.js, bundled with the
// battle tracker) -> the engine (vgc.wasm) reviews each turn. Messages in: {log, ms}. Out: {type: 'start', turns,
// teams, names, winner} | {type: 'rows', turn, rows} | {type: 'done'} | {type: 'error', error}.
const {ingest} = require('../../tools/logs/ingest');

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

self.onmessage = async e => {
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
