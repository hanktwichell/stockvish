'use strict';
// A harness player that asks the Rust engine (target/release/engine) for each decision.
// Spec: "eng[:MS][:ots|cts][:tN][:dK][:u=FILE][:h=FILE][:w=FILE][:pick=mix|max|br][:pvpick=mix|max][:pv=MS][:crn][:bring][:pn]" (dK: K guesses at hidden sets; u=FILE: priors other
// than data/usage.json; h=FILE: a human policy file; w=FILE: a value network file) e.g. eng:500:ots:t1. One engine
// process per player object. "SPEC_A|SPEC_B" plays an A/B test: one arm drawn at random per game (ctx.memo.arm).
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

/** What each of the opponent's active Pokémon did in turn `turn`, from this side's protocol log: per slot (a, b)
 * `move:<id>`, `switch:<species id>` (a switch before any move), or `-`. For the engine's `oppdid`. */
function oppDid(lines, oppSide, turn) {
  const {toID} = require('../harness/lib/sd');
  let i = lines.findIndex(l => l === `|turn|${turn}`);
  if (i < 0) return null;
  const out = ['-', '-'];
  let moved = false;
  for (i++; i < lines.length && !lines[i].startsWith('|turn|'); i++) {
    const f = lines[i].split('|');
    const who = f[2] || '';
    const m = /^(p[12])([ab]): /.exec(who);
    if (f[1] === 'move') {
      const own = !f.slice(4).some(x => x.startsWith('[from]'));
      if (m && own && m[1] === oppSide) {
        const k = m[2] === 'a' ? 0 : 1;
        if (out[k] === '-') out[k] = `move:${toID(f[3])}`;
      }
      moved = true;
    } else if (f[1] === 'switch' && !moved && m && m[1] === oppSide) {
      const k = m[2] === 'a' ? 0 : 1;
      if (out[k] === '-') out[k] = `switch:${toID((f[3] || '').split(',')[0])}`;
    }
  }
  return out;
}

/** "SPEC_A|SPEC_B": an A/B test, one arm drawn at random per game (ctx.memo.arm, "A" or "B", saved with the game). */
function abPlayer(specs) {
  // one arm per game, uniformly: 'A', 'B', 'C', ... in the order given
  const arms = specs.map(single);
  const names = specs.map((_, i) => String.fromCharCode(65 + i));
  const choose = (request, ctx) => {
    if (!ctx.memo.arm) ctx.memo.arm = names[Math.floor(Math.random() * arms.length)];
    return arms[names.indexOf(ctx.memo.arm)].choose(request, ctx);
  };
  return {name: specs.join('|'), choose, stats: Object.fromEntries(names.map((n, i) => [n, arms[i].stats])),
    close: () => Promise.all(arms.map(a => a.close()))};
}

function fromSpec(spec) {
  const specs = spec.split('|');
  return specs.length > 1 ? abPlayer(specs) : single(spec);
}

function single(spec) {
  const parts = spec.split(':').slice(1);
  let ms = 300, pvMs = null, mode = 'ots', threads = 1, dets = '', env = {};
  for (const p of parts) {
    if (/^\d+$/.test(p)) ms = +p;
    else if (/^pv=\d+$/.test(p)) pvMs = +p.slice(3);   // team preview's search time (default 3 x MS)
    else if (p === 'ots' || p === 'cts') mode = p;
    else if (/^t\d+$/.test(p)) threads = +p.slice(1);
    else if (/^d\d+$/.test(p)) dets = ` dets ${p.slice(1)}`;
    else if (p.startsWith('u=')) env.VGC_USAGE = p.slice(2);   // this player's priors (closed sheets)
    else if (p.startsWith('player=')) env.VGC_PLAYER = p.slice(7).replace(/\//g, ':');   // '/' for ':' (search/300/pv=h)
    else if (p.startsWith('h=')) env.VGC_HUMAN = p.slice(2);   // this player's human policy file
    else if (p.startsWith('w=')) env.VGC_EVAL_WEIGHTS = p.slice(2);   // this player's value network file
    else if (p.startsWith('pick=')) env.VGC_PICK = p.slice(5);   // mix | max | br: how the turn's choice is taken
    else if (p.startsWith('pvpick=')) env.VGC_PICK_PREVIEW = p.slice(7);   // mix | max: the same for team preview
    else if (p === 'crn') env.VGC_CRN = '1';   // common random numbers in the search's samples
    else if (p === 'bring') env.VGC_BRING = '1';   // the preview model's odds for the opponent's unseen picks
    else if (p === 'pn') env.VGC_PREVIEW_NET = '1';   // the preview search reads the human preview network
  }
  const eng = new Engine(env);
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
      // the adaptive prior: tell the engine what the opponent did on the turn it last chose for
      if (!request.teamPreview && request.active && !request.forceSwitch) {
        const lines = ctx.log();
        const turns = lines.filter(l => l.startsWith('|turn|'));
        const turn = turns.length ? +turns[turns.length - 1].slice(6) : 0;
        if (ctx.memo.askedTurn && ctx.memo.askedTurn < turn) {
          const did = oppDid(lines, ctx.side === 'p1' ? 'p2' : 'p1', ctx.memo.askedTurn);
          if (did) {
            const b = await eng.ask(`oppdid ${did.join(' ')}\nisready`);
            if (process.env.ENGINE_DEBUG) console.error('oppdid', did.join(' '), b.join(' | '));
          }
        }
        ctx.memo.askedTurn = turn;
      }
      const cmd = request.teamPreview ? `teampreview ${JSON.stringify(state)} movetime ${pvMs === null ? ms * 3 : pvMs} threads ${threads}`
        : `position ${JSON.stringify(state)}\ngo movetime ${ms} threads ${threads}${dets}`;
      const out = await eng.ask(cmd);
      const err = out.find(l => l.startsWith('info error'));
      if (err) { stats.errors++; if (process.env.ENGINE_DEBUG) console.error(err, JSON.stringify(state)); }
      const best = out.find(l => l.startsWith('bestmove'));
      choice = best ? best.slice(9).trim() : null;
      // what the engine thought, per decision, for the game's record (ctx.memo.thinking: the ladder client saves it)
      const turnLine = ctx.log().filter(l => l.startsWith('|turn|')).pop();
      (ctx.memo.thinking ||= []).push({turn: turnLine ? +turnLine.slice(6) : 0, preview: !!request.teamPreview,
        choice, info: out.filter(l => l.startsWith('info'))});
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
        const merged = mine.map((c, i) => (legal[i] && legal[i].includes(c)) ? c : fb[i]);
        // a kept slot and the fallback's slot can't switch to the same Pokémon (or both Mega Evolve)
        const sw = merged.filter(c => c.startsWith('switch'));
        const clash = new Set(sw).size < sw.length || merged.filter(c => c.endsWith(' mega')).length > 1;
        choice = (clash ? fb : merged).join(', ');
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
