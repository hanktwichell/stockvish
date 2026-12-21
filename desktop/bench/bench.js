#!/usr/bin/env node
'use strict';
// Benchmarks of the native engine through its protocol, on ladder positions (positions.js output).
//
//   node desktop/bench/bench.js POSITIONS.jsonl speed|strength|memory [--n N] [--engine FILE]
//        [--ms 100,300,1000] [--threads 1,2,4] [--ref REFERENCE.jsonl]
//
// speed     simulations and wall time of a search, by threads and think time
// strength  win chance given up by the choice made, by threads and think time: the value of the best choice less the
//           value of the one picked, both from a long reference search of the same position. --ref holds those
//           searches (desktop/bench/reference, one line per position in order).
// memory    the process's peak resident memory after team preview and after the searches, by threads
const fs = require('fs');
const {Engine, readPositions} = require('./proto');

const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const sorted = a => [...a].sort((x, y) => x - y);
const quant = (a, q) => sorted(a)[Math.min(a.length - 1, Math.floor(q * a.length))];
const row = xs => console.log('| ' + xs.join(' | ') + ' |');
const head = xs => { row(xs); row(xs.map(() => '---')); };

async function main() {
  const a = process.argv.slice(2);
  const opt = (k, d) => { const i = a.indexOf(k); if (i < 0) return d; const v = a[i + 1]; a.splice(i, 2); return v; };
  const list = (k, d) => String(opt(k, d)).split(',').map(Number);
  const n = +opt('--n', 24);
  const bin = opt('--engine', undefined);
  const refFile = opt('--ref', null);
  const ms = list('--ms', '100,300,1000');
  const threads = list('--threads', '1,2,4');
  const [file, what] = a;
  const pos = readPositions(file, refFile ? 0 : n);

  if (what === 'speed') {
    head(['Think time', 'Threads', 'Simulations', 'Per second', 'Against 1 thread', 'Time taken, median', 'worst']);
    for (const t of ms) {
      let one = null;
      for (const th of threads) {
        const e = new Engine(bin);
        const rs = [];
        for (const p of pos) rs.push(await e.go(p.state, {ms: t, threads: th}));
        e.close();
        const ok = rs.filter(r => r.sims);
        const rate = mean(ok.map(r => r.sims / r.wall * 1000));
        one ??= rate;
        row([`${t} ms`, th, Math.round(mean(ok.map(r => r.sims))), Math.round(rate), `${(rate / one).toFixed(2)}x`,
          `${quant(ok.map(r => r.wall), 0.5).toFixed(0)} ms`, `${quant(ok.map(r => r.wall), 1).toFixed(0)} ms`]);
      }
    }
  } else if (what === 'strength') {
    const ref = fs.readFileSync(refFile, 'utf8').trim().split('\n').map(l => JSON.parse(l));
    if (ref.length !== pos.length) throw new Error(`${ref.length} reference lines for ${pos.length} positions`);
    head(['Think time', 'Threads', 'Win chance given up', '95%', 'Same choice as the reference']);
    for (const t of ms) for (const th of threads) {
      const e = new Engine(bin);
      const loss = [];
      let same = 0;
      for (let i = 0; i < pos.length; i++) {
        if (!ref[i].values || ref[i].values.length < 2) continue;
        const v = new Map(ref[i].values);
        const r = await e.go(pos[i].state, {ms: t, threads: th});
        if (!v.has(r.likeliest)) continue;
        loss.push(Math.max(...v.values()) - v.get(r.likeliest));
        same += r.likeliest === ref[i].choice;
      }
      e.close();
      const m = mean(loss);
      const h = 1.96 * Math.sqrt(mean(loss.map(x => (x - m) ** 2)) / (loss.length - 1));
      row([`${t} ms`, th, `${(100 * m).toFixed(2)} points`, `±${(100 * h).toFixed(2)}`, `${(100 * same / loss.length).toFixed(0)}% of ${loss.length}`]);
    }
  } else if (what === 'memory') {
    head(['Threads', 'Started', 'After the searches', 'After team preview too']);
    for (const th of threads) {
      const e = new Engine(bin);
      await e.send('vgc');
      const m0 = e.peakMB();
      for (const p of pos) await e.go(p.state, {ms: ms[ms.length - 1], threads: th});
      const m1 = e.peakMB();
      const pv = JSON.parse(JSON.stringify(pos[0].state));
      pv.request = 'teampreview';
      for (const s of pv.sides) for (const m of s.pokemon) Object.assign(m, {active: null, fainted: false, status: '', boosts: {}, volatiles: []});
      await e.send(`teampreview ${JSON.stringify(pv)} movetime 1000 threads ${th}`);
      row([th, `${m0.toFixed(0)} MB`, `${m1.toFixed(0)} MB`, `${e.peakMB().toFixed(0)} MB`]);
      e.close();
    }
  } else {
    throw new Error('speed, strength or memory');
  }
}
main().catch(e => { console.error(e); process.exit(1); });
