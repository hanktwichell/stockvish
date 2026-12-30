'use strict';
// A harness player backed by an engine process speaking the docs/ARCHITECTURE.md protocol: the Rust engine
// (target/release/engine) or the stub (harness/stub_engine.js). One process per player object, kept across games;
// it is restarted if it dies or stops answering.
//
// Spec (CLI --p1/--p2): KIND[:OPT]...  KIND = engine | eng | stub | engine-cts | stub-cts
//   N          movetime in ms (default 1000; team preview gets 3x)   ots | cts   team sheet mode (default ots)
//   tN         engine threads (default 1)                              dN          determinizations ("go ... dets N")
//   noinfer    CTS without harness/infer.js (the engine fills unknowns from usage alone)
//   ad         the adaptive prior (docs/ENGINE.md): the opponent model leans on the human policy only as far as the
//              opponent's play looks like it; each game's belief is its own, and with mem= it carries to the next game
//   mem=FILE   per-opponent memory (harness/opp_memory.js): an opponent met before with the same team starts with
//              the sets, Megas and picks it showed then; each finished game is added to FILE
//   mw=D/S[/L] with mem=: at team preview an earlier game counts D for each game since (0.9), and S times as much if we
//              had the team we have now (4); without it every game counts the same. L: a game they lost counts L times as
//              much (1; 0.35 for best-of-threes, where people change their plan after a loss). mw=0.9/8@0.8: a game with
//              our team of now ages by later games with that team alone, the others by 0.8 a game, and the back two are
//              guessed from what came with each lead
//   by=NAME    with mem=: the memory is shared with other engines; our own results and turn 1s are NAME's only
//   op         with mem=: on turn 1 the opponent is expected to do what it did on turn 1 of its earlier games with the
//              same leads (`oppOpenings` in the state, src/search/human.rs `Openings`); op=2 in preview's turn-1 look too
//   hb         with mem=: on turn 2, what each of the opponent's Pokémon chose in earlier games moves the prediction
//              too (`oppHabits` in the state, src/search/human.rs `Habits`); hb=all on every later turn as well
//   bk         with mem=, closed sheets: which two they have in the back, from the games they led as they do now
//              (`backs` on their side of the state, src/position.rs), not from how often each was brought
//   own[=H]    with mem=: at team preview, how our own plans did against this opponent with these teams (`ownResults` in the
//              state, src/search/preview.rs `OwnResults`); H: how much a plan's unknowns count for it (0.3). On turn 1,
//              how our own choices did where both sides led like this (`ownOpenings`, src/search/human.rs `OwnOpenings`)
//   book=FILE  team preview: against a six the preview book knows (src/bin/previewbook.rs) with the very team we play, pick from
//              its plans, tried with the real search, instead of searching (`previewBook` in the state); with own, our
//              results with them against this opponent count as before, so a plan that keeps losing makes way
//   who=FILE   who the opponent is, for a human model that knows some players by name (`oppWho` in the state,
//              src/search/human.rs `set_who`): FILE is JSON, from a player's Showdown id to the name in the model (a
//              hash, so that FILE stays on the machine that plays); a player not in it is "ladder". Read anew each game
//   um         closed sheets: a Pokémon knocked out or flinched before it could move counts as the slower one (harness/infer.js
//              `unmovedEvidence`)
//   tp[=FILE]  closed sheets: guess their sets from whole real teams like theirs (harness/team_prior.js; FILE defaults to
//              data/teams_md.json), not from each Pokémon's usage alone
//   fb=random  fallback player (default heuristic)                     path=FILE   engine binary
//   fault=KIND@N   stub only: make decision N fail (crash, hang, illegal, garbage, slow), for testing
//   pv=MS      team preview's time    w=FILE / h=FILE / u=FILE   value network / human policy / usage priors
//   pick=mix|max|br   how the move is taken from the search; pvpick=mix|max the same for team preview
//   style=NAME   one of the six player archetypes (src/search/style.rs): greedy, lookahead, minimax, aggressive,
//              cautious, erratic; it replaces pick for moves (minimax also searches with no human prior)
//   crn        common random numbers in the search's samples
//   bring      closed sheets: the human preview model's odds for which unseen Pokémon the opponent brought
//   t1=W[/S]   team preview: the last share S (0.6) of its time looks at the likely picks' real first turn, weight W
//              ($VGC_PREVIEW_T1, src/search/preview.rs); worth it with a longer pv= (docs/ENGINE.md)
//   rc=TURNS[/PLAYER[/LOOK]]   team preview: our plans raced over the same games, TURNS long, played like people play
//              ($VGC_PREVIEW_RACE, src/search/preview.rs), instead of the matrix and t1=
//   rh=FILE    team preview's race: every other pair of games is played by this human model ($VGC_RACE_HUMAN2)
//   lk=W/FILE  team preview's race: share W of a game's value is what this network (Salamence's) makes of its first position
//              ($VGC_PREVIEW_LOOK, src/search/salnet)
//   pm=REPLY,PLAY[,PREVIEW]@FILE   this network (Salamence's) mixed into what the engine expects of people: of the reply, in the
//              games it plays on for moves, and for team preview ($VGC_POLICY_MIX, src/search/salnet)
//   mr=TURNS[/SHARE[/WEIGHT[/KEEP]]]   moves: the search's best few raced over the same games, TURNS further turns played
//              like people play ($VGC_MOVE_RACE, src/search/mod.rs)
//   rp=FILE    moves: a second look at the other side's reply once every pair has been tried, by this network
//              ($VGC_REPLY, src/search/reply.rs)
//   ag=N       moves: 1 also expects a second Protect in a row from the other side, 2 considers ours too ($VGC_AGAIN)
//   fp=N       moves, closed sheets: the first pass tries each of their choices N times over the guesses together, not twice in
//              each ($VGC_FIRST_PASS)
//   mv=FILE    moves by another engine that speaks the same protocol (Salamence's binary), team preview by this one. Both get
//              the same states and memory; if FILE's engine fails or answers badly, this engine chooses that move itself
//   ms=K=V,K=V...   mv='s settings ($SAL_SET, with commas for its colons)
//   mb         mv='s engine chooses at team preview too, except against a six the preview book has a page for
//   rf=MARGIN/GAMES  moves with mv=: both engines search half the time each, then this one's referee plays both moves on for GAMES
//                   games; this engine's move is made only if it wins more than MARGIN more often, mv='s otherwise
//   mt=SHARE[/MS]   moves with mv=: when mv='s engine gives other moves at least SHARE of its best one's weight, this engine
//              searches too (MS, else the movetime) and the one of those moves it values most is played
//   mo         mb, and nothing else: this engine chooses the moves
//   mp=MS      mv='s engine also thinks for MS at team preview, before this one: it guesses from that who they have in the back
//   pn         team preview: the preview search models the opponent with the human preview network, not its rates
//   te=N       endgames: the lookahead tree to the battle's end once N or fewer Pokémon are left in all ($VGC_TREE_END)
//   A|B|...    an A/B test: one arm per game (ctx.memo.arm)
// e.g. engine:500:cts:t2, stub-cts, eng:300:ots:t1 (agent 1's tools/engine_player.js syntax works too).
// The binary is $VGC_ENGINE, else target/release/engine (or target/release/vgc-engine).
//
// Each decision: `position <state>` + `go movetime N threads T` (or `teampreview <state> movetime N threads T`),
// then `isready`; everything up to `readyok` is the answer, so `policy` (printed after `bestmove`) is never lost.
// The engine's choice is checked against the request's legal options per slot before Showdown sees it. A slot
// with a single legal option (locked move, recharge, pass) is filled with it (`corrected`); any other illegal
// slot, an error, a timeout or a crash falls back to the fallback player's choice (counted in `stats`).
// A choice Showdown rejects anyway is not re-asked of the engine (it would answer the same): the fallback decides,
// except one rejected for something hidden, a trap or an Imprison, which the next request shows (`stats.trapped`).
const {spawn} = require('child_process');
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const {StateBuilder} = require('./state');
const {perSlot, jointOk, hiddenRejection} = require('./lib/choices');

const REPO = path.join(__dirname, '..');

function defaultEnginePath() {
  if (process.env.VGC_ENGINE) return process.env.VGC_ENGINE;
  for (const name of ['engine', 'vgc-engine']) {
    const p = path.join(REPO, 'target', 'release', name);
    if (fs.existsSync(p)) return p;
  }
  return path.join(REPO, 'target', 'release', 'engine');
}

/** One engine process: line protocol with request/response by sentinel line. */
class EngineProcess {
  constructor({cmd, args = [], env = {}}) {
    this.cmd = cmd;
    this.args = args;
    this.env = env;
    this.alive = false;
    this.waiter = null;
    this.buf = [];
    this.stderr = '';
    this.id = '';
  }

  start() {
    const p = spawn(this.cmd, this.args, {stdio: ['pipe', 'pipe', 'pipe'], env: {...process.env, ...this.env}});
    this.proc = p;
    this.alive = true;
    const died = why => {
      if (!this.alive) return;
      this.alive = false;
      if (this.waiter) {
        const w = this.waiter;
        this.waiter = null;
        clearTimeout(w.timer);
        w.reject(Object.assign(new Error(`engine died: ${why}${this.stderr ? ' / ' + this.stderr.trim().slice(-300) : ''}`), {code: 'DIED'}));
      }
    };
    p.on('exit', (code, sig) => died(sig ? `signal ${sig}` : `exit code ${code}`));
    p.on('error', e => died(e.message));
    p.stdin.on('error', () => {});   // EPIPE when it died; reported through 'exit'
    p.stderr.on('data', d => {
      this.stderr = (this.stderr + d).slice(-4000);
      if (process.env.ENGINE_STDERR) process.stderr.write(d);
    });
    readline.createInterface({input: p.stdout}).on('line', line => {
      this.buf.push(line);
      const w = this.waiter;
      if (w && w.until(line)) {
        this.waiter = null;
        clearTimeout(w.timer);
        const lines = this.buf;
        this.buf = [];
        w.resolve(lines);
      }
    });
  }

  /** Writes text and resolves with every line up to and including the one `until` accepts. */
  send(text, until, timeoutMs) {
    return new Promise((resolve, reject) => {
      if (!this.alive) { reject(Object.assign(new Error('engine not running'), {code: 'DIED'})); return; }
      if (this.waiter) { reject(new Error('engine busy')); return; }
      this.buf = [];
      const timer = setTimeout(() => {
        this.waiter = null;
        this.kill();
        reject(Object.assign(new Error(`engine timeout after ${timeoutMs} ms`), {code: 'TIMEOUT'}));
      }, timeoutMs);
      this.waiter = {until, resolve, reject, timer};
      this.proc.stdin.write(text);
    });
  }

  async handshake(timeoutMs = 10000) {
    const lines = await this.send('vgc\n', l => l === 'vgcok', timeoutMs);
    const id = lines.find(l => l.startsWith('id name '));
    this.id = id ? id.slice(8) : '';
    return this.id;
  }

  kill() {
    this.alive = false;
    try { this.proc.kill('SIGKILL'); } catch (e) {}
  }

  async quit() {
    if (!this.proc) return;
    if (this.alive) {
      try { this.proc.stdin.write('quit\n'); this.proc.stdin.end(); } catch (e) {}
      await new Promise(res => {
        const t = setTimeout(() => { this.kill(); res(); }, 1000);
        this.proc.once('exit', () => { clearTimeout(t); res(); });
      });
    }
    this.alive = false;
  }
}

/** {bestmove, policy, info: [...], errors: [...]} from the lines of one answer. */
function parseResponse(lines) {
  const r = {bestmove: null, policy: null, info: [], errors: []};
  for (const l of lines) {
    if (l.startsWith('bestmove ')) r.bestmove = l.slice(9).trim();
    else if (l.startsWith('policy ')) {
      try { r.policy = JSON.parse(l.slice(7)); } catch (e) { r.errors.push('bad policy line: ' + l.slice(0, 80)); }
    } else if (l.startsWith('info error')) r.errors.push(l.slice(11));
    else if (l.startsWith('info ')) r.info.push(l.slice(5));
  }
  return r;
}

/**
 * Checks an engine answer against the request. Returns {ok, choice, slots, corrected} where slots[i] is the legal
 * option object for slot i or null. Empty slots the engine left out get "pass"; a wrong answer for a slot with a
 * single legal option is replaced by that option, and the slot is listed in `corrected`.
 */
function legalize(choice, request) {
  if (request.teamPreview) {
    const n = request.side.pokemon.length;
    const m = /^team (\d+)$/.exec(choice);
    const size = request.maxChosenTeamSize || Math.min(4, n);
    const digits = m ? m[1].split('').map(Number) : [];
    const ok = !!m && digits.length >= size && new Set(digits).size === digits.length && digits.every(d => d >= 1 && d <= n);
    return {ok, choice: ok ? `team ${digits.slice(0, size).join('')}` : choice, slots: []};
  }
  const legal = perSlot(request);
  let mine = choice.split(',').map(s => s.trim().replace(/\s+/g, ' ')).filter(Boolean);
  if (mine.length < legal.length) {
    const it = mine[Symbol.iterator]();
    mine = legal.map(l => (l.length === 1 && l[0].choice === 'pass') ? 'pass' : (it.next().value || ''));
  }
  // a slot with a single legal option (locked move, recharge, pass) has no choice: take it, and count the fix
  const corrected = [];
  const slots = legal.map((l, i) => {
    const hit = l.find(o => o.choice === mine[i]);
    if (hit || l.length !== 1 || mine.length !== legal.length) return hit || null;
    corrected.push(i);
    mine[i] = l[0].choice;
    return l[0];
  });
  const ok = mine.length === legal.length && slots.every(Boolean) && jointOk(request, slots);
  return {ok, choice: mine.join(', '), slots, corrected};
}

const toIDLocal = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** The opponent's name and their six at team preview, from the room's log (null before the preview). */
/** Puts the chances of what they have in the back (opp_memory.js `backs`) on their side of the state. */
function addBacks(m, state, ctx) {
  const {backs, baseId, factsFromLog, sixKey} = require('./opp_memory');
  const me = ctx.side === 'p1' ? 0 : 1;
  const foe = state.sides[1 - me];
  if (foe.pokemon.length !== 6) return;
  const ids = foe.pokemon.map(p => baseId(p.baseSpecies || p.species));
  if (!m.foeLeads) {
    const f = factsFromLog(ctx.log(), ctx.side === 'p1' ? 'p2' : 'p1');
    m.foeLeads = ((f && f.leads) || []).map(x => ids.indexOf(baseId(x)));
    m.ourSix = f && sixKey(m.sb.tracker.sides[ctx.side].preview.map(p => p.species));
  }
  if (m.foeLeads.length !== 2 || m.foeLeads.includes(-1)) return;
  const seen = foe.pokemon.map((p, i) => (p.revealed ? i : -1)).filter(i => i >= 0);
  const b = backs(m.memEntry, ids, m.foeLeads, seen, m.ourSix);
  if (b) foe.backs = b;
}

/** What our two chose on turn 1, as `opp_memory.js`'s `turnFromLog` writes an opponent's: from the choice itself, as the
 * log says nothing of one knocked out before it moved. `foe`: their leads (dexId), by position. */
function chosenActs(request, choice, foe) {
  const {dexId} = require('./opp_memory');
  const mons = request.side.pokemon;
  const who = p => dexId(p.details.split(',')[0]);
  return choice.split(',').map(x => x.trim().split(/\s+/)).map(([what, n, ...rest], i) => {
    if (!mons[i] || !request.active || !request.active[i]) return null;
    if (what === 'switch') return mons[n - 1] ? [who(mons[i]), `switch:${who(mons[n - 1])}`, '', 0] : null;
    if (what !== 'move') return null;
    const mv = request.active[i].moves[n - 1] || request.active[i].moves.find(v => v.id === n);
    const t = +(rest.find(r => /^[+-]?\d+$/.test(r)) || 0);
    return mv ? [who(mons[i]), mv.id, t < 0 ? 'own' : t > 0 ? foe[t - 1] || '' : '', rest.some(r => /^mega/.test(r)) ? 1 : 0] : null;
  }).filter(Boolean);
}

/** A memory entry's leads and brought counts by the opponent's preview indexes (`oppPreview` for the engine). */
function previewHistory(entry, pokemon) {
  const {baseId} = require('./opp_memory');
  const idx = new Map(pokemon.map((p, i) => [baseId(p.baseSpecies || p.species), i]));
  const leads = [];
  for (const [pair, c] of Object.entries(entry.leads || {})) {
    const [a, b] = pair.split('+').map(x => idx.get(x));
    if (a !== undefined && b !== undefined) leads.push([a, b, c]);
  }
  const counts = o => pokemon.map(p => (o || {})[baseId(p.baseSpecies || p.species)] || 0);
  const out = {n: entry.n, leads, brought: counts(entry.brought)};
  if (entry.with) {
    // what they brought with each lead pair: [[i, j, [count a Pokémon]], ...]
    out.with = Object.entries(entry.with).map(([pair, o]) => [...pair.split('+').map(x => idx.get(x)), counts(o)])
      .filter(([a, b]) => a !== undefined && b !== undefined);
  }
  return out;
}

const books = new Map();   // the preview books by file: {mtime, pages}

/**
 * The preview book's page (book=FILE, JSON lines from src/bin/previewbook.rs) for our team, sets and all, against their six:
 * [[the four as our preview indexes, leads first], score, games] a plan; null if it has none. FILE is read again when it changes.
 * A page says what it took them to bring (`brought`, the share of games of each of `them`). `entry`, the memory's of this
 * opponent: what they brought in their last 20 games against our six, beside the page's own shares as 6 games; more than
 * BOOK_FAR of a four away from the page, it isn't about how they play us, and there is none.
 */
const BOOK_FAR = 0.2;
function bookPage(file, ours, theirs, entry) {
  const {sixKey, baseId} = require('./opp_memory');
  let b = books.get(file);
  try {
    const mtime = fs.statSync(file).mtimeMs;
    if (!b || b.mtime !== mtime) {
      b = {mtime, pages: fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(l => l.us && l.them)};
      books.set(file, b);
    }
  } catch (e) {   // half written or gone: the last good copy, else a normal preview
    if (!b) { console.error(`preview book ${file}: ${e.message}`); return null; }
  }
  const {toID} = require('./lib/sd');
  const set = p => [p.species, p.item, ...p.moves.map(m => m.id || m).map(toID).sort()].map(toID).join(' ');
  const mine = ours.map(set);
  const foe = sixKey(theirs);
  // the last one written wins, so a page is refreshed by adding it again
  const page = b.pages.filter(l => sixKey(l.them) === foe && l.us.length === mine.length && l.us.every(p => mine.includes(set(p)))).pop();
  if (!page) return null;
  if (page.brought && entry) {
    const six = sixKey(ours.map(p => p.species));
    const met = (entry.recent || []).filter(g => g.us === six && (g.b || []).length === 4).slice(-20);
    const far = page.them.reduce((a, sp, i) =>
      a + Math.abs(met.filter(g => g.b.includes(baseId(sp))).length - met.length * page.brought[i]) / (met.length + 6), 0) / 8;
    if (far > BOOK_FAR) return null;
  }
  const at = page.us.map(p => mine.indexOf(set(p)));
  return page.tried.map(([four, score, games]) => [four.map(i => at[i]), score, games]);
}

/** Our six as the log shows them at team preview (their order is the choice's). */
function ourPreview(ctx) {
  const pre = `|poke|${ctx.side}|`;
  const out = [];
  for (const l of (ctx.log && ctx.log()) || []) if (l.startsWith(pre)) out.push(l.split('|')[3].split(',')[0]);
  return out;
}

/** Keeps what we chose for the memory: our four, and what our leads did on turn 1. */
function noteOurs(m, request, choice, ctx) {
  const {baseId, factsFromLog} = require('./opp_memory');
  if (request.teamPreview) {
    const picks = /^team (\d{4})/.exec(choice);
    const six = ourPreview(ctx);
    if (picks && six.length === 6) m.four = [...picks[1]].map(d => baseId(six[d - 1]));
  } else if (!request.forceSwitch && request.active && !(ctx.log() || []).some(l => l.startsWith('|turn|2'))) {
    const them = factsFromLog(ctx.log() || [], ctx.side === 'p1' ? 'p2' : 'p1');
    m.acts = chosenActs(request, choice, (them && them.dexLeads) || []);
  }
}

function oppIdentity(ctx) {
  const lines = (ctx.log && ctx.log()) || [];
  const foe = ctx.side === 'p1' ? 'p2' : 'p1';
  let name = '', self = '';
  const preview = [];
  for (const l of lines) {
    const p = l.split('|');
    if (p[1] === 'player' && p[3]) { if (p[2] === foe) name = p[3]; else if (p[2] === ctx.side) self = p[3]; }
    else if (p[1] === 'poke' && p[2] === foe) preview.push(p[3].split(',')[0]);
  }
  return name && preview.length ? {name, self, preview} : null;
}

/** The opponent's name in the human model, from the file `who=` names; "ladder" for a player it doesn't have. */
function whoIs(file, opp) {
  const {toID} = require('./lib/sd');
  let names = {};
  try { names = JSON.parse(require('fs').readFileSync(file, 'utf8')); } catch { /* no file: everyone is "ladder" */ }
  const id = opp ? toID(opp.name) : '';
  return id && Object.hasOwn(names, id) && typeof names[id] === 'string' ? names[id] : 'ladder';
}

/** What each of the opponent's active Pokémon did in turn `turn`, from this side's protocol log: per slot (a, b)
 * `move:<id>`, `switch:<species id>` (a switch before any move), or `-`. For the engine's `oppdid`. */
function oppDid(lines, oppSide, turn) {
  const {toID} = require('./lib/sd');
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

/** Engine-backed player. o: {cmd, args, env, movetime, previewTime, mode, threads, dets, infer, fallback, slack} */
function enginePlayer(o = {}) {
  o = {movetime: 1000, mode: 'ots', threads: 1, dets: null, infer: true, fallback: 'heuristic', slack: 5000, ...o};
  if (!o.cmd) o.cmd = defaultEnginePath();
  if (o.previewTime === undefined) o.previewTime = o.movetime * 3;
  const players = require('./players');
  const fb = o.fallback === 'random' ? players.randomPlayer() : players.heuristicPlayer();
  const stats = {decisions: 0, engine: 0, fallbacks: 0, rejected: 0, illegal: 0, corrected: 0, errors: 0, timeouts: 0,
    crashes: 0, restarts: 0, ms: 0, slowest: 0, lastError: '', lastInfo: ''};
  let eng = null;
  let mover = null;   // the engine that chooses the moves, with mv=
  const mem = o.memory ? new (require('./opp_memory').OppMemory)(o.memory) : null;

  async function engine() {
    if (eng && eng.alive) return eng;
    if (eng) stats.restarts++;
    eng = new EngineProcess({cmd: o.cmd, args: o.args || [], env: o.env || {}});
    eng.start();
    await eng.handshake(o.handshakeTimeout || 10000);
    return eng;
  }

  async function moverEngine() {
    if (mover && mover.alive) return mover;
    if (mover) stats.restarts++;
    mover = new EngineProcess({cmd: o.mover, env: o.moverEnv || {}});
    mover.start();
    await mover.handshake(o.handshakeTimeout || 10000);
    return mover;
  }

  /** The other engine's choice of a move, or null if this engine has to choose: `stats.moverFailed` counts those. */
  async function askMover(cmd, request, budget) {
    let why = '';
    try {
      const e = await moverEngine();
      const r = parseResponse(await e.send(cmd + 'isready\n', l => l === 'readyok', budget + o.slack));
      if (r.bestmove && legalize(r.bestmove, request).ok) { stats.moved = (stats.moved || 0) + 1; return r; }
      why = r.errors[0] || `illegal answer "${r.bestmove}"`;
    } catch (err) { why = err.message; }
    stats.moverFailed = (stats.moverFailed || 0) + 1;
    stats.lastError = 'mover: ' + why;
    if (process.env.ENGINE_DEBUG) console.error(`[${o.name || 'engine'}] ${stats.lastError}`);
    return null;
  }

  /** The mover's answer `r`, or among the moves it holds nearly as good (mt=) the one this engine's own search values most. */
  async function breakTie(r, cmd, request) {
    const top = Math.max(...(r.policy || []).map(x => x.p));
    const close = (r.policy || []).filter(x => x.p >= o.tie * top && legalize(x.choice, request).ok);
    if (close.length < 2) return r;
    stats.ties = (stats.ties || 0) + 1;
    try {
      const own = parseResponse(await (await engine()).send(cmd + 'isready\n', l => l === 'readyok', (o.tieTime || o.movetime) + o.slack));
      const worth = new Map((own.policy || []).filter(x => typeof x.v === 'number').map(x => [x.choice, x.v]));
      const known = close.filter(x => worth.has(x.choice));
      if (known.length < 2) { stats.tiesUnknown = (stats.tiesUnknown || 0) + 1; return r; }
      const best = known.reduce((a, x) => worth.get(x.choice) > worth.get(a.choice) ? x : a);
      if (best.choice === r.bestmove) return r;
      stats.tiesChanged = (stats.tiesChanged || 0) + 1;
      return {...r, bestmove: best.choice, info: [...r.info, `tie ${r.bestmove} -> ${best.choice}`]};
    } catch (err) { stats.lastError = 'tie: ' + err.message; stats.tiesUnknown = (stats.tiesUnknown || 0) + 1; return r; }
  }

  async function askEngine(request, ctx) {
    const m = ctx.memo;
    m.sb.update();
    if (m.inf) {
      const lines = ctx.log();
      for (; m.infFed < lines.length; m.infFed++) m.inf.feed(lines[m.infFed]);
    }
    const state = m.sb.build(request, m.inf ? m.inf.forState(m.sb.tracker) : null);
    if (!state) return {why: 'no state'};
    // v1.2: what this opponent did at earlier previews with this team, as preview indexes of their side
    if (request.teamPreview && m.memEntry && m.memEntry.n > 0) {
      const opp = state.sides && state.sides[ctx.side === 'p1' ? 1 : 0];
      const us = state.sides && state.sides[ctx.side === 'p1' ? 0 : 1];
      let entry = m.memEntry;
      if (o.memWeights && us && us.pokemon) {
        const {weighted, sixKey} = require('./opp_memory');
        entry = weighted(entry, sixKey(us.pokemon.map(p => p.baseSpecies || p.species)), o.memWeights);
      }
      if (opp && opp.pokemon) state.oppPreview = previewHistory(entry, opp.pokemon);
      if (o.own !== undefined && us && us.pokemon) {
        const {ownResults, baseId} = require('./opp_memory');
        const games = ownResults(m.memEntry, us.pokemon.map(p => baseId(p.baseSpecies || p.species)), o.by);
        if (games.length) state.ownResults = {hope: o.own, games};
      }
    }
    if (o.book && request.teamPreview) {
      const [us, foe] = ctx.side === 'p1' ? state.sides : [state.sides[1], state.sides[0]];
      const page = bookPage(o.book, us.pokemon, foe.pokemon.map(p => p.baseSpecies || p.species), m.memEntry);
      if (page) { state.previewBook = page; stats.booked = (stats.booked || 0) + 1; }
    }
    if (o.openings && m.memEntry && (request.teamPreview ? o.openings > 1 : state.turn === 1)) {
      const past = require('./opp_memory').openings(m.memEntry);
      if (past.length) state.oppOpenings = past;
    }
    if (o.own !== undefined && m.memEntry && !request.teamPreview && !request.forceSwitch && state.turn === 1) {
      const {ownOpenings, sixKey} = require('./opp_memory');
      const mine = ourPreview(ctx);
      const past = ownOpenings(m.memEntry, sixKey(mine), m.four || [], o.by);
      if (past) state.ownOpenings = past;
    }
    if (o.habits && m.memEntry && !request.teamPreview && (o.habits > 1 ? state.turn > 1 : state.turn === 2)) {
      const {habits, factsFromLog} = require('./opp_memory');
      m.leads ||= ['p1', 'p2'].map(s => (factsFromLog(ctx.log(), s) || {}).dexLeads);
      const [us, them] = ctx.side === 'p1' ? m.leads : [m.leads[1], m.leads[0]];
      const h = habits(m.memEntry, state.turn, them, us);
      if (h) state.oppHabits = h;
    }
    if (o.backs && m.memEntry && !request.teamPreview) addBacks(m, state, ctx);
    if (m.who) state.oppWho = m.who;
    const json = JSON.stringify(state);
    const pv = !!request.teamPreview;
    const budget = pv ? o.previewTime : o.movetime;
    // the adaptive prior (ad): tell the engine what the opponent did on the turn it last chose for, per game
    let adapt = '';
    let pre = '';
    const before = m.askedTurn;
    if (o.adapt && !pv) {
      m.gid ||= (ctx.room || 'g') + ':' + Math.random().toString(36).slice(2, 8);
      adapt = ` game ${m.gid}${m.beliefStart ? ` belief ${m.beliefStart.toFixed(3)}` : ''}`;
      const req = request;
      if (req.active && !req.forceSwitch) {
        const lines = ctx.log() || [];
        const turns = lines.filter(l => l.startsWith('|turn|'));
        const turn = turns.length ? +turns[turns.length - 1].slice(6) : 0;
        if (m.askedTurn && m.askedTurn < turn) {
          const did = oppDid(lines, ctx.side === 'p1' ? 'p2' : 'p1', m.askedTurn);
          if (did) pre = `oppdid game ${m.gid} ${did.join(' ')}\n`;
        }
        m.askedTurn = turn;
      }
    }
    const cmd = pv ? `teampreview ${json} movetime ${budget} threads ${o.threads}\n`
      : `${pre}position ${json}\ngo movetime ${budget} threads ${o.threads}${o.dets ? ` dets ${o.dets}` : ''}${adapt}\n`;
    m.lastCmd = cmd;
    const t0 = Date.now();
    // with mb, team preview too, unless the preview book has a page (only this engine reads it)
    const byMover = o.mover && (pv ? o.moverBrings && !state.previewBook : !o.moverOnlyBrings);
    // with rf=, on a turn's choice, each engine searches half the time and this one's referee decides between their moves
    const both = byMover && o.referee && !pv && !request.forceSwitch;
    const half = Math.round(budget / 2);
    const timed = (ms, st) => cmd.replace(json, () => st).replace(/ movetime \d+/, ` movetime ${ms}`);
    let r = byMover ? await askMover(both ? timed(half, json) : cmd, request, both ? half : budget) : null;
    if (both) {
      const other = r;
      const st = r ? JSON.stringify({...state, second: r.bestmove}) : json;
      try {
        r = parseResponse(await (await engine()).send(timed(r ? half : budget, st) + 'isready\n', l => l === 'readyok', budget + o.slack));
        if (!r.bestmove || !legalize(r.bestmove, request).ok) throw new Error(r.errors[0] || `illegal answer "${r.bestmove}"`);
        if (other) {
          stats.refereed = (stats.refereed || 0) + 1;
          if (r.info.some(x => x.startsWith('referee '))) stats.differed = (stats.differed || 0) + 1;
          if (r.bestmove !== other.bestmove) stats.overruled = (stats.overruled || 0) + 1;
        }
      } catch (err) {
        if (!other) throw err;
        stats.refereeFailed = (stats.refereeFailed || 0) + 1;
        stats.lastError = 'referee: ' + err.message;
        r = other;
      }
    }
    if (r && o.tie && !pv) {
      // what they did on the last turn is only news to a search that looked at that turn
      const news = pre && m.tieTurn === before ? pre : '';
      const n = stats.ties || 0;
      r = await breakTie(r, news + cmd.slice(pre.length).replace(/ movetime \d+/, ` movetime ${o.tieTime || budget}`), request);
      if ((stats.ties || 0) > n && request.active && !request.forceSwitch) m.tieTurn = m.askedTurn;
    }
    // started at team preview, so that turn 1 doesn't wait for it
    if (o.mover && pv && !r && !o.moverOnlyBrings) {
      try {
        const e2 = await moverEngine();
        // it plans its own preview too, though ours counts: from it comes its guess at who they have in the back
        if (o.moverPreview) await e2.send(`teampreview ${json} movetime ${o.moverPreview} threads 1\nisready\n`, l => l === 'readyok', o.moverPreview + o.slack);
      } catch (err) { stats.lastError = 'mover: ' + err.message; }
    }
    if (!r) r = parseResponse(await (await engine()).send(cmd + 'isready\n', l => l === 'readyok', budget + o.slack));
    stats.ms += Date.now() - t0;
    stats.slowest = Math.max(stats.slowest, Date.now() - t0);
    if (r.errors.length) { stats.errors++; stats.lastError = r.errors[0]; }
    if (r.info.length) stats.lastInfo = r.info[r.info.length - 1];
    m.lastPolicy = r.policy;
    m.lastInfo = r.info;
    const bl = r.info.map(x => /^belief ([\d.]+)/.exec(x)).filter(Boolean).pop();
    if (bl) m.belief = +bl[1];
    if (!r.bestmove || r.bestmove === 'default') return {why: 'no bestmove' + (r.errors[0] ? ': ' + r.errors[0] : '')};
    return {answer: r.bestmove};
  }

  async function choose(request, ctx) {
    const m = ctx.memo;
    if (!m.sb) {
      // OTS needs the opponent's sheet; without one (a server game where it was not shared) play CTS
      m.random = require('./random_sets').isRandom(ctx.format);
      m.mode = m.random || o.mode === 'ots' && !(ctx.oppSheet && ctx.oppSheet.length) ? 'cts' : o.mode;
      m.sb = new StateBuilder(ctx, m.mode);
      if (o.who) m.who = whoIs(o.who, oppIdentity(ctx));
      // per-opponent memory (mem=FILE): what this player showed with this team in earlier games. Open sheets need it too:
      // the sheet says nothing of what they bring, lead and choose, and a best-of-three meets the same team again
      const opp = mem && oppIdentity(ctx);
      const entry = opp && mem.lookup(opp.name, opp.preview);
      if (entry) m.memEntry = entry;
      // a reader of the engine stays one: the adaptive prior starts from where it ended last time
      if (entry && typeof entry.belief === 'number') m.beliefStart = 0.8 * entry.belief + 0.2 * 0.8;
      if (m.mode === 'cts' && o.infer && !m.random) {
        const {Inference} = require('./infer');
        const {teamBook} = require('./team_prior');
        m.inf = new Inference({side: ctx.side, team: ctx.team, memory: entry || null, book: teamBook(o.teamPrior), unmoved: o.unmoved});
        m.infFed = 0;
      }
    }
    stats.decisions++;
    let why = '';
    let answer = null;
    // A choice rejected for a trap nobody had seen (an unrevealed trapping ability) or a move Imprison seals is not
    // the engine's fault, and the new request says so: ask the engine again. Other rejections go to the fallback
    // (the engine would answer the same).
    const trapped = hiddenRejection(ctx.error);
    if (trapped) stats.trapped = (stats.trapped || 0) + 1;
    if (ctx.error && !trapped) {
      why = 'rejected by Showdown: ' + ctx.error;
      stats.rejected++;
    } else {
      try {
        const res = await askEngine(request, ctx);
        why = res.why || '';
        answer = res.answer || null;
      } catch (err) {
        why = err.message;
        if (err.code === 'TIMEOUT') stats.timeouts++;
        else stats.crashes++;
        // (ENGINE_DUMP=DIR keeps the command that got no answer, to run again by hand)
        if (process.env.ENGINE_DUMP) fs.writeFileSync(path.join(process.env.ENGINE_DUMP, `${process.pid}-${Date.now()}.txt`), m.lastCmd || '');
        stats.lastError = err.message;
      }
    }
    let choice = null;
    let partial = null;
    if (answer) {
      const lg = legalize(answer, request);
      if (lg.corrected && lg.corrected.length) {
        stats.corrected += lg.corrected.length;
        if (process.env.ENGINE_DEBUG) {
          console.error(`[${o.name || 'engine'}] single-option slot(s) ${lg.corrected} in "${answer}" -> ${lg.choice}`);
        }
      }
      if (lg.ok) choice = lg.choice;
      else { why = `illegal answer "${answer}"`; stats.illegal++; partial = lg; }
    }
    if (!choice) {
      stats.fallbacks++;
      const fbChoice = await fb.choose(request, ctx);
      choice = fbChoice;
      if (partial && !request.teamPreview && partial.slots.some(Boolean)) {
        // keep the engine's legal slots, fill the rest from the fallback, if the result is still consistent
        const fbl = legalize(fbChoice, request);
        if (fbl.ok) {
          const slots = partial.slots.map((s, i) => s || fbl.slots[i]);
          if (jointOk(request, slots)) choice = slots.map(s => s.choice).join(', ');
        }
      }
      if (process.env.ENGINE_DEBUG) {
        const legal = request.teamPreview ? '' : ' legal: ' + JSON.stringify(perSlot(request).map(l => l.map(x => x.choice)));
        console.error(`[${o.name || 'engine'}] fallback (${why}) -> ${choice}${legal}`);
      }
    } else {
      stats.engine++;
    }
    m.sb.chose(request, choice);
    if (mem) noteOurs(m, request, choice, ctx);
    // what the engine thought, per decision, for the game's record (the ladder client saves ctx.memo.thinking)
    const turnLine = (ctx.log() || []).filter(l => l.startsWith('|turn|')).pop();
    (m.thinking ||= []).push({turn: turnLine ? +turnLine.slice(6) : 0, preview: !!request.teamPreview, choice,
      engine: !why, why: why || undefined, info: m.lastInfo || [], policy: m.lastPolicy || null,
      memory: m.memEntry && request.teamPreview ? m.memEntry.n : undefined});
    m.lastInfo = null;
    m.lastPolicy = null;
    if (o.onDecision) o.onDecision({ctx, request, choice, fromEngine: !why, why, policy: m.lastPolicy, info: m.lastInfo});
    return choice;
  }

  // at the game's end, add what the opponent showed to the memory
  async function endGame(ctx, result) {
    for (const e of [eng, mover]) if (ctx && ctx.memo && ctx.memo.gid && e && e.alive) {
      try { await e.send(`endgame ${ctx.memo.gid}\nisready\n`, l => l === 'readyok', 5000); } catch {}
    }
    if (!mem || !ctx || !ctx.log) return;
    try {
      const {factsFromLog} = require('./opp_memory');
      const lines = ctx.log() || [];
      const opp = oppIdentity(ctx);
      if (!opp) return;
      const foe = ctx.side === 'p1' ? 'p2' : 'p1';
      const mine = factsFromLog(lines, ctx.side);
      // our four and our turn 1 as we chose them: the log only shows those that came in, and moves that happened
      if (mine && ctx.memo.four) mine.brought = ctx.memo.four;
      if (mine && ctx.memo.acts && ctx.memo.acts.length) mine.opening = ctx.memo.acts;
      const won = result && result.winner !== undefined && result.winner !== '' &&
        (result.winner === ctx.side || toIDLocal(result.winner) === toIDLocal(opp.self));
      const facts = factsFromLog(lines, foe), inf = ctx.memo.inf;
      if (facts && inf) {
        // and what the damage and turn orders said of their sets
        for (; ctx.memo.infFed < lines.length; ctx.memo.infFed++) inf.feed(lines[ctx.memo.infFed]);
        facts.evidence = inf.evidence();
      }
      mem.record(opp.name, facts, mine, won, typeof ctx.memo.belief === 'number' ? ctx.memo.belief : null, o.by, ctx.room || (result && result.room));
    } catch (e) { stats.lastError = 'memory: ' + e.message; }
  }

  return {
    name: o.name || 'engine',
    choose,
    endGame,
    stats,
    options: o,
    engineId: () => (eng ? eng.id : ''),
    close: async () => { for (const e of [eng, mover]) if (e) await e.quit(); eng = mover = null; },
  };
}

/**
 * "SPEC_A|SPEC_B|...": an A/B test, one arm drawn uniformly per game (ctx.memo.arm: 'A', 'B', ... in the order
 * given; the ladder client saves it with the game). Each arm is its own player with its own engine process.
 */
function abPlayer(specs) {
  const arms = specs.map(single);
  const names = specs.map((_, i) => String.fromCharCode(65 + i));
  const choose = (request, ctx) => {
    if (!ctx.memo.arm) ctx.memo.arm = names[Math.floor(Math.random() * arms.length)];
    return arms[names.indexOf(ctx.memo.arm)].choose(request, ctx);
  };
  return {name: specs.join('|'), choose, arms: names, stats: Object.fromEntries(names.map((n, i) => [n, arms[i].stats])),
    engineId: () => arms.map(a => a.engineId()).join('|'),
    endGame: (ctx, result) => {
      const a = arms[names.indexOf(ctx && ctx.memo && ctx.memo.arm)];
      return a && a.endGame ? a.endGame(ctx, result) : undefined;
    },
    close: () => Promise.all(arms.map(a => a.close()))};
}

/** Player from a CLI spec (see the header); "A|B|..." for an A/B test. */
function fromSpec(spec) {
  const specs = spec.split('|');
  return specs.length > 1 ? abPlayer(specs) : single(spec);
}

function single(spec) {
  const [kind, ...opts] = spec.split(':');
  const o = {name: spec};
  if (kind.endsWith('-cts')) o.mode = 'cts';
  const isStub = kind.startsWith('stub');
  if (isStub) {
    o.cmd = process.execPath;
    o.args = [path.join(__dirname, 'stub_engine.js')];
    o.env = {STUB_SEED: String(Math.floor(Math.random() * 2 ** 31))};
  } else if (!/^(engine|eng)(-cts)?$/.test(kind)) {
    throw new Error('unknown engine player ' + spec);
  }
  for (const p of opts) {
    if (/^\d+$/.test(p)) o.movetime = +p;
    else if (p === 'ots' || p === 'cts') o.mode = p;
    else if (/^t\d+$/.test(p)) o.threads = +p.slice(1);
    else if (/^d\d+$/.test(p)) o.dets = +p.slice(1);
    else if (p === 'noinfer') o.infer = false;
    else if (p.startsWith('mem=')) o.memory = p.slice(4);
    else if (/^mw=[\d.]+\/[\d.]+(\/[\d.]+)?(@[\d.]+)?$/.test(p)) {
      const [weights, other] = p.slice(3).split('@');
      const [decay, same, lost] = weights.split('/').map(Number);
      o.memWeights = {decay, same, ...(lost === undefined ? {} : {lost}), ...(other === undefined ? {} : {other: +other})};
    }
    else if (p === 'op' || p === 'op=2') o.openings = p === 'op' ? 1 : 2;
    else if (p === 'bk') o.backs = true;
    else if (p === 'um') o.unmoved = true;
    else if (/^by=\w+$/.test(p)) o.by = p.slice(3);
    else if (p.startsWith('book=')) o.book = path.isAbsolute(p.slice(5)) ? p.slice(5) : path.join(REPO, p.slice(5));
    else if (p.startsWith('who=')) o.who = p.slice(4);
    else if (/^own(=[\d.]+)?$/.test(p)) o.own = p === 'own' ? 0.3 : +p.slice(4);
    else if (p === 'tp' || p.startsWith('tp=')) o.teamPrior = p.slice(3) || path.join(__dirname, '..', 'data', 'teams_md.json');
    else if (p === 'hb' || p === 'hb=all') o.habits = p === 'hb' ? 1 : 2;
    else if (p === 'ad') { o.adapt = true; o.env = {...(o.env || {}), VGC_ADAPT: '1'}; }   // the adaptive prior, per game   // per-opponent memory file (harness/opp_memory.js)
    else if (p.startsWith('fb=')) o.fallback = p.slice(3);
    else if (p.startsWith('path=')) o.cmd = p.slice(5);
    else if (p.startsWith('mv=')) o.mover = path.isAbsolute(p.slice(3)) ? p.slice(3) : path.join(REPO, p.slice(3));
    else if (p === 'mb') o.moverBrings = true;
    else if (p === 'mo') o.moverBrings = o.moverOnlyBrings = true;
    else if (/^mt=[\d.]+(\/\d+)?$/.test(p)) {
      const [w, ms] = p.slice(3).split('/');
      o.tie = +w;
      if (ms) o.tieTime = +ms;
      o.env = {...(o.env || {}), VGC_POLICY_VALUES: '1'};
    }
    else if (/^rf=-?[\d.]+\/\d+$/.test(p)) {   // a referee between the mover's move and ours: MARGIN/GAMES
      o.referee = true;
      o.env = {...(o.env || {}), VGC_REFEREE: p.slice(3)};
    }
    else if (/^mp=\d+$/.test(p)) o.moverPreview = +p.slice(3);
    else if (p.startsWith('ms=')) o.moverEnv = {SAL_SET: p.slice(3).replace(/,/g, ':')};
    else if (p.startsWith('slack=')) o.slack = +p.slice(6);
    else if (/^pv=\d+$/.test(p)) o.previewTime = +p.slice(3);
    else if (p === 'crn') o.env = {...(o.env || {}), VGC_CRN: '1'};   // common random numbers in the search's samples
    else if (p === 'bring') o.env = {...(o.env || {}), VGC_BRING: '1'};   // the preview model's odds for unseen picks
    else if (p === 'pn') o.env = {...(o.env || {}), VGC_PREVIEW_NET: '1'};   // the preview search reads the network
    else if (/^t1=[\d.]+(\/[\d.]+)?$/.test(p)) o.env = {...(o.env || {}), VGC_PREVIEW_T1: p.slice(3)};   // preview's turn-1 look
    else if (/^rc=\d+(\/(human|greedy)(\/[\d.]+)?)?$/.test(p)) o.env = {...(o.env || {}), VGC_PREVIEW_RACE: p.slice(3)};   // preview by racing our plans
    else if (/^mr=\d+(\/[\d.]+){0,3}$/.test(p)) o.env = {...(o.env || {}), VGC_MOVE_RACE: p.slice(3)};   // our best moves raced
    else if (/^te=\d+$/.test(p)) o.env = {...(o.env || {}), VGC_TREE_END: p.slice(3)};   // the tree to the end in endgames
    else if (/^lk=[\d.]+\/.+$/.test(p)) {   // preview: the network's look
      const [, w, f] = p.match(/^lk=([\d.]+)\/(.+)$/);
      o.env = {...(o.env || {}), VGC_PREVIEW_LOOK: `${w}/${path.isAbsolute(f) ? f : path.join(REPO, f)}`};
    }
    else if (/^pm=[\d.,]+@.+$/.test(p)) {   // the network mixed into the people model
      const [, w, f] = p.match(/^pm=([\d.,]+)@(.+)$/);
      o.env = {...(o.env || {}), VGC_POLICY_MIX: `${w}@${path.isAbsolute(f) ? f : path.join(REPO, f)}`};
    }
    else if (/^(u|h|w|rh|rp|ag|fp|pick|pvpick|style)=/.test(p)) {
      // engine settings by environment: usage priors, human policy, value network, how moves are picked
      const [k, v] = [p.slice(0, p.indexOf('=')), p.slice(p.indexOf('=') + 1)];
      const ENV = {u: 'VGC_USAGE', h: 'VGC_HUMAN', w: 'VGC_EVAL_WEIGHTS', rh: 'VGC_RACE_HUMAN2', pick: 'VGC_PICK', pvpick: 'VGC_PICK_PREVIEW',
        style: 'VGC_STYLE', rp: 'VGC_REPLY', ag: 'VGC_AGAIN', fp: 'VGC_FIRST_PASS'};
      // relative files are the engine folder's (where data/ is), wherever the client runs from
      o.env = {...(o.env || {}), [ENV[k]]: /^(u|h|w|rh|rp)$/.test(k) && !path.isAbsolute(v) ? path.join(REPO, v) : v};
    }
    else if (p.startsWith('fault=') && isStub) {
      const [f, at] = p.slice(6).split('@');
      Object.assign(o.env, {STUB_FAULT: f, STUB_FAULT_AT: at || '3'});
    } else throw new Error(`unknown option "${p}" in ${spec}`);
  }
  if (isStub && o.movetime === undefined) o.movetime = 0;
  return enginePlayer(o);
}

module.exports = {oppDid, whoIs, bookPage, enginePlayer, fromSpec, EngineProcess, parseResponse, legalize, defaultEnginePath};
