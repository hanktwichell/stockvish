#!/usr/bin/env node
'use strict';
// Finds searches that run far past their time: each position searched once, those over --limit ms written out.
//
//   node desktop/bench/hangs.js POSITIONS.jsonl OUT.jsonl [--ms 150] [--limit 4000] [--n N] [--jobs 4] [--engine FILE]
const fs = require('fs');
const {Engine, readPositions} = require('./proto');
async function main() {
  const a = process.argv.slice(2);
  const opt = (k, d) => { const i = a.indexOf(k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v; };
  const ms = +opt('--ms', 150), limit = +opt('--limit', 4000), n = +opt('--n', 0), jobs = +opt('--jobs', 4);
  const bin = opt('--engine', undefined);
  const pos = readPositions(a[0], n);
  const out = fs.openSync(a[1], 'w');
  let next = 0, hung = 0;
  const wall = [];
  await Promise.all(Array.from({length: jobs}, async () => {
    let e = new Engine(bin);
    for (let i; (i = next++) < pos.length;) {
      let timer;
      const late = new Promise(res => { timer = setTimeout(() => res('late'), limit); });
      const search = e.go(pos[i].state, {ms});
      search.catch(() => {});
      const r = await Promise.race([search, late]);
      clearTimeout(timer);
      if (r === 'late') {
        hung++;
        fs.writeSync(out, JSON.stringify(pos[i]) + '\n');
        e.p.kill('SIGKILL');
        e = new Engine(bin);
      } else if (r.sims) wall.push(r.wall);
    }
    e.close();
  }));
  wall.sort((x, y) => x - y);
  const q = p => wall[Math.min(wall.length - 1, Math.floor(p * wall.length))].toFixed(0);
  console.log(`${pos.length} positions at ${ms} ms: ${hung} over ${limit} ms; the rest took ${q(0.5)} ms (median), ${q(0.9)} (90%), ${q(0.99)} (99%), ${q(1)} (worst)`);
}
main().catch(e => { console.error(e); process.exit(1); });
