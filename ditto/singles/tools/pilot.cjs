// pilot.cjs: Ditto singles as a player of the ladder client (engine/harness/ladder.js), which takes players from outside through $PILOTS_MODULE:
//   PILOTS_MODULE=$PWD/ditto/singles/tools/pilot.cjs node engine/harness/ladder.js --format gen9randombattle --player pilot:mcts:steer=0.25:net=FILE:ms=2000 ...
// $DITTO_SINGLES: the program `play` (default: this folder's own build). One program a game; another takes over if it dies. A new program deals its
// guesses for some seconds the first time (they are kept beside the program from then on), and one is always kept ready beforehand. Without an answer twice
// over, Showdown's own `default` is sent.
'use strict';
const { spawn } = require('child_process'); const fs = require('fs'); const path = require('path'); const readline = require('readline');
const BIN = process.env.DITTO_SINGLES || path.join(__dirname, '..', 'target', 'release', 'play');
const VERSION = fs.readFileSync(path.join(__dirname, '..', 'VERSION'), 'utf8').trim();   // of the engine that plays: raised only when a version has passed its tests
const spare = new Map();
const run = spec => { const p = spawn(BIN, [spec], { stdio: ['pipe', 'pipe', 'pipe'] }); p.said = 0; p.on('error', () => {}); p.stdin.on('error', () => {}); return p; };
const hold = (p, f) => { for (const x of [p, p.stdin, p.stdout, p.stderr]) if (x && x[f]) x[f](); };   // a spare one does not keep the client from ending
const warm = spec => { if (spare.has(spec)) return; const p = run(spec); hold(p, 'unref'); spare.set(spec, p); p.on('exit', () => { if (spare.get(spec) === p) spare.delete(spec); }); };
const take = spec => { const p = spare.get(spec); spare.delete(spec); setTimeout(() => warm(spec), 5000).unref(); if (!p) return run(spec); hold(p, 'ref'); return p; };
exports.makePilot = spec => {
  const stats = { decisions: 0, engine: 0, fallbacks: 0, timeouts: 0, crashes: 0, slowest: 0, refused: 0 }; const ms = +(/(?:^|:)ms=(\d+)/.exec(spec) || [0, 10000])[1]; let c = null, wait = null, why = '';
  const start = () => {
    const p = c = take(spec);
    readline.createInterface({ input: p.stdout }).on('line', l => { if (p === c && wait) { const w = wait; wait = null; w(l); } }); readline.createInterface({ input: p.stderr }).on('line', l => { why = l; });
    p.on('exit', () => { if (p !== c) return; c = null; if (wait) { stats.crashes++; const w = wait; wait = null; w(null); } });
  };
  // the whole story again for a program that has not heard it, else what is new
  const tell = (ctx, req) => { if (!c) { start(); c.stdin.write('>new\n'); } const l = ctx.log(); c.stdin.write(l.slice(c.said).map(x => x + '\n').join('') + '|request|' + JSON.stringify(req) + '\n>go\n>why\n'); c.said = l.length; };
  const ask = (ctx, req) => new Promise(done => {
    const t = setTimeout(() => { if (!wait) return; stats.timeouts++; const w = wait; wait = null; const p = c; c = null; if (p) p.kill('SIGKILL'); w(null); }, ms + 12000); wait = x => { clearTimeout(t); done(x); }; why = ''; tell(ctx, req);
  });
  warm(spec);
  return {
    name: `ditto-singles-${VERSION}`, stats,
    async startGame() { if (c && c.said) { c.stdin.write('>new\n'); c.said = 0; } },
    async choose(req, ctx) {
      stats.decisions++; if (ctx.error) { stats.refused++; }
      const t = Date.now(); let a = await ask(ctx, req); if (a === null) a = await ask(ctx, req); const took = Date.now() - t; stats.slowest = Math.max(stats.slowest, took);
      await new Promise(r => setTimeout(r, 5)); (ctx.memo.thinking ||= []).push({ info: [why], answer: a, ms: took, error: ctx.error || undefined });
      if (!a || a === 'default') { stats.fallbacks++; if (!a) { ctx.memo.thinking[ctx.memo.thinking.length - 1].answer = 'default'; return 'default'; } } else stats.engine++;
      return a;
    },
    async close() { const p = c; c = null; if (p) p.stdin.end(); },
  };
};
