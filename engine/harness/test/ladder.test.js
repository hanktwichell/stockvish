'use strict';
// harness/ladder.js against a small fake Showdown server (websocket, login, /search, battle rooms driven by an
// in-process BattleStream, open team sheets), so the client is tested without a real server.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {WebSocketServer} = require('ws');
const {SD_DIR, FORMAT, Teams} = require('../lib/sd');
const {BattleStream, getPlayerStreams} = require(path.join(SD_DIR, 'dist', 'sim'));
const {LadderClient, liveGuard, isLocal} = require('../ladder');
const {randomChoice, hiddenRejection} = require('../lib/choices');
const {loadTeams} = require('../lib/teams');
const {rng} = require('../lib/stats');
const P = require('../players');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'real'));

/**
 * opts: requestFirst (send each request before the log lines of its turn, as Showdown's servers usually do),
 * botOts: 'accept' | 'reject' | 'silent' (the bot's answer to open team sheets), botTeam.
 */
class FakeServer {
  constructor(opts = {}) {
    this.opts = {botOts: 'accept', requestFirst: false, ...opts};
    this.n = 0;
    this.rooms = new Map();
    this.received = [];
  }
  start() {
    return new Promise(resolve => {
      this.wss = new WebSocketServer({host: '127.0.0.1', port: 0, path: '/showdown/websocket'}, () => {
        this.url = `ws://127.0.0.1:${this.wss.address().port}/showdown/websocket`;
        resolve(this.url);
      });
      this.wss.on('connection', ws => {
        const c = {ws, name: '', team: ''};
        ws.send('|challstr|4|' + 'ab'.repeat(32));
        ws.on('message', d => this.onMessage(c, String(d)));
      });
    });
  }
  stop() {
    for (const r of this.rooms.values()) r.stream.writeEnd();
    for (const ws of this.wss.clients) ws.terminate();
    return new Promise(resolve => this.wss.close(resolve));
  }
  onMessage(c, msg) {
    this.received.push(msg);
    const [room, ...rest] = msg.split('|');
    const body = rest.join('|');
    let m;
    if ((m = /^\/trn ([^,]+),0,(.*)$/.exec(body))) {
      c.name = m[1];
      c.ws.send(`|updateuser| ${c.name}|1|1|{}`);
    } else if (body.startsWith('/utm ')) {
      c.team = body.slice(5);
    } else if (body.startsWith('/search ')) {
      this.format = body.slice(8);
      if (/bo3$/.test(this.format)) this.startMatch(c); else this.startBattle(c);
    } else if (this.match && room === this.match.id && body === '/confirmready') {
      this.nextGame(this.match);
    } else if (room && this.rooms.has(room)) {
      const r = this.rooms.get(room);
      if ((m = /^\/choose (.*)\|(\d+)$/.exec(body))) r.ps[r.clientSide].write(m[1]);
      else if (body === '/acceptopenteamsheets') this.ots(r, true);
      else if (body === '/rejectopenteamsheets') this.ots(r, false);
    }
  }
  ots(r, accept) {
    if (r.botOts === 'reject') {
      r.send(['|error|An opponent has already rejected open team sheets.']);
      return;
    }
    if (!accept) { r.send([`${r.clientName} rejected open team sheets.`]); return; }
    r.send([`${r.clientName} has agreed to open team sheets.`]);
    if (r.botOts === 'accept') {
      r.send(['Bot has agreed to open team sheets.']);
      r.ps.omniscient.write('>show-openteamsheets');
    }
  }
  /** A best of three as server/room-battle-bestof.ts runs it: a room for the match, a battle room a game. */
  startMatch(c) {
    const m = this.match = {id: `game-bestof3-${this.format}-${++this.n}`, c, side: this.n % 2 ? 'p1' : 'p2', games: 0, wins: {}};
    m.send = lines => { if (c.ws.readyState === 1) c.ws.send(`>${m.id}\n${lines.join('\n')}`); };
    m.over = name => {
      m.wins[name] = (m.wins[name] || 0) + 1;
      m.send([`|html|${name} won game ${m.games}!`]);
      if (m.wins[name] === 2) m.send([`|win|${name}`]);
      else m.send([`|c|~|/uhtml controls,<button class="button notifying" name="send" value="/msgroom ${m.id},/confirmready">I'm ready!</button>`]);
    };
    if (!this.opts.battleFirst) m.send(['|init|game', '|title|a match']);
    this.nextGame(m);
    if (this.opts.battleFirst) setTimeout(() => m.send(['|init|game', '|title|a match']), 60);
  }
  nextGame(m) { m.games++; this.startBattle(m.c, m); }
  startBattle(c, match = null) {
    const formatid = match || /random/.test(this.format) ? this.format : FORMAT;
    const id = `battle-${formatid}-${++this.n}`;
    const clientSide = match ? match.side : this.n % 2 ? 'p1' : 'p2';
    const botSide = clientSide === 'p1' ? 'p2' : 'p1';
    const stream = new BattleStream();
    const ps = getPlayerStreams(stream);
    const r = {id, stream, ps, clientSide, clientName: c.name, botOts: this.opts.botOts, first: true, held: [],
      timer: null, rqid: 0};
    r.send = lines => {
      const head = r.first ? ['|init|battle', `|title|${c.name} vs. Bot`, '|j|☆' + c.name,
        ...(match ? [`|uhtml|bestof|<h2><strong>Game ${match.games}</strong> of <a href="/${match.id}">a best-of-3</a></h2>`] : [])] : [];
      r.first = false;
      if (c.ws.readyState === 1) c.ws.send(`>${id}\n` + [...head, ...lines].join('\n'));
    };
    this.rooms.set(id, r);
    if (c.team === 'null') c.team = null;
    const botTeam = /random/.test(formatid) ? null : Teams.pack(this.opts.botTeam || teams[5].sets);
    const names = {[clientSide]: c.name, [botSide]: 'Bot'};
    const seed = [this.n, 2, 3, 4];
    ps.omniscient.write(`>start ${JSON.stringify({formatid, seed})}\n` +
      `>player p1 ${JSON.stringify({name: names.p1, team: clientSide === 'p1' ? c.team : botTeam})}\n` +
      `>player p2 ${JSON.stringify({name: names.p2, team: clientSide === 'p2' ? c.team : botTeam})}`);
    (async () => {
      for await (const chunk of ps[clientSide]) {
        // Showdown's RoomBattle numbers each request (rqid); /choose must echo it
        const lines = chunk.split('\n').map(l => {
          if (!l.startsWith('|request|')) return l;
          const req = JSON.parse(l.slice(9));
          req.rqid = ++r.rqid;
          return '|request|' + JSON.stringify(req);
        });
        const won = match && lines.map(l => /^\|win\|(.*)/.exec(l)).find(Boolean);
        if (won) setTimeout(() => match.over(won[1]), 30);
        const isRequest = lines[0].startsWith('|request|') || lines[0].startsWith('|error|');
        if (!this.opts.requestFirst) { r.send(lines); continue; }
        // hold the log until the request that follows it has gone out
        if (isRequest) {
          r.send(lines);
          clearTimeout(r.timer);
          r.timer = setTimeout(() => { if (r.held.length) { r.send(r.held); r.held = []; } }, 50);
        } else {
          r.held.push(...lines);
          clearTimeout(r.timer);
          r.timer = setTimeout(() => { if (r.held.length) { r.send(r.held); r.held = []; } }, 40);
        }
      }
    })();
    const bot = rng(this.n);
    (async () => {
      for await (const chunk of ps[botSide]) {
        for (const line of chunk.split('\n')) {
          if (!line.startsWith('|request|')) continue;
          const req = JSON.parse(line.slice(9));
          if (req.wait) continue;
          ps[botSide].write(randomChoice(req, bot));
        }
      }
    })();
  }
}

function client(url, extra = {}) {
  const logs = [];
  const c = new LadderClient({server: url, name: 'TestBot', team: teams[0].sets, mode: 'search', games: 2,
    otsWait: 400, settle: 150, log: s => logs.push(s), player: P.makePlayer('heuristic'), ...extra});
  c.logs = logs;
  return c;
}

test('live guard: only local servers without --live and SHOWDOWN_LIVE=1', async () => {
  assert.ok(isLocal('ws://127.0.0.1:8000/showdown/websocket'));
  assert.ok(isLocal('ws://localhost:8000/showdown/websocket'));
  assert.ok(!isLocal('wss://sim3.psim.us/showdown/websocket'));
  const main = 'wss://sim3.psim.us/showdown/websocket';
  assert.strictEqual(liveGuard('ws://127.0.0.1:8000/showdown/websocket', {}, {}), null);
  assert.ok(liveGuard(main, {}, {}));
  assert.ok(liveGuard(main, {live: true}, {}));
  assert.ok(liveGuard(main, {}, {SHOWDOWN_LIVE: '1'}));
  assert.strictEqual(liveGuard(main, {live: true}, {SHOWDOWN_LIVE: '1'}), null);
  // the client refuses before opening any connection
  class NoSocket { constructor() { throw new Error('must not connect'); } }
  const prev = process.env.SHOWDOWN_LIVE;
  delete process.env.SHOWDOWN_LIVE;
  try {
    const c = client(main, {WebSocket: NoSocket, live: true});
    await assert.rejects(c.run(), /refusing to connect/);
  } finally {
    if (prev !== undefined) process.env.SHOWDOWN_LIVE = prev;
  }
});

test('plays ladder games with open team sheets, log before request', async () => {
  const srv = new FakeServer({botOts: 'accept'});
  const url = await srv.start();
  try {
    const sheets = [];
    const heur = P.makePlayer('heuristic');
    const player = {name: 'spy', choose(req, ctx) {
      if (req.teamPreview) sheets.push(ctx.oppSheet.filter(s => s.nature).length);   // Champions' sheets show natures
      assert.strictEqual(ctx.battle, null);
      return heur.choose(req, ctx);
    }};
    const c = client(url, {player});
    const res = await c.run();
    assert.strictEqual(res.length, 2);
    assert.deepStrictEqual(res.map(r => r.side), ['p1', 'p2']);
    for (const r of res) {
      assert.ok(['win', 'loss', 'tie'].includes(r.result));
      assert.ok(r.ots);
      assert.deepStrictEqual(r.errors, []);
      assert.ok(r.turns > 0);
    }
    assert.deepStrictEqual(sheets, [6, 6]);
    assert.ok(srv.received.some(m => m.endsWith('|/acceptopenteamsheets')));
  } finally {
    await srv.stop();
  }
});

test('request before log (as on Showdown servers), closed sheets, engine-free heuristic', async () => {
  const srv = new FakeServer({requestFirst: true, botOts: 'reject'});
  const url = await srv.start();
  try {
    const seen = [];
    const heur = P.makePlayer('heuristic-cts');
    const player = {name: 'spy', choose(req, ctx) {
      // the decision is made with the log of the turn the request belongs to
      if (req.active && !ctx.error) seen.push(ctx.log().filter(l => l.startsWith('|turn|')).length);
      if (req.teamPreview) assert.deepStrictEqual(ctx.oppSheet, []);
      return heur.choose(req, ctx);
    }};
    const c = client(url, {player, games: 1, settle: 2000, timer: true});
    const t0 = Date.now();
    const res = await c.run();
    assert.strictEqual(res.length, 1);
    assert.strictEqual(res[0].ots, false);
    assert.deepStrictEqual(res[0].errors, []);
    assert.strictEqual(srv.received.filter(m => /\|\/timer on$/.test(m)).length, 1);
    // each move decision sees its own turn's |turn| line (the log arrived before deciding): 1, 2, 3, ...
    assert.ok(seen.length > 0);
    assert.deepStrictEqual(seen, seen.map((_, i) => i + 1));
    // no settle timeouts: the log came 40 ms after the request each time
    assert.ok(Date.now() - t0 < 2000 * Math.max(2, res[0].turns), 'decisions did not wait for the settle timer');
  } finally {
    await srv.stop();
  }
});

test('opponent silent on open team sheets: decides after the wait; invalid choices are retried', async () => {
  const srv = new FakeServer({botOts: 'silent'});
  const url = await srv.start();
  try {
    const heur = P.makePlayer('heuristic');
    let bad = 0;
    const errorsSeen = [];
    const player = {name: 'clumsy', choose(req, ctx) {
      if (ctx.error) errorsSeen.push(ctx.error);
      if (req.active && bad < 2 && !ctx.error) { bad++; return 'move 9, move 9'; }
      return heur.choose(req, ctx);
    }};
    const c = client(url, {player, games: 1});
    const res = await c.run();
    assert.strictEqual(res.length, 1);
    assert.strictEqual(res[0].ots, false);
    assert.strictEqual(res[0].errors.length, 2);
    assert.strictEqual(errorsSeen.length, 2);
    assert.ok(errorsSeen.every(e => /Invalid choice/.test(e)));
    assert.ok(res[0].choices.some(x => x.retry));
  } finally {
    await srv.stop();
  }
});

test('the stub engine plays through the client', async () => {
  const srv = new FakeServer({requestFirst: true});
  const url = await srv.start();
  const eng = P.makePlayer('stub:100');
  try {
    const c = client(url, {player: eng, games: 1});
    const res = await c.run();
    assert.strictEqual(res.length, 1);
    assert.deepStrictEqual(res[0].errors, []);
    assert.strictEqual(eng.stats.fallbacks, 0);
    assert.ok(eng.stats.engine > 0);
  } finally {
    await srv.stop();
    if (eng.close) await eng.close();
  }
});

test('a rejoined game keeps the team, arm and spec it was dealt, and leaves the open search alone', () => {
  const fs = require('fs');
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'dealt-'));
  const client = () => {
    const specs = [];
    const c = new LadderClient({name: 'Some Bot', mode: 'search', logDir: path.join(dir, 'logs'), team: teams[0].sets, log: () => {},
      playerFactory: spec => (specs.push(spec), {name: 'x', choose() {}})});
    c.closed = true;   // no server here: next() does nothing
    return Object.assign(c, {specs});
  };
  const search = (c, name, arm) => Object.assign(c, {searching: true, searchTeam: {name, sets: []}, searchArm: arm, searchSpec: 'spec-' + arm});
  const a = search(client(), 'Rain', 'greedy');
  const g = a.game('battle-1');
  assert.deepStrictEqual([g.team.name, g.arm, g.spec, g.rejoined, a.searching], ['Rain', 'greedy', 'spec-greedy', false, false]);
  // the connection drops; a new client searches with another team and is put back into battle-1
  const b = search(client(), 'Sun', 'minimax');
  const h = b.game('battle-1');
  assert.deepStrictEqual([h.team.name, h.arm, h.spec, h.rejoined, b.searching], ['Rain', 'greedy', 'spec-greedy', true, true]);
  assert.deepStrictEqual(b.specs, ['spec-greedy']);
  const n = b.game('battle-2');
  assert.deepStrictEqual([n.team.name, n.arm, n.rejoined, b.searching], ['Sun', 'minimax', false, false]);
  // a room nothing is known about, with no search open: no labels rather than wrong ones
  b.searchEnd -= 20000;
  const u = b.game('battle-3');
  assert.deepStrictEqual([u.team, u.arm, u.rejoined], [null, null, true]);
  fs.rmSync(dir, {recursive: true});
});

test('an answer the server already has is not sent again; a refused one is', async () => {
  const kicked = [];
  const c = Object.assign(Object.create(LadderClient.prototype), {log() {}, kick(g) { kicked.push(g.room); }});
  const game = room => ({room, errors: [], attempts: 0, timers: {}, pending: null, busy: false, ended: false, last: {req: {rqid: 5}}});
  const refuse = async msg => { const g = game(msg); c.onError(g, msg); await new Promise(r => setTimeout(r, 400)); return g; };
  for (const msg of ["[Invalid choice] There's nothing to choose", '[Invalid choice] Sorry, too late to make a different move; the next turn has already started']) {
    const g = await refuse(msg);
    assert.strictEqual(g.pending, null); assert.strictEqual(g.attempts, 0); assert.deepStrictEqual(g.errors, [msg]);
  }
  assert.deepStrictEqual(kicked, []);
  const bad = "[Invalid choice] Can't move: Kingambit's Protect is disabled";
  assert.strictEqual((await refuse(bad)).pending.rqid, 5); assert.deepStrictEqual(kicked, [bad]);
});

test('best of three: whole matches, sheets always open, one deal a match, other formats left alone', async () => {
  const fs = require('fs');
  const format = FORMAT + 'bo3';
  for (const battleFirst of [false, true]) {   // the match's room may open after its first battle's
    const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'bo3-'));
    const srv = new FakeServer({battleFirst, requestFirst: battleFirst});
    const url = await srv.start();
    try {
      const sheets = [];
      const heur = P.makePlayer('heuristic');
      const player = {name: 'spy', choose(req, ctx) {
        if (req.teamPreview) sheets.push(ctx.oppSheet.filter(s => s.nature).length);
        return heur.choose(req, ctx);
      }};
      const c = client(url, {player, format, games: 2, logDir: path.join(dir, 'logs'), settle: 5000});
      c.onFrame && c.onFrame(`>battle-${FORMAT}-999\n|init|battle`);
      assert.ok(!c.games.size && c.ours(`battle-${format}-1`) && c.ours(`game-bestof3-${format}-1`) && !c.ours(`battle-${FORMAT}-1`));
      const games = await c.run();
      assert.strictEqual(c.setResults.length, 2);
      assert.strictEqual(srv.received.filter(m => m.includes('|/search ')).length, 2);
      assert.strictEqual(srv.received.filter(m => m.endsWith('|/confirmready')).length, games.length - 2);
      assert.ok(games.length >= 4 && games.length <= 6 && games.every(g => g.ots && !g.errors.length), JSON.stringify(games));
      assert.deepStrictEqual(sheets, games.map(() => 6));
      for (const m of c.setResults) {
        const mine = games.filter(g => g.match === m.room), wins = mine.filter(g => g.result === 'win').length;
        assert.deepStrictEqual(mine.map(g => g.game), mine.map((_, i) => i + 1));
        assert.strictEqual(m.result, wins === 2 ? 'win' : 'loss');
        const saved = JSON.parse(fs.readFileSync(path.join(dir, 'logs', m.room + '.json'), 'utf8'));
        assert.deepStrictEqual([saved.wins, saved.losses, saved.games.length], [wins, mine.length - wins, mine.length]);
      }
    } finally {
      await srv.stop();
      fs.rmSync(dir, {recursive: true, force: true});
    }
  }
});

test('random format: no team, no preview, the engine\'s state from what the request and the log show', async () => {
  for (const requestFirst of [false, true]) {
    const srv = new FakeServer({requestFirst});
    const url = await srv.start();
    try {
      const states = [];
      const {StateBuilder} = require('../state');
      // random choices: a player that loses Pokemon, so that switches are asked for
      const r = rng(7);
      let switches = 0;
      const player = {name: 'spy', choose(req, ctx) {
        if (req.forceSwitch) switches++;
        ctx.memo.spy ||= new StateBuilder(ctx, 'cts');
        states.push(ctx.memo.spy.build(req));
        return randomChoice(req, r);
      }};
      const c = client(url, {player, team: [], games: 2, settle: 2000, timer: true, format: 'gen9championsrandomdoublesbattle'});
      const res = await c.run();
      assert.strictEqual(res.length, 2);
      assert.deepStrictEqual(res.flatMap(r => r.errors).filter(e => !hiddenRejection(e)), []);
      assert.ok(srv.received.some(m => m.endsWith('/utm null')));
      // the timer is asked for once a game, though there is no team preview
      assert.strictEqual(srv.received.filter(m => /\|\/timer on$/.test(m)).length, 2);
      assert.ok(states.length > 5);
      // a forced switch is answered on its log, not on the settle timer (without a preview the first turn tells the order)
      assert.ok(switches > 0);
      assert.deepStrictEqual(c.logs.filter(x => /answering without the log/.test(x)), []);
      for (const s of states) {
        assert.strictEqual(s.teamSize, 6);
        assert.strictEqual(s.sides[s.side].pokemon.length, 6);
        assert.strictEqual(s.sides[1 - s.side].pokemon.length + (s.sides[1 - s.side].unseen || [[]])[0].length, 6);
      }
    } finally {
      await srv.stop();
    }
  }
});

test('an answer the server dropped for typing too quickly is sent again, unless a newer request is waiting', async () => {
  const sent = [];
  const notice = `|raw|<strong class="message-throttle-notice">Your message was not sent because you've been typing too quickly.</strong>`;
  const c = Object.assign(Object.create(LadderClient.prototype), {log() {}, opts: {throttleRetry: 20}, finished: new Set(), games: new Map(), send(m) { sent.push(m); }});
  const game = (room, more) => { const g = {room, raw: [], lines: [], errors: [], timers: {}, pending: null, busy: false, ended: false, ...more}; c.games.set(room, g); return g; };
  const last = {req: {rqid: 7}, choice: 'move 1 +2, switch 3'};
  game('battle-1', {last}); game('battle-2', {last, pending: {rqid: 9}}); game('battle-3', {}); game('battle-4', {last, busy: true});
  for (const room of c.games.keys()) { c.onBattleFrame(room, [notice]); c.onBattleFrame(room, [notice]); }
  await new Promise(r => setTimeout(r, 80));
  assert.deepStrictEqual(sent, ['battle-1|/choose move 1 +2, switch 3|7']);
});

test('a random choice in singles names no target', () => {
  const {slotOptions} = require('../lib/choices');
  const mon = c => ({condition: c}), moves = [{id: 'sleeppowder', target: 'normal'}, {id: 'protect', target: 'self'}];
  const bench = [mon('100/100'), mon('100/100'), mon('0 fnt')];
  assert.deepStrictEqual(slotOptions({active: [{moves}], side: {pokemon: bench}}, 0).map(o => o.choice), ['move 1', 'move 2', 'switch 2']);
  assert.ok(slotOptions({active: [{moves}, {moves}], side: {pokemon: bench}}, 0).some(o => o.choice === 'move 1 2'));
});
