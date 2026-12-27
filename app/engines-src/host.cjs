/**
 * A build of web/engines in Node, for scripts and tests: `node engines-src/host.cjs dragonite-1.9`, then one JSON message a line on stdin
 * ({op: 'best', id, log, request, ms, sheets, teams, top}), one JSON reply a line on stdout, as scripts/rust-host.cjs does for the app's engine.
 */
const fs = require('fs'), path = require('path'), readline = require('readline');
const dir = path.join(__dirname, '../web/engines');
globalThis.self = globalThis;
globalThis.fetch = async url => { const f = path.join(dir, url); return fs.existsSync(f) ? new Response(fs.readFileSync(f)) : new Response(null, { status: 404 }); };
globalThis.postMessage = m => { if (m.op !== 'progress') process.stdout.write(JSON.stringify(m) + '\n'); };
(0, eval)(fs.readFileSync(path.join(dir, 'worker.js'), 'utf8'));
onmessage({ data: { op: 'load', dir: process.argv[2] } });
readline.createInterface({ input: process.stdin }).on('line', l => { if (l.trim()) onmessage({ data: JSON.parse(l) }); }).on('close', () => onmessage({ data: { op: 'end' } }));
