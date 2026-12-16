'use strict';
// A harness player that asks the Rust engine (target/release/engine) for each decision.
// Spec: "eng[:MS][:ots|cts][:tN][:dK]" (dK: K guesses at hidden sets) e.g. eng:500:ots:t1. One engine process per player object.
// The engine's choice is checked against the request's legal options per slot; an illegal slot falls back to the
// harness's heuristic choice (counted in `fallbacks`).
const {spawn} = require('child_process');
const path = require('path');
const readline = require('readline');
const {StateBuilder} = require('../harness/state');
const {perSlot} = require('../harness/lib/choices');

const ENGINE = process.env.VGC_ENGINE || path.join(__dirname, '..', 'target', 'release', 'engine');

class Engine {
  constructor(env) {
    this.p = spawn(ENGINE, [], {stdio: ['pipe', 'pipe', 'inherit'], env: {...process.env, ...env}});
    this.waiters = [];
    this.lines = [];
    readline.createInterface({input: this.p.stdout}).on('line', l => {
      this.lines.push(l);
      if (l.startsWith('bestmove') || l === 'readyok') {
        const w = this.waiters.shift();
        const got = this.lines;
        this.lines = [];
        if (w) w(got);
      }
    });
  }
  ask(cmd) {
    return new Promise(res => { this.waiters.push(res); this.p.stdin.write(cmd + '\n'); });
  }
  close() { try { this.p.stdin.write('quit\n'); this.p.stdin.end(); } catch (e) {} }
}

/** Our own locks that only the request shows (Outrage-likes, recharge): one move offered where the set has more. */
function markLocks(state, request) {
  if (!request.active) return;
  const mine = state.sides[state.side].pokemon;
  request.active.forEach((act, slot) => {
    const mon = mine.find(p => p.active === slot);
    if (!mon || !act || !act.moves || act.moves.length !== 1) return;
    const id = act.moves[0].id;
    mon.volatiles = mon.volatiles || [];
    if (id === 'recharge') mon.volatiles.push('mustrecharge');
    else if ((mon.moves || []).length > 1 && !mon.volatiles.some(v => v.startsWith('choicelock'))) mon.volatiles.push(`lockedmove:${id}`);
  });
}

function fromSpec(spec) {
  const parts = spec.split(':').slice(1);
  let ms = 300, mode = 'ots', threads = 1, dets = '';
  for (const p of parts) {
    if (/^\d+$/.test(p)) ms = +p;
    else if (p === 'ots' || p === 'cts') mode = p;
    else if (/^t\d+$/.test(p)) threads = +p.slice(1);
    else if (/^d\d+$/.test(p)) dets = ` dets ${p.slice(1)}`;
  }
  const eng = new Engine({});
  const stats = {fallbacks: 0, decisions: 0, errors: 0};
  const fallback = require('../harness/players').heuristicPlayer();
  async function choose(request, ctx) {
    if (!ctx.memo.sb) ctx.memo.sb = new StateBuilder(ctx, mode);
    const sb = ctx.memo.sb;
    stats.decisions++;
    let choice = null;
    try {
      const state = sb.build(request);
      if (!state) return 'default';
      markLocks(state, request);
      const cmd = request.teamPreview ? `teampreview ${JSON.stringify(state)} movetime ${ms * 3} threads ${threads}`
        : `position ${JSON.stringify(state)}\ngo movetime ${ms} threads ${threads}${dets}`;
      const out = await eng.ask(cmd);
      const err = out.find(l => l.startsWith('info error'));
      if (err) { stats.errors++; if (process.env.ENGINE_DEBUG) console.error(err, JSON.stringify(state)); }
      const best = out.find(l => l.startsWith('bestmove'));
      choice = best ? best.slice(9).trim() : null;
      if (choice === 'default') choice = null;
    } catch (e) {
      stats.errors++;
      if (process.env.ENGINE_DEBUG) console.error(e);
    }
    if (choice && !request.teamPreview) {
      // per-slot legality check
      const legal = perSlot(request).map(l => l.map(o => o.choice));
      let mine = choice.split(',').map(s => s.trim());
      if (mine.length < legal.length) {
        // the engine leaves empty slots out: put "pass" where that is the only option
        const it = mine[Symbol.iterator]();
        mine = legal.map(l => (l.length === 1 && l[0] === 'pass') ? 'pass' : (it.next().value || l[0]));
        choice = mine.join(', ');
      }
      if (mine.length !== legal.length || mine.some((c, i) => !legal[i].includes(c))) {
        if (process.env.ENGINE_DEBUG) {
          console.error('illegal', choice, JSON.stringify(legal));
          require('fs').appendFileSync('/tmp/engine_illegal.jsonl', JSON.stringify({choice, legal, request, state: sb.build(request)}) + '\n');
        }
        const fb = (await fallback.choose(request, ctx)).split(',').map(s => s.trim());
        choice = mine.map((c, i) => (legal[i] && legal[i].includes(c)) ? c : fb[i]).join(', ');
        stats.fallbacks++;
      }
    }
    if (!choice) { stats.fallbacks++; choice = await fallback.choose(request, ctx); }
    sb.chose(request, choice);
    return choice;
  }
  return {name: spec, choose, stats, close: () => eng.close()};
}

module.exports = {fromSpec};
