// Stands in for the Engine project's WebAssembly worker (engine/web/dist/worker.js) in the desktop app: the same
// messages in and out, answered by the desktop app's engine service (src/engine/service.js), which runs the native
// engine and falls back to WebAssembly.
//
// app/ loads it in two places, unchanged: the page as `new Worker('engine/worker.js')`, and game reviews through
// app/scripts/rust-host.cjs, which evaluates this file in Node with `self` standing in for the worker scope.
// app/'s server reads the ops an engine answers from its source (`op === '...'`), so they are spelled out here.
'use strict';
const answers = op => op === 'best' || op === 'policy';

async function askService(msg) {
  const body = JSON.stringify(msg);
  if (typeof process === 'undefined' || !process.env.STOCKVISH_ENGINE_URL) {
    return (await fetch('/desktop/engine', { method: 'POST', body })).json();
  }
  // In Node: rust-host.cjs replaces fetch, so use http directly.
  const http = process.getBuiltinModule('node:http');
  return new Promise((resolve, reject) => {
    const req = http.request(process.env.STOCKVISH_ENGINE_URL, { method: 'POST', headers: { authorization: process.env.STOCKVISH_ENGINE_TOKEN } }, res => {
      let text = '';
      res.setEncoding('utf8').on('data', d => { text += d; }).on('end', () => { try { resolve(JSON.parse(text)); } catch (e) { reject(e); } });
    });
    req.on('error', reject).end(body);
  });
}

self.onmessage = async e => {
  const { op, id } = e.data || {};
  if (!answers(op)) return self.postMessage({ type: 'error', op, id, error: `This engine doesn't answer "${op}".` });
  try {
    self.postMessage({ ...await askService(e.data), id });
  } catch (err) {
    self.postMessage({ op, id, error: String(err?.message || err) });
  }
};
