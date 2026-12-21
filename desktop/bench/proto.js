'use strict';
// A small driver for the engine binary's text protocol (engine/docs/ENGINE.md, "Protocol").
const {spawn} = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const DEFAULT = path.join(__dirname, '..', '..', 'engine', 'target', 'release', 'engine');

class Engine {
  constructor(bin = process.env.VGC_ENGINE || DEFAULT, env = {}) {
    if (!fs.existsSync(bin)) throw new Error(`no engine at ${bin}: run cargo build --release in engine/`);
    this.p = spawn(bin, [], {stdio: ['pipe', 'pipe', 'inherit'], env: {...process.env, ...env}});
    this.lines = [];
    this.wait = null;
    this.p.on('exit', c => { if (this.wait) this.wait.rej(new Error(`engine exited (${c})`)); });
    readline.createInterface({input: this.p.stdout}).on('line', l => {
      if (l !== 'readyok') { this.lines.push(l); return; }
      const w = this.wait;
      this.wait = null;
      w.res(this.lines.splice(0));
    });
  }
  /** Sends the text and resolves with every line of the answer. */
  send(text) {
    return new Promise((res, rej) => { this.wait = {res, rej}; this.p.stdin.write(text + '\nisready\n'); });
  }
  /** One search: {move, policy, value, sims, reported (the engine's own ms), wall (ours), errors}. */
  async go(state, {ms = 1000, threads = 1, dets} = {}) {
    const loaded = await this.send(`position ${JSON.stringify(state)}`);
    const t0 = process.hrtime.bigint();
    const out = await this.send(`go movetime ${ms} threads ${threads}${dets ? ` dets ${dets}` : ''}`);
    const wall = Number(process.hrtime.bigint() - t0) / 1e6;
    const info = out.find(l => l.startsWith('info sims')) || '';
    const num = k => { const m = new RegExp(`${k} ([\\d.]+)`).exec(info); return m ? +m[1] : null; };
    const best = out.find(l => l.startsWith('bestmove '));
    const pol = out.find(l => l.startsWith('policy '));
    const policy = pol ? JSON.parse(pol.slice(7)) : [];
    return {move: best && best.slice(9), likeliest: policy.length ? policy[0].choice : best && best.slice(9), policy,
      value: num('value'), sims: num('sims'), rows: num('rows'), cols: num('cols'), reported: num('time'), wall,
      errors: [...loaded, ...out].filter(l => l.startsWith('info error'))};
  }
  /** Peak resident memory so far, MB (Linux). */
  peakMB() {
    const m = /VmHWM:\s+(\d+)/.exec(fs.readFileSync(`/proc/${this.p.pid}/status`, 'utf8'));
    return +m[1] / 1024;
  }
  close() { this.p.stdin.end('quit\n'); }
}

function readPositions(file, n, pick = () => true) {
  const all = fs.readFileSync(file, 'utf8').trim().split('\n').map(l => JSON.parse(l)).filter(pick);
  // spread evenly over the file, so the sample covers games and turns alike
  return n && n < all.length ? Array.from({length: n}, (_, i) => all[Math.floor((i + 0.5) * all.length / n)]) : all;
}

module.exports = {Engine, readPositions};
