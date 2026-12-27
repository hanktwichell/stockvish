/**
 * Runs the Engine project's WebAssembly worker (site/engine/worker.js + vgc.wasm) in Node, for scripts
 * that want the Rust engine's answer: one JSON message a line on stdin ({op: 'best', id, log, request, ms,
 * sheets, teams, top}, as the worker takes it), one JSON reply a line on stdout.
 *
 * The worker is a classic browser worker script, so it runs here with `self` standing in for the worker
 * scope. VGC_ENGINE_DIST picks another build.
 */
const fs = require('fs'), path = require('path'), readline = require('readline');
const DIST = process.env.VGC_ENGINE_DIST || path.join(__dirname, '..', 'site', 'engine');
const out = [];
const scope = { postMessage: m => process.stdout.write(JSON.stringify(m) + '\n') };
globalThis.self = scope;
globalThis.fetch = async () => ({ arrayBuffer: async () => fs.readFileSync(path.join(DIST, 'vgc.wasm')) });
// What RustHost puts around a worker that hasn't got it yet (src/engine/spreads-worker.ts).
const worker = fs.readFileSync(path.join(DIST, 'worker.js'), 'utf8'), [before, after] = worker.includes('self.spreads') ? ['', ''] : JSON.parse(process.env.VGC_WORKER_WRAP || '["",""]');
(0, eval)(before + worker + after);
// One message at a time: the search is synchronous inside the worker's handler, which may be async.
let chain = Promise.resolve();
readline.createInterface({ input: process.stdin }).on('line', line => {
  if (!line.trim()) return;
  chain = chain.then(() => scope.onmessage({ data: JSON.parse(line) }));
});
