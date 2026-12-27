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
// Best of three (--format gen9championsvgc2026regmdbo3): --games counts matches. Showdown opens a room for the match (game-bestof3-...)
// and a battle room per game; a match keeps its team, style and player, and one is "in progress" until its room says who won.
// One account can play two formats at once, each in its own process with its own --logs folder: a process touches only its format's rooms.
//
// The player sees what a Showdown client sees: ctx.battle is null, ctx.log() is the room's battle protocol, ctx.request
// the request, ctx.team our sets, ctx.oppSheet the opponent's open team sheet if both players agreed to open team
// sheets (|showteam|), else []. The heuristic and the engine player handle a missing sheet (closed team sheets).
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const {Teams, FORMAT, toID} = require('./lib/sd');
const {isRandom} = require('./random_sets');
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

/** Names in a match's room are escaped as HTML. */
const unesc = s => String(s).replace(/&(lt|gt|quot|apos|#39|#x2f|amp);/g, (m, k) => ({lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", '#x2f': '/', amp: '&'})[k]);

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
    this.bestOf = /bo\d+$/.test(toID(this.opts.format));
    this.sets = new Map();     // best of three: match room -> {room, team, arm, spec, games, byGame: {1: 'win', ...}}
    this.finished = new Set(); // rooms whose game is over (the server still sends a few lines after |win|)
    this.results = [];
    this.setResults = [];
    this.statsLog = [];
    this.searching = false;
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

  /** Our search is over: another of our accounts may search now. */
  endTurn() { clearInterval(this.turnWatch); if (this.turns) this.turns.drop(); }

  /** Our search has ended (a game, or the server dropped it): the turn is kept for 2 s more, so that a second search the server may
   *  have opened meanwhile shows up and is cancelled before another of our accounts searches. Then next(). */
  release(tries = 0) {
    if (this.searching) this.searchEnd = Date.now();
    this.searching = false; clearInterval(this.turnWatch); clearInterval(this.searchWatch); clearTimeout(this.holdTimer);
    if (!this.turns) { this.holdTimer = setTimeout(() => this.next(), 1000); return; }
    this.holding = true;
    this.holdTimer = setTimeout(() => {
      if (this.closed) return;
      if (this.open && tries < 5) { this.log('cancelling a search left open on the server'); this.send(`|/cancelsearch ${this.opts.format}`); this.release(tries + 1); return; }
      this.open = false;
      this.holding = false; this.endTurn(); this.next();
    }, 2000);
  }

  fail(e) {
    if (this.closed) return;
    this.closed = true;
    // the account's other process keeps it online, and its search open: hold our turn until we are back and have cancelled it
    if (this.turns && this.opts.utmLock && (this.searching || this.open)) { clearInterval(this.turnWatch); this.turns.hold(120000); } else this.endTurn();
    for (const g of this.games.values()) this.clearTimers(g);
    clearTimeout(this.challengeTimer);
    try { this.ws.close(); } catch {}
    this.reject(e);
  }

  async done() {
    if (this.closed || this.finishing) return;
    this.finishing = true;
    this.endTurn();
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
    if (room.startsWith('battle-')) { if (this.ours(room)) this.onBattleFrame(room, lines); }
    else if (room.startsWith('game-bestof')) { if (this.bestOf && this.ours(room)) this.onSetFrame(room, lines); }
    else for (const line of lines) this.onGlobal(line);
  }

  /** Whether a room is a game (or match) of the format we play: the same account may be playing another one from another process. */
  ours(room) { return room.replace(/^(battle|game-bestof\d+)-/, '').split('-')[0] === toID(this.opts.format); }

  /** Games, or matches, in progress. */
  busyCount() { return this.bestOf ? this.sets.size : this.games.size; }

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
        if (this.opts.mode === 'search' && this.opts.utmLock) {   // a search our last connection left open
          this.send(`|/cancelsearch ${this.opts.format}`);
          this.holding = true; clearTimeout(this.holdTimer);
          this.holdTimer = setTimeout(() => { this.holding = false; if (!this.closed) { this.endTurn(); this.next(); } }, 1500);
        } else this.next();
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
      if (/already searching/i.test(msg)) break;   // the watchdog's repeat search
      this.log(`popup: ${msg.slice(0, 160)}`);
      // the search was refused: give the turn back and wait a little
      const limit = /limited to \d+ (games|battles)/.exec(msg);
      if (limit && this.searching && !this.open) { this.notBefore = Date.now() + (limit[1] === 'games' ? 10000 : 30000); this.redeal(); this.release(); }
      if (/team was rejected|could not be validated|isn't a valid format|format .* not found/i.test(msg)) {
        this.fail(new Error(msg));
      } else if (/challenged less than \d+ seconds after/i.test(msg) && this.opts.mode === 'challenge') {
        this.lastChallenge = Date.now();
        this.next();
      }
      break;
    }
    case 'updatesearch': {
      // the server dropped our search (no game started): search again, so we are always queued
      let j = null;
      try { j = JSON.parse(parts.slice(2).join('|')); } catch {}
      if (j) this.open = (j.searching || []).includes(this.opts.format);   // what the server says, whatever we think
      if (j) this.rooms = Object.keys(j.games || {}).length;   // of every format; a best of three counts twice (its own room and the game's)
      if (!j || !this.searching || Date.now() - (this.searchAt || 0) < 3000) break;
      const starting = Object.keys(j.games || {}).some(r => this.ours(r) && !this.games.has(r) && !this.sets.has(r) && !this.finished.has(r));
      if (!(j.searching || []).includes(this.opts.format) && !starting) {
        this.release();
        this.redeal();
        this.log(this.yielding ? 'letting our other account search' : 'search dropped by the server: searching again');
        this.yielding = false;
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

  /** The team we searched with wasn't played: deal it again, unless its game is about to appear. */
  redeal() { if (this.opts.combos && this.searchTeam) { this.searchTeam.left++; (this.deck ||= []).push(this.searchTeam); this.dropped = this.searchTeam; this.searchTeam = null; } }

  /** The account's team is shared by its processes: hold a lock for 1.5 s around setting it and searching. */
  lockTeam() {
    const f = this.opts.utmLock;
    try { if (Date.now() - fs.statSync(f).mtimeMs > 1500) fs.unlinkSync(f); } catch {}
    try { fs.writeFileSync(f, String(process.pid), {flag: 'wx'}); return true; } catch { try { return fs.readFileSync(f, 'utf8') === String(process.pid); } catch { return false; } }
  }

  /** Our team for /utm; the random formats deal one, and take none (as Showdown's own client sends it). */
  packedTeam() { return isRandom(this.opts.format) ? 'null' : Teams.pack(this.opts.team); }

  /** Starts the next game: a ladder search or a challenge; in accept mode waits for a challenge. */
  next() {
    if (this.closed) return;
    const played = this.bestOf ? this.setResults.length : this.results.length, busy = this.busyCount();
    if (played >= this.opts.games) { if (!busy) this.done(); return; }
    if (this.stopFile && fs.existsSync(this.stopFile)) { if (!busy) this.done(); return; }
    if (busy >= this.opts.concurrent || this.searching || this.holding) return;
    if (played + busy >= this.opts.games) return;
    const {mode, format} = this.opts;
    if (mode === 'search') {
      // Showdown refuses a search from a player in more than 5 games (whatever the format)
      const wait = Math.max((this.notBefore || 0) - Date.now(), this.turns && this.rooms > 5 ? 2000 : 0);
      if (wait > 0) { clearTimeout(this.turnTimer); this.turnTimer = setTimeout(() => this.next(), wait); return; }
      // --turn-file: our accounts search at the same time only while Showdown can't pair them with each other (turns.js)
      if (this.turns && !this.turns.take()) { clearTimeout(this.turnTimer); this.turnTimer = setTimeout(() => this.next(), 1000); return; }
      // --utm-lock: the account's other process may be about to search too, and the team is kept per account: one of them at a time
      if (this.opts.utmLock && !this.lockTeam()) { clearTimeout(this.turnTimer); this.turnTimer = setTimeout(() => this.next(), 500); return; }
      this.dropped = null;
      // --team-rotate: each search deals the next team from a shuffled deck of the file's teams
      if (this.opts.combos) {
        // --combos: rounds of every team × style pair that still has games left, each round in a new random order
        if (!this.deck || !this.deck.length) {
          this.deck = this.opts.combos.filter(c => c.left > 0);
          for (let i = this.deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.deck[i], this.deck[j]] = [this.deck[j], this.deck[i]]; }
          if (!this.deck.length) { if (!busy) this.done(); return; }
        }
        this.searchTeam = this.deck.pop(); this.searchTeam.left--;
        this.searchArm = this.searchTeam.arm; this.searchSpec = this.searchTeam.spec;
        this.opts.team = this.searchTeam.sets;
      } else if (this.opts.teams && this.opts.teams.length) {
        if (!this.deck || !this.deck.length) {
          // --balance: one card per (team, A/B arm) pair, so every team plays every arm equally often
          const arms = this.opts.pilots ? this.opts.pilots.flatMap(p => Array(p.weight || 1).fill(p))
            : (this.opts.balanceArms || [null]).map(arm => arm && {name: arm});
          const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
          const cards = t => arms.map(p => ({...t, arm: p ? p.name : null, spec: p ? p.spec || null : null}));
          // --team-block K: one team at a time, K rounds of its arms (shuffled), so the games in progress share a team; teams in random order
          if (this.opts.teamBlock) this.deck = shuffle([...this.opts.teams]).flatMap(t => shuffle(Array.from({length: this.opts.teamBlock}, () => cards(t)).flat())).reverse();
          else this.deck = shuffle(this.opts.teams.flatMap(cards));
        }
        this.searchTeam = this.deck.pop();
        this.searchArm = this.searchTeam.arm || null;
        this.searchSpec = this.searchTeam.spec || null;
        this.opts.team = this.searchTeam.sets;
      }
      this.send(`|/utm ${this.packedTeam()}`);
      this.send(`|/search ${format}`);
      this.searching = true;
      this.searchAt = Date.now();
      this.yielding = false;
      if (this.turns) {
        clearInterval(this.turnWatch);
        this.turnWatch = setInterval(() => {
          if (!this.searching || this.closed) { clearInterval(this.turnWatch); return; }
          if (!this.yielding && (!this.turns.keep() || (Date.now() - this.searchAt > this.opts.turnMs && this.turns.wanted()))) { this.yielding = true; this.send(`|/cancelsearch ${this.opts.format}`); }
        }, 1000);
      }
      // watchdog: re-send a search the server doesn't list, every 60 s, so a lost search never stalls us. Never one it does list: if it
      // finds us a game at that moment, the repeat opens a second search that we don't know of
      clearInterval(this.searchWatch);
      this.searchWatch = setInterval(() => {
        if (!this.searching) { clearInterval(this.searchWatch); return; }
        if (!this.yielding && !this.open) { this.send(`|/utm ${this.packedTeam()}`); this.send(`|/search ${format}`); }
      }, 60000);
      this.log(`searching for a ${format} ${this.bestOf ? 'match' : 'game'} (${played + busy + 1}/${this.opts.games}, ${busy} in progress)`);
    } else if (mode === 'challenge') {
      // the server cancels a challenge sent less than 10 s after the previous one
      const wait = (this.lastChallenge || 0) + CHALLENGE_GAP - Date.now();
      if (wait > 0) {
        clearTimeout(this.challengeTimer);
        this.challengeTimer = setTimeout(() => this.next(), wait);
        return;
      }
      this.lastChallenge = Date.now();
      this.send(`|/utm ${this.packedTeam()}`);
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
    this.send(`|/utm ${this.packedTeam()}`);
    this.send(`|/accept ${from}`);
    this.log(`accepted a challenge from ${from}`);
  }

  // --- battles ----------------------------------------------------------------------------------------------

  game(room, set = null) {
    let g = this.games.get(room);
    if (g) return g;
    if (set) return this.gameOf(set, room);
    // a game from before a dropped connection keeps the team, arm and player it was dealt; the open search stays open
    const old = this.dealt()[room];
    // no search of ours is open or has just ended: a game we come back to without knowing what it was dealt; no labels rather than wrong ones
    const stray = !old && this.opts.mode === 'search' && !this.searching && Date.now() - (this.searchEnd || 0) > 10000;
    if (!old && !stray) this.release();   // room for another game: search again
    g = this.blank(room);
    if (stray) {
      g.rejoined = true; g.team = g.arm = g.spec = null;
      this.log(`[${room}] rejoined, not known what it was dealt`);
      g.player = this.opts.playerFactory ? this.opts.playerFactory(null) : this.player;
      this.games.set(room, g);
      return g;
    }
    // Showdown closes the search just before it opens the game: the team put back a moment ago is the one being played
    this.takeDropped(old);
    g.team = this.searchTeam || null;   // the team this game was searched with (--team-rotate)
    g.arm = this.searchArm || null;     // the A/B arm or pilot dealt with it (--balance, --pilot)
    g.spec = this.searchSpec || null;   // that pilot's player spec (--pilot NAME=SPEC)
    if (old) { g.team = old.team; g.arm = old.arm; g.spec = old.spec; g.rejoined = true; this.log(`[${room}] rejoined: ${old.team ? old.team.name : '?'}, ${old.arm}`); }
    else { this.dealt()[room] = {team: g.team && {name: g.team.name, sets: g.team.sets}, arm: g.arm, spec: g.spec}; this.saveDealt(); }
    g.player = this.opts.playerFactory ? this.opts.playerFactory(g.spec) : this.player;
    this.games.set(room, g);
    return g;
  }

  takeDropped(old) {
    if (!old && !this.searchTeam && this.dropped) { const i = (this.deck || []).lastIndexOf(this.dropped); if (i >= 0) { this.deck.splice(i, 1); this.dropped.left--; } this.searchTeam = this.dropped; }
    if (!old) this.dropped = null;
  }

  blank(room) {
    return {room, rejoined: false, lines: [], raw: [], side: null, ctx: null, request: null, pending: null, busy: false, started: false,
      ended: false, error: null, attempts: 0, last: null, choices: [], errors: [], names: {}, ratings: {},
      ots: 'none', oppSheet: [], otsSince: 0, timers: {},
      // when a request is ready to answer (its log has arrived): see ready()
      order: null, sawPreview: false, turnLines: 0, turnDecided: 0, linesAtRequest: 0, linesAtDecision: 0};
  }

  // --- best of three ------------------------------------------------------------------------------------------

  /** A match's room: its games, when to say we are ready for the next one, and who won. */
  onSetFrame(room, lines) {
    if (this.finished.has(room)) return;
    let set = this.sets.get(room);
    if (!set) {
      if (!lines.some(l => l.startsWith('|init|'))) return;
      const old = this.dealt()[room], over = lines.some(l => /^\|(win\||tie(\||$))/.test(l));
      if (over && !old) { this.finished.add(room); return; }
      if (!old) this.release();   // room for another match: search again
      this.takeDropped(old);
      const from = old || {team: this.searchTeam || null, arm: this.searchArm || null, spec: this.searchSpec || null};
      set = {room, team: from.team, arm: from.arm, spec: from.spec, games: (old && old.games) || [], byGame: {}, opponent: ''};
      if (old) this.log(`[${room}] rejoined: ${old.team ? old.team.name : '?'}, ${old.arm}`);
      this.sets.set(room, set); this.saveSet(set);
      // battle rooms that opened before their match's room did
      for (const [r, frames] of [...(this.unplaced || [])]) this.onBattleFrame(r, frames[0]);   // it takes all that were kept
    }
    for (const l of lines) {
      const m = /^\|(win\|(.*)|tie(\||$))/.exec(l);
      if (m) set.winner = m[2] || '';
      else if (/ (forfeited the series|lost the series due to|lost by being unavailable)/.test(l)) set.note = l.replace(/^\|\|/, '');
      const won = /^\|html\|(.*) won game (\d+)!$/.exec(l);
      if (won) set.byGame[+won[2]] = toID(unesc(won[1])) === toID(this.userName || this.opts.name) ? 'win' : 'loss';
      if (/\/confirmready"/.test(l)) this.confirm(set);
    }
    if (set.winner !== undefined) this.finishSet(set);
  }

  /** Ready for the match's next game. */
  confirm(set) {
    if (set.ready === set.games.length) return;   // once a game
    set.ready = set.games.length;
    this.send(`${set.room}|/confirmready`);
  }

  saveSet(set) { this.dealt()[set.room] = {team: set.team && {name: set.team.name, sets: set.team.sets}, arm: set.arm, spec: set.spec, games: set.games}; this.saveDealt(); }

  /** A match's next battle room: the match's team, style and player spec. */
  gameOf(set, room) {
    const g = this.blank(room);
    Object.assign(g, {team: set.team, arm: set.arm, spec: set.spec, set});
    if (!set.games.includes(room)) { set.games.push(room); this.saveSet(set); }
    g.player = this.opts.playerFactory ? this.opts.playerFactory(g.spec) : this.player;
    this.games.set(room, g);
    return g;
  }

  /** The match is over once its last game is recorded too. */
  finishSet(set) {
    if (!this.sets.has(set.room)) return;
    if ([...this.games.values()].some(g => g.set === set) && (set.waits = (set.waits || 0) + 1) <= 20) { setTimeout(() => this.finishSet(set), 500); return; }
    for (const g of [...this.games.values()]) if (g.set === set) { g.ended = true; this.clearTimers(g); this.games.delete(g.room); this.finished.add(g.room); if (g.player !== this.player && g.player.close) Promise.resolve(g.player.close()).catch(() => {}); }
    this.sets.delete(set.room); this.finished.add(set.room);
    const result = set.winner === '' ? 'tie' : toID(unesc(set.winner)) === toID(this.userName || this.opts.name) ? 'win' : 'loss';
    const count = r => Object.values(set.byGame).filter(x => x === r).length, wins = count('win'), losses = count('loss');
    this.setResults.push({room: set.room, result, arm: set.arm, opponent: set.opponent});
    this.log(`[${set.room}] match ${result} vs ${set.opponent} (${wins}-${losses})${set.note ? ': ' + set.note : ''}`);
    const save = () => {
      delete this.dealt()[set.room]; this.saveDealt();
      if (this.opts.logDir) { fs.mkdirSync(this.opts.logDir, {recursive: true});
        fs.writeFileSync(path.join(this.opts.logDir, `${set.room}.json`), JSON.stringify({room: set.room, format: this.opts.format, opponent: set.opponent, result, wins, losses,
          games: set.games, teamName: set.team ? set.team.name : null, arm: set.arm, spec: set.spec, note: set.note || null, ended: new Date().toISOString()})); }
      if (!this.closed) try { this.send(`|/leave ${set.room}`); } catch {}
    };
    save();
    setTimeout(() => this.next(), 500);
  }

  /** What each game in progress was dealt, kept in LOGS/../dealt-NAME.json so that a rejoined game keeps its label. */
  dealt() {
    if (this.dealtMap) return this.dealtMap;
    this.dealtFile = this.opts.logDir ? path.join(this.opts.logDir, '..', `dealt-${toID(this.opts.name)}.json`) : null;
    try { this.dealtMap = JSON.parse(fs.readFileSync(this.dealtFile, 'utf8')); } catch { this.dealtMap = {}; }
    return this.dealtMap;
  }

  saveDealt() {
    if (!this.dealtFile) return;
    try { fs.mkdirSync(path.dirname(this.dealtFile), {recursive: true}); fs.writeFileSync(this.dealtFile + '.tmp', JSON.stringify(this.dealtMap)); fs.renameSync(this.dealtFile + '.tmp', this.dealtFile); } catch (e) { this.log('dealt file: ' + e.message); }
  }

  clearTimers(g) {
    for (const t of Object.values(g.timers)) clearTimeout(t);
    g.timers = {};
  }

  onBattleFrame(room, lines) {
    if (this.turns) for (const l of lines) { const m = /^\|raw\|(.+)'s rating: \d+ &rarr; <strong>(\d+)/.exec(l); if (m && toID(m[1]) === toID(this.opts.name)) this.turns.rated(+m[2]); }
    if (this.finished.has(room)) {   // after the end: keep the server's closing lines (rating changes) for the record
      const done = this.closing && this.closing.get(room);
      if (done) for (const l of lines) done.raw.push(l);
      return;
    }
    // a battle we play in: |init|battle, or a request for a room we are already in
    let set = null;
    if (!this.games.has(room) && this.bestOf) {
      // which match is it a game of? The battle's own "Game 1 of <a href="/game-bestof3-...">"; until it says so its frames are kept
      const kept = (this.unplaced ||= new Map()).get(room) || [];
      if (!kept.length && !lines.some(l => l === '|init|battle')) return;
      if (!kept.includes(lines)) kept.push(lines);
      const m = /\|bestof\|[^\n]*href="\/(game-bestof\d+-[a-z0-9-]+)"/.exec(kept.map(f => f.join('\n')).join('\n'));
      set = m && this.sets.get(m[1]);
      if (m && !set && this.finished.has(m[1])) { this.unplaced.delete(room); return; }
      if (!set) { this.unplaced.set(room, kept); return; }
      this.unplaced.delete(room);
      lines = kept.flat();
      if (lines.some(l => /^\|(win\||tie(\||$))/.test(l))) { this.finished.add(room); return; }   // an earlier game of a match we came back to
    }
    if (!this.games.has(room) && !lines.some(l => l === '|init|battle' || l.startsWith('|request|'))) return;
    const g = this.game(room, set);
    let end = null;
    for (const line of lines) {
      g.raw.push(line);
      if (line.startsWith('|request|')) {
        const j = line.slice('|request|'.length);
        if (j) this.onRequest(g, JSON.parse(j));
        continue;
      }
      if (line.startsWith('|error|')) { this.onError(g, line.slice('|error|'.length)); continue; }
      if (line.startsWith('|raw|') && line.includes('message-throttle-notice')) { this.onThrottled(g); continue; }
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
        // (without a team preview the first turn tells the order)
        if (!g.order) g.order = g.pending ? 'request-first' : 'log-first';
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
    if (req.teamPreview) return g.sawPreview && (!this.bestOf || g.ots === 'shown');   // best of three: the sheets are always open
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
    // the server already has our answer to this request (sent just before the connection dropped): nothing to do until the next one
    if (/nothing to choose|too late to make a different move/i.test(msg)) { g.errors.push(msg); clearTimeout(g.timers.retry); return; }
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

  /** The server dropped a message to this room (too many too quickly). If it was our answer the game would wait for ever:
   * send it again. If it wasn't, the server refuses the repeat by its rqid. */
  onThrottled(g) {
    this.log(`[${g.room}] the server dropped a message (typing too quickly)`);
    g.errors.push('throttled');
    clearTimeout(g.timers.throttle);
    g.timers.throttle = setTimeout(() => {
      if (g.pending || g.busy || !g.last || g.ended || this.closed) return;
      const {req, choice} = g.last;
      this.send(`${g.room}|/choose ${choice}${req.rqid !== undefined ? '|' + req.rqid : ''}`);
    }, this.opts.throttleRetry ?? 1000);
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
    // the timer, with a game's first answer (formats without a team preview have a move there)
    if (this.opts.timer && !g.timerAsked) { g.timerAsked = true; this.send(`${g.room}|/timer on`); }
  }

  async finish(g, winnerName) {
    if (g.ended) return;
    g.ended = true;
    this.clearTimers(g);
    const winner = winnerName === '' ? '' : Object.keys(g.names).find(s => toID(g.names[s]) === toID(winnerName)) || '';
    const result = winnerName === '' ? 'tie' : toID(winnerName) === toID(this.userName || this.opts.name) ? 'win' : 'loss';
    const foe = g.side === 'p1' ? 'p2' : 'p1';
    if (g.set) { g.set.opponent = g.names[foe] || g.set.opponent; g.set.byGame[g.set.games.indexOf(g.room) + 1] = result; }
    const rec = {room: g.room, ...(g.set ? {match: g.set.room, game: g.set.games.indexOf(g.room) + 1} : {}), format: this.opts.format, side: g.side, opponent: g.names[foe] || '', result, winner,
      turns: g.turn || 0, ots: g.ots === 'shown', ratings: g.ratings, choices: g.choices, errors: g.errors,
      player: g.player.name || '', teamName: g.team ? g.team.name : (this.opts.teamName || null)};
    if (g.player.endGame && g.ctx) {
      try { await g.player.endGame(g.ctx, {winner, turns: rec.turns, room: g.room}); } catch {}
    }
    (this.closing ||= new Map()).set(g.room, g);
    if (this.opts.saveReplay) try { this.send(`${g.room}|/savereplay`); } catch {}
    setTimeout(() => {   // wait for the rating lines, then save the game and leave the room
      this.closing.delete(g.room);
      if (!g.set) { delete this.dealt()[g.room]; this.saveDealt(); }
      if (this.opts.logDir) {
        fs.mkdirSync(this.opts.logDir, {recursive: true});
        fs.writeFileSync(path.join(this.opts.logDir, `${g.room}.json`),
          JSON.stringify({...rec, rejoined: !!g.rejoined, replay: (this.replays || {})[g.room] || null, log: g.lines, raw: g.raw, thinking: (g.ctx && g.ctx.memo.thinking) || null, arm: (g.ctx && g.ctx.memo.arm) || null}));
      }
      if (!this.closed && !g.set) try { this.send(`|/leave ${g.room}`); } catch {}
      if (!this.closed && g.set) setTimeout(() => { if (!this.closed) try { this.send(`|/leave ${g.room}`); } catch {} }, 60000).unref();   // the next game's button shows here too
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
    else if (k === '--combos') a.combosFile = v();   // JSON [{file, arm, spec, left}]
    else if (k === '--search') a.mode = 'search';
    else if (k === '--challenge') { a.mode = 'challenge'; a.opponent = v(); }
    else if (k === '--accept') {
      a.mode = 'accept';
      if (argv[i + 1] && !argv[i + 1].startsWith('--')) a.opponent = v();
    } else if (k === '--games') a.games = +v();
    else if (k === '--concurrent') a.concurrent = +v();
    else if (k === '--team-block') a.teamBlock = +v();
    else if (k === '--save-replay') a.saveReplay = true;
    else if (k === '--think') { const [lo, hi] = v().split('-').map(Number); a.thinkMin = lo; a.thinkMax = hi; }
    else if (k === '--stop-file') a.stopFile = v();
    else if (k === '--turn-ms') a.turnMs = +v();
    else if (k === '--utm-lock') a.utmLock = v();   // shared by one account's processes (two formats)
    else if (k === '--turn-file') a.turnFile = v();   // shared by all our accounts: one searches at a time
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

const USAGE = `usage: node harness/ladder.js --player SPEC --team FILE [--team-index N]   (no --team in the random formats)
         (--search | --challenge USER | --accept [USER]) [--games N] [--server URL | --main] [--format ID]
         [--ots accept|reject|ignore] [--ots-wait SEC] [--logs DIR] [--settle MS] [--timer] [--name NAME] [--live] [-v]
  credentials: SHOWDOWN_USER, SHOWDOWN_PASS (environment only)
  default server: ${DEFAULT_SERVER} (a local Showdown server); --main = ${MAIN_SERVER}
  a non-local server needs --live and SHOWDOWN_LIVE=1, only once the owner has approved live play`;

async function main() {
  let a;
  try { a = parseArgs(process.argv.slice(2));
    if (a.combosFile) { a.combos = JSON.parse(fs.readFileSync(a.combosFile, 'utf8')); a.team ||= a.combos[0].file; a.pilots = a.combos.map(c => ({name: c.arm, spec: c.spec, weight: 1})); } } catch (e) { console.error(e.message + '\n' + USAGE); process.exit(2); }
  if (a.help || (!a.player && !a.pilots) || !a.team && !isRandom(a.format) || !a.mode) { console.error(USAGE); process.exit(a.help ? 0 : 2); }
  const guard = liveGuard(a.server, a);
  if (guard) { console.error(guard); process.exit(3); }
  const name = process.env.SHOWDOWN_USER || a.name;
  const pass = process.env.SHOWDOWN_PASS || '';
  if (!name) { console.error('set SHOWDOWN_USER (or --name on a local server)'); process.exit(2); }
  if (a.name && !isLocal(a.server) && !process.env.SHOWDOWN_USER) {
    console.error('use SHOWDOWN_USER / SHOWDOWN_PASS for a non-local server'); process.exit(2);
  }
  const {loadTeams, validate} = require('./lib/teams');
  // the random formats deal the teams: none of ours to load, check or rotate
  const teams = isRandom(a.format) ? [{name: 'random', sets: []}] : loadTeams(path.resolve(a.team));
  const t = teams[isRandom(a.format) ? 0 : a.teamIndex];
  if (!t) { console.error(`no team ${a.teamIndex} in ${a.team} (${teams.length} teams)`); process.exit(2); }
  const problems = isRandom(a.format) ? [] : validate(t.sets);
  if (problems.length) { console.error(`team ${t.name} is not legal:\n  ${problems.join('\n  ')}`); process.exit(2); }
  if (a.combos) a.combos = a.combos.map(c => { const x = loadTeams(path.resolve(c.file))[0], p = validate(x.sets); if (p.length) { console.error(`team ${x.name} is not legal: ${p.join('; ')}`); process.exit(2); }
    return {...x, arm: c.arm, spec: c.spec, left: c.left}; });
  let rotate = null;
  if (a.teamRotate && !isRandom(a.format)) {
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
  if (a.turnFile) {   // how our accounts share the search: turns.js
    client.opts.turnMs = a.turnMs || 45000; client.turns = new (require('./turns').Turns)(a.turnFile, String(client.opts.name).toLowerCase().replace(/[^a-z0-9]/g, ''), client.opts.turnMs > 100000 ? {ahead: client.opts.turnMs} : {}); }
  const stop = () => { console.error('interrupted'); process.exit(130); };
  process.on('SIGINT', stop);
  try {
    const results = await client.run();
    if (a.pilots) for (const arm of [...new Set(results.map(r => r.arm))]) console.log(summary(results.filter(r => r.arm === arm), 'pilot:' + arm));
    if (client.bestOf) console.log(summary(client.setResults, 'matches'));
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
