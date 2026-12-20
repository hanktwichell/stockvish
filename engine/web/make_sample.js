#!/usr/bin/env node
'use strict';
// Reviews the sample game (web/sample.log, a public replay with the players' names replaced) with the built worker
// and engine, as the page would, and writes web/dist/sample.json, the review the page shows at load.
//
//   node web/make_sample.js [MS]     (after web/build.js)
const fs = require('fs');
const path = require('path');
const DIST = path.join(__dirname, 'dist');
const ms = +(process.argv[2] || 3000);
const log = fs.readFileSync(path.join(__dirname, 'sample.log'), 'utf8');
const replay = (/^\|tier\|.*$/m.exec(log) || [''])[0] && fs.readFileSync(path.join(__dirname, 'sample.id'), 'utf8').trim();
global.self = global;
global.fetch = async u => ({arrayBuffer: async () => fs.readFileSync(path.join(DIST, u))});
const out = {teams: null, names: {p1: '', p2: ''}, winner: null, rows: [], replay};
global.postMessage = m => {
  if (m.type === 'start') { out.teams = m.teams; out.winner = m.winner; }
  if (m.type === 'rows') { out.rows.push(...m.rows); process.stderr.write(`turn ${m.turn}\n`); }
  if (m.type === 'error') { console.error(m.error); process.exit(1); }
  if (m.type === 'done') {
    for (const r of out.rows) delete r.g;
    fs.writeFileSync(path.join(DIST, 'sample.json'), JSON.stringify(out));
    console.log(`sample.json: ${out.rows.length} rows`);
  }
};
require(path.join(DIST, 'worker.js'));
self.onmessage({data: {log, ms}});
