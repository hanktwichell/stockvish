#!/usr/bin/env node
'use strict';
// Showdown client for [Gen 9 Champions] VGC 2026 Reg M-D: logs in, then plays games with any harness player
// (players.js / engine_player.js specs) on the ladder (--search), by challenging a user (--challenge USER) or by
// accepting challenges (--accept [USER]).
//
// SAFETY: it only connects to a local server (localhost / 127.0.0.1) unless given --live AND the environment
// variable SHOWDOWN_LIVE=1. The owner has not yet approved play on the live server (play.pokemonshowdown.com):
// do not pass them until they do.
//
// Credentials come from the environment only: SHOWDOWN_USER (name) and SHOWDOWN_PASS (password; there is no flag
// for it, so it stays out of shell history and the process list). A local development server with
// `exports.noguestsecurity = true` in config/config.js takes any name without a password (--name works there).
//
//   node harness/ladder.js --player engine-cts:1000 --team teams/real/FILE.txt [--team-index N]
//        (--search | --challenge USER | --accept [USER]) [--games N] [--server URL] [--format ID]
//        [--ots accept|reject|ignore] [--ots-wait SEC] [--logs DIR] [--settle MS] [--timer] [--name NAME]
//        [--live] [-v]
//
// The player sees what a Showdown client sees: ctx.battle is null, ctx.log() is the room's battle protocol, ctx.request
// the request, ctx.team our sets, ctx.oppSheet the opponent's open team sheet if both players agreed to open team
// sheets (|showteam|), else []. The heuristic and the engine player handle a missing sheet (closed team sheets).
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const {Teams, FORMAT, toID} = require('./lib/sd');
const {randomChoice, jointChoices} = require('./lib/choices');
const {rng, hashSeed, wilson} = require('./lib/stats');

const MAIN_SERVER = 'wss://sim3.psim.us/showdown/websocket';
const DEFAULT_SERVER = 'ws://127.0.0.1:8000/showdown/websocket';
const LOGIN_URL = 'https://play.pokemonshowdown.com/action.php';
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
const CHALLENGE_GAP = 11000;

function isLocal(url) {
  try { return LOCAL_HOSTS.has(new URL(url).hostname); } catch { return false; }
}

/** Refuses a non-local server unless live play is enabled twice over (flag + env). Returns an error or null. */
function liveGuard(server, opts = {}, env = process.env) {
  if (isLocal(server)) return null;
  if (opts.live && env.SHOWDOWN_LIVE === '1') return null;
  return `refusing to connect to ${server}: not a local server. Live play needs the owner's approval, then ` +
    '--live and SHOWDOWN_LIVE=1.';
}

// Room lines that are not battle protocol (chat, UI, client control); kept out of the players' log.
const NON_BATTLE = new Set(['c', 'c:', 'chat', 'j', 'J', 'join', 'l', 'L', 'leave', 'n', 'N', 'name', 'raw', 'html',
  'uhtml', 'uhtmlchange', 'inactive', 'inactiveoff', 'init', 'deinit', 'title', 'request', 'error', 'bigerror', 'popup',
  'notify', 'tempnotify', 'tempnotifyoff', 'noinit', 'controlshtml', 'fieldhtml', 'debug', 'expire', 'unlink',
  'hidelines', 'badge', 'showteam', 'timer', 'askreg', 'zbroadcast', 'userstats', 'queryresponse', 'sentchoice']);

function sheetFromPacked(packed) {
  return (Teams.unpack(packed) || []).map(s => ({species: s.species, item: s.item || '', ability: s.ability || '',
    moves: [...s.moves], gender: s.gender || '', nature: s.nature || ''}));
}

class LadderClient {
  /**
   * opts: {server, format, name, pass, player, team (PokemonSet[]), mode: 'search'|'challenge'|'accept',
   *        opponent, games, ots: 'accept'|'reject'|'ignore', otsWait (ms), settle (ms), logDir, timer, live,
   *        loginUrl, log (fn), verbose, WebSocket (class, for tests)}
   */
  constructor(opts) {
    this.opts = {format: FORMAT, games: 1, concurrent: 1, ots: 'accept', otsWait: 15000, settle: 3000, loginUrl: LOGIN_URL,
      server: DEFAULT_SERVER, ...opts};
    this.log = this.opts.log || (s => console.log(s));
    this.player = this.opts.player;
    this.games = new Map();
    this.finished = new Set(); // rooms whose game is over (the server still sends a few lines after |win|)
    this.results = [];
    this.statsLog = [];
    this.searching = false;
    // what each open room was dealt (team, arm, player spec), kept beside the logs: after a dropped connection the games
    // we rejoin are still theirs, not the latest search's
    this.dealtFile = this.opts.logDir && this.opts.name ? path.join(this.opts.logDir, '..', `dealt-${toID(this.opts.name)}.json`) : null;
    this.dealt = {};
    if (this.dealtFile) try { this.dealt = JSON.parse(fs.readFileSync(this.dealtFile, 'utf8')); } catch {}
    this.loggedIn = false;
    this.closed = false;
  }

  /** Connects and plays opts.games games; resolves with the results. */
  run() {
    const err = liveGuard(this.opts.server, this.opts);
    if (err) return Promise.reject(new Error(err));
    if (!this.opts.name) return Promise.reject(new Error('no user name: set SHOWDOWN_USER'));
    return new Promise((resolve, reject) => {
      this.resolve = resolve;
      this.reject = reject;
      const WS = this.opts.WebSocket || WebSocket;
      this.ws = this.opts.agent ? new WS(this.opts.server, {agent: this.opts.agent}) : new WS(this.opts.server);
      this.ws.on('message', data => {
        try { this.onFrame(String(data)); } catch (e) { this.fail(e); }
      });
      this.ws.on('error', e => this.fail(e));
      this.ws.on('close', () => {
        if (!this.closed) this.fail(new Error('connection closed by the server'));
      });
    });
  }

  send(msg) {
    if (this.opts.verbose) this.log('>> ' + msg.slice(0, 300));
    this.ws.send(msg);
  }

  fail(e) {
    if (this.closed) return;
    this.closed = true;
    for (const g of this.games.values()) this.clearTimers(g);
    clearTimeout(this.challengeTimer);
    try { this.ws.close(); } catch {}
    this.reject(e);
  }

  async done() {
    if (this.closed || this.finishing) return;
    this.finishing = true;
    while (this.closing && this.closing.size) await new Promise(r => setTimeout(r, 250));   // games still being saved
    this.closed = true;
    clearTimeout(this.challengeTimer);
    if (this.player && this.player.close) await this.player.close();
    try { this.ws.close(); } catch {}
    this.resolve(this.results);
  }

  // --- protocol ---------------------------------------------------------------------------------------------

  onFrame(data) {
    let lines = data.split('\n');
    let room = '';
    if (lines[0].startsWith('>')) {
      room = lines[0].slice(1).trim();
      lines = lines.slice(1);
    }
    if (this.opts.verbose) this.log(`<< ${room ? '>' + room + ' ' : ''}${lines.join('\\n').slice(0, 300)}`);
    if (room.startsWith('battle-')) this.onBattleFrame(room, lines);
    else for (const line of lines) this.onGlobal(line);
  }

  onGlobal(line) {
    const parts = line.split('|');
    switch (parts[1]) {
    case 'challstr':
      this.login(parts.slice(2).join('|')).catch(e => this.fail(e));
      break;
    case 'updateuser': {
      const named = parts[3] === '1';
      if (named && toID(parts[2]) === toID(this.opts.name) && !this.loggedIn) {
        this.loggedIn = true;
        this.userName = parts[2].trim();
        this.log(`logged in as ${this.userName} on ${this.opts.server}`);
        this.next();
      }
      break;
    }
    case 'nametaken':
      if (!this.loggedIn) this.fail(new Error(`login failed: ${parts.slice(3).join('|') || parts[2]}`));
      else this.log(`nametaken: ${parts.slice(2).join('|')}`);
      break;
    case 'popup': {
      const msg = parts.slice(2).join('|').replace(/\|\|/g, '\n');
      const rep = msg.match(/https:\/\/replay\.pokemonshowdown\.com\/([a-z0-9-]+)/);
      if (rep) {
        const room = 'battle-' + rep[1].replace(/-[a-z0-9]{20,}pw$/, '');
        (this.replays ||= {})[room] = rep[0];
        this.log(`[${room}] replay: ${rep[0]}`);
        break;
      }
      this.log(`popup: ${msg.slice(0, 160)}`);
      if (/team was rejected|could not be validated|isn't a valid format|format .* not found/i.test(msg)) {
        this.fail(new Error(msg));
      } else if (/challenged less than \d+ seconds after/i.test(msg) && this.opts.mode === 'challenge') {
        this.lastChallenge = Date.now();
        this.next();
      }
      break;
    }
    case 'pm': {
      const from = toID(parts[2]);
      const msg = parts.slice(4).join('|');
      if (from && from !== toID(this.opts.name) && msg.startsWith('/challenge ')) {
        this.onChallenge(from, msg.slice('/challenge '.length).split('|')[0]);
      }
      break;
    }
    case 'updatechallenges': { // older servers
      let j = null;
      try { j = JSON.parse(parts.slice(2).join('|')); } catch {}
      for (const [user, format] of Object.entries((j && j.challengesFrom) || {})) this.onChallenge(toID(user), format);
      break;
    }
    }
  }

  async login(challstr) {
    const {name, pass} = this.opts;
    let assertion = '';
    if (!pass && isLocal(this.opts.server)) {
      assertion = ''; // a development server with noguestsecurity
    } else if (pass) {
      const res = await fetch(this.opts.loginUrl, {method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: new URLSearchParams({act: 'login', name, pass, challstr}).toString()});
      const text = await res.text();
      let j = null;
      try { j = JSON.parse(text.replace(/^\]/, '')); } catch {}
      if (!j || !j.assertion) throw new Error(`login failed (HTTP ${res.status})`);
      assertion = j.assertion;
    } else {
      const u = `${this.opts.loginUrl}?${new URLSearchParams({act: 'getassertion', userid: toID(name), challstr})}`;
      const res = await fetch(u);
      assertion = (await res.text()).trim();
    }
    if (assertion.startsWith(';')) throw new Error('login failed: ' + assertion.replace(/^;+/, ''));
    this.send(`|/trn ${name},0,${assertion}`);
  }

  /** Starts the next game: a ladder search or a challenge; in accept mode waits for a challenge. */
  next() {
    if (this.closed) return;
    if (this.results.length >= this.opts.games) { if (!this.games.size) this.done(); return; }
    if (this.stopFile && fs.existsSync(this.stopFile)) { if (!this.games.size) this.done(); return; }
    if (this.games.size >= this.opts.concurrent || this.searching) return;
    if (this.results.length + this.games.size >= this.opts.games) return;
    const {mode, format} = this.opts;
    if (mode === 'search') {
      // --team-rotate: each search deals the next team from a shuffled deck of the file's teams
      if (this.opts.teams && this.opts.teams.length) {
        if (!this.deck || !this.deck.length) {
          // --balance: one card per (team, A/B arm) pair, so every team plays every arm equally often
          const arms = this.opts.pilots ? this.opts.pilots.flatMap(p => Array(p.weight || 1).fill(p))
            : (this.opts.balanceArms || [null]).map(arm => arm && {name: arm});
          this.deck = this.opts.teams.flatMap(t => arms.map(p => ({...t, arm: p ? p.name : null, spec: p ? p.spec || null : null})));
          for (let i = this.deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]]; }
        }
        this.searchTeam = this.deck.pop();
        this.searchArm = this.searchTeam.arm || null;
        this.searchSpec = this.searchTeam.spec || null;
        this.opts.team = this.searchTeam.sets;
      }
      this.send(`|/utm ${Teams.pack(this.opts.team)}`);
      this.send(`|/search ${format}`);
      this.searching = true;
      this.log(`searching for a ${format} game (${this.results.length + this.games.size + 1}/${this.opts.games}, ${this.games.size} in progress)`);
    } else if (mode === 'challenge') {
      // the server cancels a challenge sent less than 10 s after the previous one
      const wait = (this.lastChallenge || 0) + CHALLENGE_GAP - Date.now();
      if (wait > 0) {
        clearTimeout(this.challengeTimer);
        this.challengeTimer = setTimeout(() => this.next(), wait);
        return;
      }
      this.lastChallenge = Date.now();
      this.send(`|/utm ${Teams.pack(this.opts.team)}`);
      this.send(`|/challenge ${this.opts.opponent}, ${format}`);
      this.log(`challenged ${this.opts.opponent} (${this.results.length + 1}/${this.opts.games})`);
    } else {
      this.log(`waiting for a challenge${this.opts.opponent ? ' from ' + this.opts.opponent : ''}`);
    }
  }

  onChallenge(from, format) {
    if (this.opts.mode !== 'accept' || !this.loggedIn || this.closed) return;
    if (this.opts.opponent && from !== toID(this.opts.opponent)) return;
    if (toID(format) !== toID(this.opts.format)) {
      this.log(`ignoring a ${format} challenge from ${from} (playing ${this.opts.format} only)`);
      return;
    }
    if (this.games.size) return;
    this.send(`|/utm ${Teams.pack(this.opts.team)}`);
    this.send(`|/accept ${from}`);
    this.log(`accepted a challenge from ${from}`);
  }

  // --- battles ----------------------------------------------------------------------------------------------

  game(room) {
    let g = this.games.get(room);
    if (g) return g;
    // a room dealt before, or one no search of ours is open for, is a game we rejoin: the open search stays open
    const was = this.dealt[room] || null;
    const rejoined = !!was || (this.opts.mode === 'search' && !this.searching);
    if (!rejoined) this.searching = false;
    setTimeout(() => this.next(), 1000);   // room for another game: search again
    g = {room, lines: [], raw: [], side: null, ctx: null, request: null, pending: null, busy: false, started: false,
      ended: false, error: null, attempts: 0, last: null, choices: [], errors: [], names: {}, ratings: {},
      ots: 'none', oppSheet: [], otsSince: 0, timers: {},
      // when a request is ready to answer (its log has arrived): see ready()
      order: null, sawPreview: false, turnLines: 0, turnDecided: 0, linesAtRequest: 0, linesAtDecision: 0};
    const dealt = was || (rejoined ? {} : {team: this.searchTeam, arm: this.searchArm, spec: this.searchSpec});
    g.rejoined = rejoined;
    g.team = dealt.team || null;   // the team this game was searched with (--team-rotate)
    g.arm = dealt.arm || null;     // the A/B arm or pilot dealt with it (--balance, --pilot)
    g.spec = dealt.spec || null;   // that pilot's player spec (--pilot NAME=SPEC)
    g.player = this.opts.playerFactory ? this.opts.playerFactory(g.spec) : this.player;
    this.games.set(room, g);
    if (!was) { this.dealt[room] = {team: g.team, arm: g.arm, spec: g.spec}; this.saveDealt(); }
    if (rejoined) this.log(`[${room}] rejoined${g.team ? ` with ${g.team.name}` : ''}${g.arm ? `, ${g.arm}` : ''}`);
    return g;
  }

  saveDealt() {
    if (!this.dealtFile) return;
    try {
      fs.mkdirSync(path.dirname(this.dealtFile), {recursive: true});
      fs.writeFileSync(this.dealtFile + '.tmp', JSON.stringify(this.dealt));
      fs.renameSync(this.dealtFile + '.tmp', this.dealtFile);
    } catch (e) { this.log(`dealt teams not saved: ${e.message}`); }
  }

  clearTimers(g) {
    for (const t of Object.values(g.timers)) clearTimeout(t);
    g.timers = {};
  }

  onBattleFrame(room, lines) {
    if (this.finished.has(room)) {   // after the end: keep the server's closing lines (rating changes) for the record
      const done = this.closing && this.closing.get(room);
      if (done) for (const l of lines) done.raw.push(l);
      return;
    }
    // a battle we play in: |init|battle, or a request for a room we are already in
    if (!this.games.has(room) && !lines.some(l => l === '|init|battle' || l.startsWith('|request|'))) return;
    const g = this.game(room);
    let end = null;
    for (const line of lines) {
      g.raw.push(line);
      if (line.startsWith('|request|')) {
        const j = line.slice('|request|'.length);
        if (j) this.onRequest(g, JSON.parse(j));
        continue;
      }
      if (line.startsWith('|error|')) { this.onError(g, line.slice('|error|'.length)); continue; }
      const parts = line.split('|');
      const cmd = parts[1];
      if (cmd === 'player' && parts[3]) {
        g.names[parts[2]] = parts[3];
        if (parts[5]) g.ratings[parts[2]] = +parts[5];
      } else if (cmd === 'showteam') {
        if (g.side && parts[2] !== g.side) { g.oppSheet = sheetFromPacked(parts.slice(3).join('|')); g.ots = 'shown'; }
        else if (!g.side) g.pendingShowteam = [...(g.pendingShowteam || []), [parts[2], parts.slice(3).join('|')]];
      } else if (cmd === 'uhtml' && parts[2] === 'otsrequest') {
        this.onOtsOffer(g);
      } else if (!line.startsWith('|') && / rejected open team sheets\.?$/.test(line)) {
        g.ots = 'rejected';
      } else if (cmd === 'win' || cmd === 'tie') {
        end = cmd === 'tie' ? '' : parts.slice(2).join('|');
      } else if (cmd === 'turn') {
        g.turn = +parts[2];
        g.turnLines++;
      } else if (cmd === 'teampreview') {
        g.sawPreview = true;
        // Showdown's servers send a request before the log lines it belongs to; a local BattleStream after them
        if (!g.order) g.order = g.pending && g.pending.teamPreview ? 'request-first' : 'log-first';
      }
      if (line.startsWith('|') && !NON_BATTLE.has(cmd)) g.lines.push(line);
    }
    if (end !== null) { this.finish(g, end); return; }
    this.kick(g);
  }

  onOtsOffer(g) {
    if (g.ots !== 'none') return;
    g.ots = 'offered';
    g.otsSince = Date.now();
    if (this.opts.ots === 'accept') {
      this.send(`${g.room}|/acceptopenteamsheets`);
      g.ots = 'accepted';
    } else if (this.opts.ots === 'reject') {
      this.send(`${g.room}|/rejectopenteamsheets`);
      g.ots = 'rejected';
    }
  }

  onRequest(g, req) {
    g.request = req;
    if (!g.side && req.side) this.setSide(g, req.side.id);
    if (req.wait) { g.pending = null; return; }
    g.pending = req;
    g.linesAtRequest = g.lines.length;
    clearTimeout(g.timers.retry);
    // a backstop in case the log a request waits for never comes
    clearTimeout(g.timers.settle);
    g.timers.settle = setTimeout(() => this.decide(g, true), this.opts.settle);
    this.kick(g);
  }

  /**
   * Whether the log a request belongs to has arrived: team preview after |teampreview|, a move request after a
   * new |turn| line, a forced switch after log lines newer than the last decision (log-first servers) or than the
   * request (request-first servers, Showdown's own). A retry after a rejected choice is always ready.
   */
  ready(g, req) {
    if (g.error) return true;
    if (req.teamPreview) return g.sawPreview;
    if (req.forceSwitch) {
      return g.order === 'log-first' ? g.lines.length > g.linesAtDecision : g.lines.length > g.linesAtRequest;
    }
    if (req.active) return g.turnLines > g.turnDecided;
    return true;
  }

  setSide(g, side) {
    g.side = side;
    const sideIndex = side === 'p2' ? 1 : 0;
    for (const [s, packed] of g.pendingShowteam || []) {
      if (s !== side) { g.oppSheet = sheetFromPacked(packed); g.ots = 'shown'; }
    }
    g.ctx = {
      battle: null, side, sideIndex, format: this.opts.format, team: (g.team && g.team.sets) || this.opts.team, oppSheet: [],
      log: () => g.lines, memo: g.arm ? {arm: g.arm} : {}, error: null, request: null, room: g.room,
      rng: rng(hashSeed(g.room + ':' + side)),
    };
  }

  onError(g, msg) {
    this.log(`[${g.room}] ${msg}`);
    if (/rejected open team sheets/i.test(msg)) { // our accept came after the opponent's rejection
      g.ots = 'rejected';
      this.kick(g);
      return;
    }
    if (!/^\[(Invalid|Unavailable) choice\]/.test(msg)) return;
    g.error = msg;
    g.attempts++;
    g.errors.push(msg);
    // [Unavailable choice] comes with an updated request; [Invalid choice] does not: answer the same one again
    clearTimeout(g.timers.retry);
    g.timers.retry = setTimeout(() => {
      if (!g.pending && !g.busy && g.last && !g.ended) {
        g.pending = g.last.req;
        this.kick(g);
      }
    }, 300);
  }

  kick(g) {
    if (!g.pending || g.busy || g.ended || g.timers.kick || !this.ready(g, g.pending)) return;
    g.timers.kick = setTimeout(() => { delete g.timers.kick; this.decide(g); }, 0);
  }

  /** Team preview with open team sheets asked for: wait (up to otsWait) for both sheets or a rejection. */
  waitingForOts(g, req) {
    if (!req.teamPreview || g.ots !== 'accepted') return false;
    const left = g.otsSince + this.opts.otsWait - Date.now();
    if (left <= 0) return false;
    clearTimeout(g.timers.ots);
    g.timers.ots = setTimeout(() => this.kick(g), left + 5);
    return true;
  }

  /** Answers the pending request; `force` (the settle backstop) skips the wait for its log. */
  async decide(g, force = false) {
    if (!g.pending || g.busy || g.ended || !g.ctx) return;
    const req = g.pending;
    if (!force && !this.ready(g, req)) return;
    if (this.waitingForOts(g, req)) return;
    if (force && !this.ready(g, req)) this.log(`[${g.room}] answering without the log of this request (--settle)`);
    clearTimeout(g.timers.settle);
    g.pending = null;
    g.busy = true;
    g.linesAtDecision = g.lines.length;
    if (req.active && !req.forceSwitch) g.turnDecided = g.turnLines;
    const ctx = g.ctx;
    const retry = !!g.error;
    if (!retry) g.attempts = 0;
    ctx.request = req;
    ctx.error = g.error;
    g.error = null;
    let choice;
    try {
      if (!g.started) {
        g.started = true;
        ctx.oppSheet = g.oppSheet;
        this.log(`[${g.room}] ${g.side} vs ${g.names[g.side === 'p1' ? 'p2' : 'p1'] || '?'}` +
          ` (open team sheets: ${g.ots === 'shown' ? 'yes' : 'no'})`);
        if (g.player.startGame) await g.player.startGame(ctx);
      }
      if (g.attempts >= 3) choice = 'default';
      else if (g.attempts >= 2) choice = randomChoice(req, ctx.rng);
      else {
        const t0 = Date.now();
        choice = await g.player.choose(req, ctx);
        // pace the answer: a random moment between --think MIN and MAX ms after the request, unless the choice is
        // obvious (--fast-obvious): the only legal one, a search at least 95% sure of one choice, or a decided game
        let obvious = false;
        if (this.opts.fastObvious && !req.teamPreview) {
          const th = ctx.memo && ctx.memo.thinking, last = th && th[th.length - 1];
          const info = last && (last.info || []).join(' '), v = info ? +((info.match(/value ([\d.]+)/) || [])[1]) : NaN;
          let legal = 2; try { legal = jointChoices(req).length; } catch {}
          obvious = legal === 1 || !!(last && Array.isArray(last.policy) && last.policy.length && Math.max(...last.policy.map(x => +x.p || 0)) >= 0.95) || v >= 0.98 || v <= 0.02;
          if (last) last.obvious = obvious;
        }
        // a pilot that doesn't search (--pilot NAME=pilot:STYLE) has nothing to think about: no wait
        if (g.spec && g.spec.startsWith('pilot:')) obvious = true;
        if (this.opts.thinkMax && !obvious) {
          const target = this.opts.thinkMin + Math.random() * (this.opts.thinkMax - this.opts.thinkMin);
          const wait = target - (Date.now() - t0);
          if (wait > 0) await new Promise(r => setTimeout(r, wait));
        }
      }
    } catch (e) {
      this.log(`[${g.room}] player error: ${e.message}`);
      choice = randomChoice(req, ctx.rng);
    }
    g.busy = false;
    if (g.ended || this.closed) return;
    if (g.pending && g.pending !== req) { this.kick(g); return; } // a newer request came in meanwhile
    g.last = {req, choice};
    g.choices.push({turn: g.turn || 0, rqid: req.rqid, choice, retry});
    this.send(`${g.room}|/choose ${choice}${req.rqid !== undefined ? '|' + req.rqid : ''}`);
    if (req.teamPreview && this.opts.timer) this.send(`${g.room}|/timer on`);
  }

  async finish(g, winnerName) {
    if (g.ended) return;
    g.ended = true;
    this.clearTimers(g);
    const winner = winnerName === '' ? '' : Object.keys(g.names).find(s => toID(g.names[s]) === toID(winnerName)) || '';
    const result = winnerName === '' ? 'tie' : toID(winnerName) === toID(this.userName || this.opts.name) ? 'win' : 'loss';
    const foe = g.side === 'p1' ? 'p2' : 'p1';
    const rec = {room: g.room, format: this.opts.format, side: g.side, opponent: g.names[foe] || '', result, winner,
      turns: g.turn || 0, ots: g.ots === 'shown', ratings: g.ratings, choices: g.choices, errors: g.errors,
      player: g.player.name || '', teamName: g.team ? g.team.name : (this.opts.teamName || null),
      ...(g.rejoined ? {rejoined: true} : {})};
    delete this.dealt[g.room];
    this.saveDealt();
    if (g.player.endGame && g.ctx) {
      try { await g.player.endGame(g.ctx, {winner, turns: rec.turns, room: g.room}); } catch {}
    }
    (this.closing ||= new Map()).set(g.room, g);
    if (this.opts.saveReplay) try { this.send(`${g.room}|/savereplay`); } catch {}
    setTimeout(() => {   // wait for the rating lines, then save the game and leave the room
      this.closing.delete(g.room);
      if (this.opts.logDir) {
        fs.mkdirSync(this.opts.logDir, {recursive: true});
        fs.writeFileSync(path.join(this.opts.logDir, `${g.room}.json`),
          JSON.stringify({...rec, replay: (this.replays || {})[g.room] || null, log: g.lines, raw: g.raw, thinking: (g.ctx && g.ctx.memo.thinking) || null, arm: (g.ctx && g.ctx.memo.arm) || null}));
      }
      if (!this.closed) try { this.send(`|/leave ${g.room}`); } catch {}
    }, 8000);
    this.results.push({...rec, arm: (g.ctx && g.ctx.memo.arm) || null});
    this.log(`[${g.room}] ${result} vs ${rec.opponent} in ${rec.turns} turns` +
      (g.errors.length ? ` (${g.errors.length} rejected choices)` : ''));
    this.games.delete(g.room);
    this.finished.add(g.room);
    if (g.player !== this.player) {
      if (g.player.stats) {
        this.statsLog.push(g.player.stats);
        // an A/B player keeps one stats object per arm: report this game's arm
        const arm = g.ctx && g.ctx.memo.arm;
        const st = g.player.arms && arm ? g.player.stats[arm] : g.player.stats;
        this.log(`[${g.room}]${arm ? ` arm ${arm}:` : ''} engine decided ${st.engine}/${st.decisions}, fallbacks ${st.fallbacks}, timeouts ${st.timeouts}, crashes ${st.crashes}`);
      }
      if (g.player.close) Promise.resolve(g.player.close()).catch(() => {});
    }
    setTimeout(() => this.next(), 500);
  }
}

function summary(results, name) {
  const w = results.filter(r => r.result === 'win').length;
  const l = results.filter(r => r.result === 'loss').length;
  const t = results.length - w - l;
  const ci = wilson(w + 0.5 * t, results.length);
  const pct = x => (100 * x).toFixed(1) + '%';
  return `${name}: ${results.length} games, W-L-T ${w}-${l}-${t}, score ${pct(ci.p)} 95% CI [${pct(ci.lo)}, ${pct(ci.hi)}]`;
}

function parseArgs(argv) {
  const a = {games: 1, ots: 'accept', otsWait: 15, settle: 3000, server: DEFAULT_SERVER, format: FORMAT, teamIndex: 0};
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => argv[++i];
    if (k === '--player') a.player = v();
    else if (k === '--team') a.team = v();
    else if (k === '--team-index') a.teamIndex = +v();
    else if (k === '--team-rotate') a.teamRotate = true;
    else if (k === '--fast-obvious') a.fastObvious = true;
    else if (k === '--balance') a.balance = true;
    else if (k === '--pilot') { const [n, ...rest] = v().split('='); const [spec, w] = rest.join('=').split('@'); (a.pilots ||= []).push({name: n, spec, weight: +w || 1}); }
    else if (k === '--search') a.mode = 'search';
    else if (k === '--challenge') { a.mode = 'challenge'; a.opponent = v(); }
    else if (k === '--accept') {
      a.mode = 'accept';
      if (argv[i + 1] && !argv[i + 1].startsWith('--')) a.opponent = v();
    } else if (k === '--games') a.games = +v();
    else if (k === '--concurrent') a.concurrent = +v();
    else if (k === '--save-replay') a.saveReplay = true;
    else if (k === '--think') { const [lo, hi] = v().split('-').map(Number); a.thinkMin = lo; a.thinkMax = hi; }
    else if (k === '--stop-file') a.stopFile = v();
    else if (k === '--server') a.server = v();
    else if (k === '--main') a.server = MAIN_SERVER;
    else if (k === '--format') a.format = v();
    else if (k === '--ots') a.ots = v();
    else if (k === '--ots-wait') a.otsWait = +v();
    else if (k === '--settle') a.settle = +v();
    else if (k === '--logs') a.logDir = v();
    else if (k === '--timer') a.timer = true;
    else if (k === '--name') a.name = v();
    else if (k === '--live') a.live = true;
    else if (k === '-v' || k === '--verbose') a.verbose = true;
    else if (k === '-h' || k === '--help') a.help = true;
    else throw new Error('unknown argument ' + k);
  }
  return a;
}

const USAGE = `usage: node harness/ladder.js --player SPEC --team FILE [--team-index N]
         (--search | --challenge USER | --accept [USER]) [--games N] [--server URL | --main] [--format ID]
         [--ots accept|reject|ignore] [--ots-wait SEC] [--logs DIR] [--settle MS] [--timer] [--name NAME] [--live] [-v]
  credentials: SHOWDOWN_USER, SHOWDOWN_PASS (environment only)
  default server: ${DEFAULT_SERVER} (a local Showdown server); --main = ${MAIN_SERVER}
  a non-local server needs --live and SHOWDOWN_LIVE=1, only once the owner has approved live play`;

async function main() {
  let a;
  try { a = parseArgs(process.argv.slice(2)); } catch (e) { console.error(e.message + '\n' + USAGE); process.exit(2); }
  if (a.help || (!a.player && !a.pilots) || !a.team || !a.mode) { console.error(USAGE); process.exit(a.help ? 0 : 2); }
  const guard = liveGuard(a.server, a);
  if (guard) { console.error(guard); process.exit(3); }
  const name = process.env.SHOWDOWN_USER || a.name;
  const pass = process.env.SHOWDOWN_PASS || '';
  if (!name) { console.error('set SHOWDOWN_USER (or --name on a local server)'); process.exit(2); }
  if (a.name && !isLocal(a.server) && !process.env.SHOWDOWN_USER) {
    console.error('use SHOWDOWN_USER / SHOWDOWN_PASS for a non-local server'); process.exit(2);
  }
  const {loadTeams, validate} = require('./lib/teams');
  const teams = loadTeams(path.resolve(a.team));
  const t = teams[a.teamIndex];
  if (!t) { console.error(`no team ${a.teamIndex} in ${a.team} (${teams.length} teams)`); process.exit(2); }
  const problems = validate(t.sets);
  if (problems.length) { console.error(`team ${t.name} is not legal:\n  ${problems.join('\n  ')}`); process.exit(2); }
  let rotate = null;
  if (a.teamRotate) {
    rotate = teams.filter(x => { const p = validate(x.sets); if (p.length) console.error(`skipping ${x.name}: ${p.join('; ')}`); return !p.length; });
    console.log(`rotating ${rotate.length} teams: ${rotate.map(x => x.name).join(', ')}`);
  }
  const {makePlayer: makeHarnessPlayer} = require('./players');
  // "pilot:STYLE": one of the Teams agent's play styles, ported to Showdown (teambuilder/showdown/pilots.cjs; $PILOTS_MODULE)
  const makePlayer = spec => {
    if (!String(spec).startsWith('pilot:')) return makeHarnessPlayer(spec);
    const mod = require(process.env.PILOTS_MODULE || path.join(__dirname, '..', '..', 'teambuilder', 'showdown', 'pilots.cjs'));
    return mod.makePilot(String(spec).slice(6));
  };
  if (a.pilots && !a.player) a.player = a.pilots[0].spec;
  if (a.pilots) for (const p of a.pilots) { const x = makePlayer(p.spec); if (x.close) Promise.resolve(x.close()).catch(() => {}); }   // fail fast on a bad spec
  const player = makePlayer(a.player);
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  const agent = proxy && !isLocal(a.server) ? new (require('https-proxy-agent').HttpsProxyAgent)(proxy) : null;
  const playerFactory = (a.concurrent || 1) > 1 || a.pilots ? spec => makePlayer(spec || a.player) : null;
  const client = new LadderClient({...a, otsWait: a.otsWait * 1000, name, pass, player, playerFactory, agent, team: t.sets, teamName: t.name, teams: rotate,
    balanceArms: a.balance && rotate ? String(a.player).split('|').map((_, i) => String.fromCharCode(65 + i)) : null});
  client.stopFile = a.stopFile || null;
  const stop = () => { console.error('interrupted'); process.exit(130); };
  process.on('SIGINT', stop);
  try {
    const results = await client.run();
    if (a.pilots) for (const arm of [...new Set(results.map(r => r.arm))]) console.log(summary(results.filter(r => r.arm === arm), 'pilot:' + arm));
    else console.log(summary(results, `${player.name || a.player} (${t.name})`));
    if (player.stats) console.log('engine stats: ' + JSON.stringify(player.stats));
    process.exit(0);
  } catch (e) {
    console.error('ladder: ' + e.message);
    if (client.results.length) console.log(summary(client.results, player.name || a.player));
    process.exit(1);
  }
}

if (require.main === module) main();

module.exports = {LadderClient, liveGuard, isLocal, summary, parseArgs, sheetFromPacked, MAIN_SERVER, DEFAULT_SERVER,
  NON_BATTLE};
