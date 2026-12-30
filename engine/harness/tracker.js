'use strict';
// Protocol tracker: rebuilds the battle as one side's client sees it, from Showdown protocol lines only.
//
// Feed it the lines of one side's channel (battle.js ctx.log(), a ladder room, or extractChannelMessages output);
// it never looks at Showdown's Battle objects. With perspective 'p1' the p1 HP values are exact (the |split|
// secrets of that side); the other side's HP is Champions' public percentage: floor(100*hp/maxhp) (min 1).
//
// Durations use Showdown's own convention: the value is the effect's remaining `duration` at decision time,
// decremented at each |upkeep| (end of the residual phase), so e.g. Tailwind set on turn 3 reads 3 at the
// decision for turn 4 and ends at the end of turn 6.
//
// Structured events (tracker.events) carry what inference needs: who moved in which order, damage dealt per
// hit (with crit/effectiveness/spread flags), and reveals.
const {toID, dex} = require('./lib/sd');

const STALL_MOVES = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap',
  'burningbulwark', 'obstruct', 'maxguard', 'endure']);
// moves whose success adds Showdown's 'stall' volatile (the consecutive-protect counter)
const STALL_COUNTERS = new Set([...STALL_MOVES, 'quickguard', 'wideguard']);
const CHOICE_ITEMS = new Set(['choicescarf', 'choiceband', 'choicespecs']);
const WEATHER_IDS = {sunnyday: 'sunnyday', raindance: 'raindance', sandstorm: 'sandstorm', snowscape: 'snowscape',
  snow: 'snowscape', hail: 'hail', desolateland: 'desolateland', primordialsea: 'primordialsea',
  deltastream: 'deltastream'};
const WEATHER_ROCK = {sunnyday: 'heatrock', raindance: 'damprock', sandstorm: 'smoothrock', snowscape: 'icyrock',
  hail: 'icyrock'};
const LONG_SCREENS = new Set(['reflect', 'lightscreen', 'auroraveil']);   // 8 turns with a Light Clay
const SIDE_DURATION = {tailwind: 4, reflect: 5, lightscreen: 5, auroraveil: 5, safeguard: 5, mist: 5,
  luckychant: 5, quickguard: 0, wideguard: 0, craftyshield: 0, matblock: 0};
const FIELD_DURATION = {trickroom: 5, gravity: 5, magicroom: 5, wonderroom: 5, mudsport: 5, watersport: 5};
// volatiles with fixed durations (Showdown condition.duration); others are tracked as present/absent
const VOLATILE_DURATION = {taunt: 3, encore: 3, yawn: 2, healblock: 5, throatchop: 2, magnetrise: 5,
  telekinesis: 3, embargo: 5, laserfocus: 2, charge: 2, partiallytrapped: 5, slowstart: 5, tarshot: 0, disable: 4, torment: 0};
// moves that lock the user in for 2-3 turns (Showdown's 'lockedmove' volatile)
const RAMPAGE_MOVES = new Set(['outrage', 'petaldance', 'ragingfury', 'thrash']);

const SINGLE_TURN = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap',
  'burningbulwark', 'obstruct', 'maxguard', 'endure', 'helpinghand', 'followme', 'ragepowder', 'spotlight',
  'roost', 'focuspunch', 'beakblast', 'shelltrap', 'magiccoat', 'snatch', 'quickguard', 'wideguard',
  'craftyshield', 'matblock', 'flinch', 'electrify', 'powder', 'instruct', 'shelltrapcharge']);

// moves that bind their target for 4-5 turns ('partiallytrapped')
const BINDING_MOVES = new Set(['bind', 'clamp', 'firespin', 'infestation', 'magmastorm', 'sandtomb', 'snaptrap', 'thundercage',
  'whirlpool', 'wrap']);

const BATON_PASSED = ['substitute', 'confusion', 'leechseed', 'perishsong', 'focusenergy', 'magnetrise', 'aquaring',
  'ingrain', 'curse', 'embargo', 'gastroacid', 'healblock', 'laserfocus', 'lockon', 'powertrick', 'telekinesis',
  'powershift', 'partiallytrapped'];

function parseIdent(s) {
  // "p2a: Garchomp" | "p2: Garchomp" | "p2a" (empty slot)
  if (!s) return null;
  const m = /^(p[1-4])([a-d]?)(?:: ?(.*))?$/.exec(s.trim());
  if (!m) return null;
  return {side: m[1], slot: m[2] ? m[2].charCodeAt(0) - 97 : null, name: m[3] !== undefined ? m[3] : null};
}

function parseDetails(d) {
  const parts = d.split(', ');
  const out = {species: parts[0], level: 100, gender: '', shiny: false};
  for (const p of parts.slice(1)) {
    if (/^L\d+$/.test(p)) out.level = +p.slice(1);
    else if (p === 'M' || p === 'F') out.gender = p;
    else if (p === 'shiny') out.shiny = true;
  }
  return out;
}

/** "135/207 par" | "54/100y" | "0 fnt" -> {hp, maxhp, status, fainted} */
function parseHP(s) {
  if (!s) return null;
  const [hpPart, status] = s.trim().split(' ');
  if (hpPart === '0' || status === 'fnt') return {hp: 0, maxhp: null, status: '', fainted: true};
  const m = /^(\d+)(?:\/(\d+))?([a-z]?)$/.exec(hpPart);
  if (!m) return null;
  return {hp: +m[1], maxhp: m[2] ? +m[2] : 100, status: status || '', fainted: false, tag: m[3] || ''};
}

function splitLine(line) {
  const parts = line.split('|');
  const cmd = parts[1] || '';
  const args = [];
  const kw = {};
  for (const p of parts.slice(2)) {
    const m = /^\[([a-z]+)\]\s?(.*)$/.exec(p);
    if (m) kw[m[1]] = m[2] === '' ? true : m[2];
    else args.push(p);
  }
  return {cmd, args, kw};
}

function effectId(s) {
  if (!s) return '';
  return toID(String(s).replace(/^(move|ability|item|pokemon): /i, ''));
}

class Mon {
  constructor(side, name, details) {
    this.side = side;
    this.name = name;
    const d = parseDetails(details || name);
    this.species = d.species;
    this.baseSpecies = d.species;
    this.details = details || '';
    this.gender = d.gender;
    this.level = d.level;
    this.hp = 100; this.maxhp = 100; this.exact = false;
    this.status = ''; this.statusTurns = 0;
    this.boosts = {};
    this.volatiles = {}; // id -> {turns, ...}
    this.fainted = false;
    this.slot = null;
    this.item = null;            // null unknown, '' none, else item id
    this.itemKnown = false;
    this.firstItem = '';         // the item it came with, if the log tells (not one from a Trick or Thief)
    this.lostItem = null;        // last item it had before losing it
    this.itemIsNew = false;      // got it by Trick & co. and hasn't moved since (a Choice item doesn't lock it yet)
    this.itemLostActive = false; // lost it during the current stint on the field (Unburden)
    this.ability = null;         // current ability if known
    this.baseAbility = null;     // set ability if known
    this.moves = [];             // revealed move ids (own moves, in order of reveal)
    this.ppUsed = {};
    this.revealed = false;
    this.lastMove = '';
    this.movesUsed = new Set();  // moves it spent PP on since switching in (Last Resort needs every other one)
    this.moveActions = 0;        // move actions since switch-in (Fake Out works while 0)
    this.protectCount = 0;
    this.protectedThisTurn = false;
    this.allySwitchCount = 0;    // Ally Switch used this many turns in a row: the next works 1 time in 3^count
    this.allySwitchedThisTurn = false;
    this.timesAttacked = 0;      // hits taken from moves since switch-in (Rage Fist)
    this.actedThisTurn = false;
    this.choiceLock = '';
    this.megaEvolved = false;
    this.timesSwitchedIn = 0;
    this.shownAs = null;         // the teammate's name it goes by in the log (a disguised Zoroark we know of)
  }
  get hpPercent() {
    if (this.fainted) return 0;
    // Exact HP (our side), or any reading not out of 100: a player's own log read without a perspective (ingest.js
    // on a downloaded game) shows that player's HP as points, e.g. 130/150.
    return this.exact || this.maxhp !== 100 ? Math.max(1, Math.floor(100 * this.hp / this.maxhp)) : this.hp;
  }
}

class Tracker {
  /**
   * opts.perspective: 'p1' | 'p2' | null (spectator)
   * opts.knownItems: (side, mon) -> item id or null, for durations that depend on items (Light Clay, rocks)
   */
  constructor(opts = {}) {
    this.perspective = opts.perspective || null;
    this.knownItems = opts.knownItems || null;
    this.turn = 0;
    this.gameType = 'doubles';
    this.field = {weather: '', weatherTurns: 0, terrain: '', terrainTurns: 0, pseudo: {}};
    // who set the weather, terrain and each side's screens, how long ago: 8 turns instead of 5 if it held the item
    this.setters = {};
    this.sides = {};
    for (const s of ['p1', 'p2']) {
      this.sides[s] = {id: s, name: '', preview: [], teamSize: null, mons: [], active: [null, null],
        conditions: {}, megaUsed: false};
    }
    this.events = [];
    this.moveIndex = 0;      // order of the move within the turn
    this.lastMoveEvent = null;
    this.winner = null;
    this.ended = false;
    this.inUpkeep = false;
    this.lines = 0;
  }

  // --- lookup -----------------------------------------------------------------------------------------------

  /** Finds (or creates) the Mon for an ident, using details when it first appears. */
  mon(identStr, details) {
    const id = parseIdent(identStr);
    if (!id || !id.side) return null;
    const side = this.sides[id.side];
    if (id.name === null || id.name === '') {
      return id.slot !== null ? side.active[id.slot] : null;
    }
    // active slot first (handles Illusion reveals and duplicate names), then by name
    const here = id.slot !== null && !details ? side.active[id.slot] : null;
    if (here && (here.name === id.name || here.shownAs === id.name)) return here;
    let m = side.mons.find(x => x.name === id.name);
    if (!m && details) {
      const d = parseDetails(details);
      // a nicknamed mon: match against an unrevealed preview entry of the same species line
      m = new Mon(id.side, id.name, details);
      m.baseSpecies = this.baseOf(d.species);
      side.mons.push(m);
    } else if (!m) {
      m = new Mon(id.side, id.name, id.name);
      m.baseSpecies = this.baseOf(m.species);
      side.mons.push(m);
    }
    return m;
  }

  baseOf(species) {
    // strip battle formes: "Garchomp-Mega-Z" -> "Garchomp", "Indeedee-F" stays (a real forme)
    const sd = require('./lib/sd').dex.species.get(species);
    if (!sd.exists) return species;
    if (sd.battleOnly) return Array.isArray(sd.battleOnly) ? sd.battleOnly[0] : sd.battleOnly;
    return sd.name;
  }

  side(id) { return this.sides[id]; }
  foeOf(sideId) { return sideId === 'p1' ? 'p2' : 'p1'; }

  // --- feeding ----------------------------------------------------------------------------------------------

  feedAll(lines) { for (const l of lines) this.feed(l); return this; }

  feed(line) {
    if (!line || line[0] !== '|') return;
    this.lines++;
    const {cmd, args, kw} = splitLine(line);
    const h = this['on_' + cmd.replace(/^-/, '_')];
    if (h) h.call(this, args, kw, line);
  }

  // --- handlers ---------------------------------------------------------------------------------------------

  // (a player who leaves the room is told of again with an empty name: the name stays)
  on_player(args) { if (args[0] && args[1]) this.sides[args[0]].name = args[1]; }
  on_gametype(args) { this.gameType = args[0]; }
  on_clearpoke() { for (const s of Object.values(this.sides)) s.preview = []; }
  on_poke(args) {
    const side = this.sides[args[0]];
    const d = parseDetails(args[1]);
    side.preview.push({species: d.species, details: args[1], gender: d.gender, item: args[2] === 'item'});
  }
  on_teamsize(args) { this.sides[args[0]].teamSize = +args[1]; }
  on_win(args) { this.winner = args[0]; this.ended = true; }
  on_tie() { this.winner = ''; this.ended = true; }

  on_turn(args) {
    this.turn = +args[0];
    this.moveIndex = 0;
    this.lastMoveEvent = null;
    this.inUpkeep = false;
    for (const side of Object.values(this.sides)) {
      for (const m of side.mons) {
        m.protectedThisTurn = false;
        m.allySwitchedThisTurn = false;
        m.actedThisTurn = false;
        m.switchedThisTurn = false;
      }
    }
    this.events.push({type: 'turn', turn: this.turn});
  }

  /**
   * Outrage & co. (Showdown 'lockedmove'): a use that hits something starts or extends the lock; a use that hits
   * nothing, confusion from fatigue, sleep at the residual and a third use end it (the 2-or-3 length is hidden).
   */
  updateRampageLocks() {
    for (const ev of this.events) {
      if (ev.type !== 'move' || ev.turn !== this.turn || !ev.rampage) continue;
      const m = this.sides[ev.side].mons.find(x => x.name === ev.mon);
      if (!m || m.fainted || m.slot === null) continue;
      const hit = ev.damages.length > 0 || !!ev.subHit;
      const lock = m.volatiles.lockedmove;
      if (!hit) delete m.volatiles.lockedmove;
      else if (!ev.from || !lock || lock.move !== ev.move) m.volatiles.lockedmove = {move: ev.move, uses: ev.from ? 2 : 1, used: this.turn};
      else { lock.uses++; lock.used = this.turn; }
    }
    for (const side of Object.values(this.sides)) {
      for (const m of side.mons) {
        const lock = m.volatiles.lockedmove;
        if (!lock) continue;
        // the lock lasts 2 turns and each use renews it, so a turn without a use (cant: Disable, paralysis, flinch,
        // confusion) ends it at the residual
        if (lock.used !== this.turn || m.fatigued === this.turn || lock.uses >= 3 || m.status === 'slp' || m.fainted) {
          delete m.volatiles.lockedmove;
        } else if (lock.uses === 2 && this.fatigueMayBeHidden(m)) {
          lock.maybe = true;   // 50%: a 2-turn rampage may have ended without the [fatigue] line
        }
      }
    }
  }

  /**
   * The confusion that ends a rampage is blocked without a message by Own Tempo, Misty Terrain, Safeguard or an
   * existing confusion. Then a 2-turn rampage ends silently, and 2 uses without [fatigue] do not prove a third.
   */
  fatigueMayBeHidden(m) {
    if (m.volatiles.confusion || this.field.terrain === 'mistyterrain' || this.sides[m.side].conditions.safeguard) {
      return true;
    }
    if (m.ability) return m.ability === 'owntempo';
    return Object.values(dex.species.get(m.species).abilities || {}).some(a => toID(a) === 'owntempo');
  }

  /**
   * Our own request shows our locks exactly: a locked slot offers one move with no PP (Showdown's getMoves with a
   * LockMove result). Correct the tracker's guesses (Own Tempo rampages end silently) for our active Pokémon.
   */
  applyRequest(request) {
    if (!request || !request.side || request.side.id !== this.perspective) return;
    const was = new Map((this.own || []).map(x => [x.name, x.maxhp]));
    this.own = (request.side.pokemon || []).map(p => {
      const name = parseIdent(p.ident).name;
      return {name, details: p.details, illusion: toID(p.baseAbility || p.ability) === 'illusion', maxhp: +(/\/(\d+)/.exec(p.condition) || [])[1] || was.get(name) || 0};
    });
    if (!request.active) return;
    const side = this.sides[this.perspective];
    request.active.forEach((act, i) => {
      const p = request.side.pokemon[i];
      const m = p && side.mons.find(x => x.name === parseIdent(p.ident).name);
      if (!m || !act || !act.moves) return;
      const one = act.moves.length === 1 && act.moves[0].pp === undefined && act.moves[0].disabled === undefined;
      const id = one ? toID(act.moves[0].id || act.moves[0].move) : '';
      if (id === 'recharge') m.volatiles.mustrecharge = {};
      else delete m.volatiles.mustrecharge;
      if (RAMPAGE_MOVES.has(id)) {
        const lock = m.volatiles.lockedmove;
        if (!lock || lock.move !== id) m.volatiles.lockedmove = {move: id, uses: 1, used: this.turn};
        else delete lock.maybe;
      } else {
        delete m.volatiles.lockedmove;
      }
      if (id && dex.moves.get(id).flags.charge) m.volatiles.twoturnmove = {move: id};
      else delete m.volatiles.twoturnmove;
    });
  }

  on_upkeep() {
    // end of the residual phase: count down durations, end single-turn effects, update protect counters
    // (consecutive successful protects; Showdown's 'stall' volatile lasts until the end of the next turn)
    this.inUpkeep = true;
    this.lastMoveEvent = null;
    this.updateRampageLocks();
    for (const side of Object.values(this.sides)) {
      for (const m of side.mons) {
        for (const v of Object.keys(m.volatiles)) if (SINGLE_TURN.has(v)) delete m.volatiles[v];
        if (m.slot !== null && !m.fainted) m.protectCount = m.protectedThisTurn ? m.protectCount + 1 : 0;
        m.protectedThisTurn = false;
        m.allySwitchCount = m.slot !== null && !m.fainted && m.allySwitchedThisTurn ? m.allySwitchCount + 1 : 0;
        m.allySwitchedThisTurn = false;
      }
    }
    const f = this.field;
    if (f.weather && f.weatherTurns > 0) f.weatherTurns--;
    if (f.terrain && f.terrainTurns > 0) f.terrainTurns--;
    for (const k of Object.keys(f.pseudo)) if (f.pseudo[k] > 0) f.pseudo[k]--;
    for (const side of Object.values(this.sides)) {
      for (const k of Object.keys(side.conditions)) {
        const c = side.conditions[k];
        if (c.turns > 0) c.turns--;
      }
      for (const k of Object.keys(side.conditions)) this.longer(`${side.id}:${k}`, side.conditions[k], 'turns');
      for (const m of side.active) {
        if (!m || m.fainted) continue;
        for (const [k, v] of Object.entries(m.volatiles)) {
          if (k === 'confusion') v.turns++; // elapsed, the real duration is random (2-5)
          else if (k === 'partiallytrapped') v.turns = Math.max(1, v.turns - 1); // 5 or 6, hidden: still on after five, it ends next
          else if (typeof v.turns === 'number' && v.turns > 0 && VOLATILE_DURATION[k]) v.turns--;
        }
        if (m.status === 'tox') m.statusTurns++;
      }
    }
    if (f.weather) this.longer('weather', f, 'weatherTurns');
    if (f.terrain) this.longer('terrain', f, 'terrainTurns');
  }

  /** Notes who set a weather, terrain or screen (`key`) that `item` would make last 8 turns, not known to be held. */
  setBy(key, mon, item, turns) {
    delete this.setters[key];
    if (item && turns === 5 && !(mon && mon.itemKnown)) this.setters[key] = {mon: mon || null, item, age: 0};
  }

  /** End of a turn with that effect still up: after the fifth it was an 8-turn one, and its setter held the item. */
  longer(key, at, turns) {
    const s = this.setters[key];
    if (!s || ++s.age < 5) return;
    at[turns] = 3;
    delete this.setters[key];
    if (s.mon && !s.mon.itemKnown) this.revealItem(s.mon, s.item);
  }

  /** That effect is over. If it ran its 5 turns (it ends in the residual of the fifth), its setter didn't hold the item. */
  setterDone(key) {
    const s = this.setters[key];
    delete this.setters[key];
    if (s && s.mon && s.age === 4 && !this.lastMoveEvent) {
      this.events.push({type: 'noitem', turn: this.turn, side: s.mon.side, mon: s.mon.name, item: s.item});
    }
  }

  /** The effect `key` may last 3 turns more: {more: 3} if its setter is known to have held the item, {mon} if it may have. */
  mayLast(key) {
    const s = this.setters[key];
    if (!s || !s.mon) return null;
    if (s.mon.itemKnown) return (s.mon.firstItem || s.mon.item || s.mon.lostItem) === s.item ? {more: 3} : null;
    return {mon: s.mon};
  }

  /**
   * Our own Pokémon that comes in as `name` with this HP: the disguised Zoroark if the HP can only be its (`own`: our last
   * request), else null. The log names the one it is disguised as, which may be on the field too.
   */
  disguised(id, hp) {
    if (id.side !== this.perspective || !this.own) return null;
    const max = (parseHP(hp) || {}).maxhp, shown = this.own.find(x => x.name === id.name);
    if (!max || !shown || shown.illusion || !shown.maxhp || shown.maxhp === max) return null;
    return this.own.find(x => x.illusion && x.maxhp === max) || null;
  }

  /**
   * The opponent sends in a Pokémon that stands beside it already, so one of the two is a Zoroark: the one that was there,
   * as Illusion takes the look of the last Pokémon in the back.
   */
  unmask(m) {
    const shown = m.name, fake = this.sides[m.side].preview.find(x => /^Zor(ua|oark)/.test(x.species));
    if (!fake) return;
    const at = `${m.side}${'ab'[m.slot]}`, hp = m.exact || m.maxhp !== 100 ? `${m.hp}/${m.maxhp}` : `${m.hp}/100`;
    this.on_replace([`${at}: ${dex.species.get(fake.species).baseSpecies}`, fake.details, `${hp}${m.status ? ' ' + m.status : ''}`]);
    this.sides[m.side].active['ab'.indexOf(at[2])].shownAs = shown;
  }

  switchIn(args, kw, isDrag) {
    const id = parseIdent(args[0]);
    const side = this.sides[id.side];
    const own = this.disguised(id, args[2]);
    const shown = args[0];
    if (own) args = [args[0].replace(/: .*/, `: ${own.name}`), own.details, ...args.slice(2)];
    const m = this.mon(args[0], args[1]);
    const d = parseDetails(args[1]);
    if (!own && id.side !== this.perspective && m.slot !== null && m.slot !== id.slot && !m.fainted && side.active[m.slot] === m) this.unmask(m);
    const prev = side.active[id.slot];
    // Baton Pass hands over boosts and some volatiles; Shed Tail hands over the substitute
    const from = kw.from ? String(kw.from) : '';
    let passed = null;
    if (prev && prev !== m && /Baton Pass/i.test(from)) {
      passed = {boosts: {...prev.boosts}, volatiles: {}, protectCount: prev.protectCount};
      for (const k of BATON_PASSED) if (prev.volatiles[k]) passed.volatiles[k] = {...prev.volatiles[k]};
    } else if (prev && prev !== m && /Shed Tail/i.test(from) && prev.volatiles.substitute) {
      passed = {boosts: {}, volatiles: {substitute: {...prev.volatiles.substitute}}};
    }
    if (prev && prev !== m) this.switchOut(prev);
    // details can differ from what we knew (forme)
    m.details = args[1];
    m.species = d.species;
    if (!m.revealed) { m.revealed = true; }
    m.gender = d.gender || m.gender;
    m.slot = id.slot;
    side.active[id.slot] = m;
    m.moveActions = 0;
    m.boosts = {};
    m.volatiles = {};
    m.protectCount = 0;
    m.allySwitchCount = 0;
    m.timesAttacked = 0;
    m.choiceLock = '';
    m.timesSwitchedIn++;
    if (m.status === 'tox') m.statusTurns = 0;
    m.illusionStart = {hp: m.hp, maxhp: m.maxhp, exact: m.exact, movesKnown: m.moves.length};
    m.shownAs = own ? parseIdent(shown).name : null;
    if (passed) { m.boosts = passed.boosts; Object.assign(m.volatiles, passed.volatiles); m.protectCount = passed.protectCount || 0; }
    this.setHP(m, args[2]);
    this.events.push({type: isDrag ? 'drag' : 'switch', turn: this.turn, side: id.side, slot: id.slot,
      mon: m.name, species: m.species, index: this.moveIndex++});
    m.actedThisTurn = true;
    m.switchedThisTurn = true;
  }

  switchOut(m) {
    // Commander ends when its Dondozo leaves too (it was already switching out the turn its Tatsugiri came in)
    if (m.volatiles.commanded) for (const x of this.sides[m.side].mons) delete x.volatiles.commanding;
    m.slot = null;
    m.shownAs = null;
    m.boosts = {};
    m.volatiles = {};
    m.choiceLock = '';
    m.moveActions = 0;
    m.protectCount = 0;
    m.allySwitchCount = 0;
    m.timesAttacked = 0;
    m.itemIsNew = false;
    m.itemLostActive = false;
    m.lastMove = '';             // Showdown's clearVolatile (Encore needs a move used since switching in)
    m.movesUsed.clear();
    // abilities that revert (e.g. after Trace / Skill Swap) go back to the base ability
    if (m.baseAbility) m.ability = m.baseAbility;
  }

  on_switch(args, kw) { this.switchIn(args, kw, false); }
  on_drag(args, kw) { this.switchIn(args, kw, true); }

  on_replace(args) {
    // Illusion broken: the mon in this slot is really `args[1]`
    const id = parseIdent(args[0]);
    const side = this.sides[id.side];
    const fake = side.active[id.slot];
    const real = this.mon(args[0], args[1]);
    if (fake && fake !== real) {
      // what we attributed to the fake since its switch-in belonged to the real one
      real.hp = fake.hp; real.maxhp = fake.maxhp; real.exact = fake.exact;
      real.status = fake.status; real.boosts = fake.boosts; real.volatiles = fake.volatiles;
      real.moveActions = fake.moveActions; real.lastMove = fake.lastMove; real.movesUsed = fake.movesUsed;
      fake.moveActions = 0; fake.lastMove = ''; fake.movesUsed = new Set();
      const s = fake.illusionStart;
      if (s) {
        const moved = fake.moves.splice(s.movesKnown);
        for (const mv of moved) if (!real.moves.includes(mv)) real.moves.push(mv);
        fake.hp = s.hp; fake.maxhp = s.maxhp; fake.exact = s.exact;
      }
      fake.slot = null;
      fake.boosts = {}; fake.volatiles = {};
      fake.timesSwitchedIn--;
      if (fake.timesSwitchedIn <= 0) fake.revealed = false;
    }
    const d = parseDetails(args[1]);
    real.species = d.species;
    real.details = args[1];
    real.revealed = true;
    real.shownAs = null;
    real.slot = id.slot;
    real.ability = 'illusion';
    real.baseAbility = 'illusion';
    side.active[id.slot] = real;
    this.setHP(real, args[2]);
  }

  on_swap(args) {
    // "|swap|POKEMON|POSITION": Ally Switch and the like; the ally takes POKEMON's old position
    const m = this.mon(args[0]);
    if (!m || m.slot === null) return;
    const side = this.sides[m.side];
    const to = +args[1];
    const from = m.slot;
    if (!(to >= 0) || to === from) return;
    const other = side.active[to];
    side.active[to] = m;
    side.active[from] = other || null;
    m.slot = to;
    if (other) other.slot = from;
  }

  on_detailschange(args) {
    const m = this.mon(args[0]);
    if (!m) return;
    const d = parseDetails(args[1]);
    m.species = d.species;
    m.details = args[1];
    this.resetTypes(m);
  }
  on__formechange(args) {
    const m = this.mon(args[0]);
    if (!m) return;
    m.species = args[1];
    this.resetTypes(m);
  }
  /** A forme change (Mega Evolution included) sets the new forme's types: Protean / Soak type changes end. */
  resetTypes(m) {
    delete m.volatiles.typechange;
    delete m.volatiles.typeadd;
  }
  on__mega(args) {
    const m = this.mon(args[0]);
    if (!m) return;
    this.sides[m.side].megaUsed = true;
    m.megaEvolved = true;
    if (args[2]) this.revealItem(m, toID(args[2]));
    this.events.push({type: 'mega', turn: this.turn, side: m.side, mon: m.name, item: toID(args[2] || '')});
  }

  setHP(m, hpStr) {
    const h = parseHP(hpStr);
    if (!h) return;
    if (h.fainted) { m.hp = 0; m.fainted = true; return; }
    m.fainted = false;
    m.exact = m.side === this.perspective;
    m.hp = h.hp;
    m.maxhp = h.maxhp;
    m.hpTag = h.tag;
    if (h.status !== undefined) this.setStatus(m, h.status);
  }

  setStatus(m, st) {
    if (st === m.status) return;
    m.status = st || '';
    m.statusTurns = 0;
  }

  on__damage(args, kw) { this.hpChange(args, kw, 'damage'); }
  on__heal(args, kw) { this.hpChange(args, kw, 'heal'); }
  on__sethp(args, kw) { this.hpChange(args, kw, 'sethp'); }

  hpChange(args, kw, kind) {
    const m = this.mon(args[0]);
    if (!m) return;
    const before = {hp: m.hp, maxhp: m.maxhp, exact: m.exact, pct: m.hpPercent};
    this.setHP(m, args[1]);
    const after = {hp: m.hp, maxhp: m.maxhp, exact: m.exact, pct: m.hpPercent, fainted: m.fainted};
    const ev = {type: kind, turn: this.turn, side: m.side, mon: m.name, species: m.species, before, after,
      from: kw.from ? String(kw.from) : null, of: kw.of || null};
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
    if (kind === 'damage' && kw.from === 'confusion') {
      // hurt itself in confusion: a move action without a |move| line (Showdown's runMove already ran)
      m.moveActions++;
      m.actedThisTurn = true;
    }
    if (kind === 'damage' && !kw.from && this.lastMoveEvent && !this.inUpkeep) {
      // direct damage from the move being executed
      const mv = this.lastMoveEvent;
      ev.move = mv.move;
      ev.source = mv.mon;
      ev.sourceSide = mv.side;
      ev.crit = !!(mv.crits && mv.crits.has(`${m.side}:${m.name}`));
      ev.eff = mv.effs ? mv.effs.get(`${m.side}:${m.name}`) || 1 : 1;
      ev.spread = !!mv.spread;
      ev.hitIndex = (mv.hits[`${m.side}:${m.name}`] = (mv.hits[`${m.side}:${m.name}`] || 0) + 1);
      mv.damages.push(ev);
      if (mv.mon !== m.name || mv.side !== m.side) m.timesAttacked++;
      // (for a switch in the middle of the turn: it will lose its move, unless Inner Focus or a Covert Cloak shows later)
      if (mv.move === 'fakeout' && !m.actedThisTurn && m.ability !== 'innerfocus') m.volatiles.flinch = {};
    }
    this.events.push(ev);
  }

  on_faint(args) {
    const m = this.mon(args[0]);
    if (!m) return;
    m.fainted = true;
    m.hp = 0;
    if (m.volatiles.commanded) {
      for (const x of this.sides[m.side].mons) delete x.volatiles.commanding;
    }
    this.events.push({type: 'faint', turn: this.turn, side: m.side, mon: m.name});
  }

  on__status(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    this.setStatus(m, args[1]);
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
  }
  on__curestatus(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    this.setStatus(m, '');
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
  }
  on__cureteam(args) {
    const m = this.mon(args[0]);
    if (!m) return;
    for (const x of this.sides[m.side].mons) this.setStatus(x, '');
  }

  on_cant(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const reason = String(args[1] || '');
    if (/^ability: /i.test(reason) && kw.of) {
      // "|cant|HOLDER|ability: Armor Tail|MOVE|[of] ATTACKER": the holder blocked the attacker's (already logged) move
      this.revealAbility(m, effectId(reason));
      return;
    }
    const rid = effectId(reason);
    if (rid === 'slp' || rid === 'frz') m.statusTurns++;   // both have a last turn (Champions: freeze thaws by the third)
    delete m.volatiles.twoturnmove;   // Showdown's onMoveAborted
    delete m.volatiles.glaiverush;
    delete m.volatiles.destinybond;
    if (rid === 'recharge') delete m.volatiles.mustrecharge;
    m.moveActions++;
    m.actedThisTurn = true;
    if (args[2]) this.revealMove(m, toID(args[2]), false);
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
    this.events.push({type: 'cant', turn: this.turn, side: m.side, mon: m.name, reason: rid, index: this.moveIndex++});
    this.lastMoveEvent = null;
  }

  on_move(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const move = toID(args[1]);
    const from = kw.from ? String(kw.from) : '';
    const locked = /lockedmove/i.test(from);
    // own moves: plain uses, locked-in repeats, and moves run again by Sleep Talk / Instruct
    const own = !from || locked || /move: (Sleep Talk|Instruct)/i.test(from);
    // move actions (Showdown's activeMoveActions, which decides Fake Out): runMove calls, incl. Dancer/Instruct
    const action = !from || locked || /Dancer|Instruct/i.test(from);
    if (own) this.revealMove(m, move, true);
    if (action) {
      delete m.volatiles.glaiverush;   // both last until the user's next move
      delete m.volatiles.destinybond;
      m.moveActions++;
      m.itemIsNew = false;
      m.lastMove = move;
      const pp = m.volatiles.transform ? m.volatiles.transform.ppUsed : m.ppUsed;
      if (!locked && !from && move !== 'struggle') {
        pp[move] = (pp[move] || 0) + 1;
        m.movesUsed.add(move);
      }
      const item = this.itemOf(m);
      if (item && CHOICE_ITEMS.has(item) && !m.choiceLock) m.choiceLock = move;
    }
    if (from && /^ability: /i.test(from)) this.revealFrom(from, m);
    if (move === 'allyswitch') m.allySwitchedThisTurn = true;
    m.actedThisTurn = true;
    const target = args[2] ? parseIdent(args[2]) : null;
    // the locked turn of a charge move (or one the user could not finish) ends Showdown's 'twoturnmove'
    if (m.volatiles.twoturnmove && (locked || !from)) delete m.volatiles.twoturnmove;
    const ev = {type: 'move', turn: this.turn, side: m.side, mon: m.name, species: m.species, move,
      target: target && target.name ? {side: target.side, slot: target.slot, name: target.name} : null,
      index: this.moveIndex++, from: from || null, miss: !!kw.miss, still: !!kw.still,
      notarget: !!kw.notarget, spread: kw.spread ? String(kw.spread).split(',') : null,
      damages: [], hits: {}, crits: new Set(), effs: new Map(), own,
      rampage: RAMPAGE_MOVES.has(move) && (!from || locked)};
    this.events.push(ev);
    this.lastMoveEvent = ev;
  }

  /** A bare "|" line starts a new phase (turn actions, residuals): stop attributing damage to the last move. */
  on_() { this.lastMoveEvent = null; }

  on__crit(args) {
    const m = this.mon(args[0]);
    if (m && this.lastMoveEvent) this.lastMoveEvent.crits.add(`${m.side}:${m.name}`);
  }
  on__supereffective(args) {
    const m = this.mon(args[0]);
    if (m && this.lastMoveEvent) this.lastMoveEvent.effs.set(`${m.side}:${m.name}`, 2);
  }
  on__resisted(args) {
    const m = this.mon(args[0]);
    if (m && this.lastMoveEvent) this.lastMoveEvent.effs.set(`${m.side}:${m.name}`, 0.5);
  }
  on__immune(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    if (this.lastMoveEvent) this.lastMoveEvent.effs.set(`${m.side}:${m.name}`, 0);
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
  }
  on__miss(args) {
    if (this.lastMoveEvent) this.lastMoveEvent.missed = (this.lastMoveEvent.missed || 0) + 1;
  }
  on__fail(args, kw) {
    const m = this.mon(args[0]);
    if (m && this.lastMoveEvent && this.lastMoveEvent.mon === m.name && this.lastMoveEvent.side === m.side) {
      this.lastMoveEvent.failed = true;
      // a failed Protect (consecutive-use roll) clears the counter at once
      if (STALL_COUNTERS.has(this.lastMoveEvent.move)) { m.protectCount = 0; m.protectedThisTurn = false; }
      // (with no ally to swap with, "|-fail|...|move: Ally Switch", it still counts)
      if (this.lastMoveEvent.move === 'allyswitch' && !args[1]) { m.allySwitchCount = 0; m.allySwitchedThisTurn = false; }
    }
    if (m && kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
  }

  on__prepare(args) {
    // charge turn of Solar Beam, Electro Shot, Fly...: locked into the move next turn
    const m = this.mon(args[0]);
    if (m) m.volatiles.twoturnmove = {move: toID(args[1])};
  }
  on__anim(args) {
    // the charge was skipped (Power Herb, Electro Shot in rain, Solar Beam in sun): the move ran at once
    const m = this.mon(args[0]);
    if (m && m.volatiles.twoturnmove && m.volatiles.twoturnmove.move === toID(args[1])) delete m.volatiles.twoturnmove;
  }
  on__mustrecharge(args) {
    const m = this.mon(args[0]);
    if (m) m.volatiles.mustrecharge = {};
  }

  on__boost(args, kw) { this.boost(args, kw, +1); }
  on__unboost(args, kw) { this.boost(args, kw, -1); }
  boost(args, kw, sign) {
    const m = this.mon(args[0]);
    if (!m) return;
    const stat = args[1];
    const n = +args[2] || 0;
    m.boosts[stat] = Math.max(-6, Math.min(6, (m.boosts[stat] || 0) + sign * n));
    if (!m.boosts[stat]) delete m.boosts[stat];
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
  }
  on__setboost(args) {
    const m = this.mon(args[0]);
    if (!m) return;
    m.boosts[args[1]] = +args[2];
    if (!m.boosts[args[1]]) delete m.boosts[args[1]];
  }
  on__clearboost(args) { const m = this.mon(args[0]); if (m) m.boosts = {}; }
  on__clearallboost() {
    for (const s of Object.values(this.sides)) for (const m of s.active) if (m) m.boosts = {};
  }
  on__clearnegativeboost(args) {
    const m = this.mon(args[0]);
    if (m) for (const k of Object.keys(m.boosts)) if (m.boosts[k] < 0) delete m.boosts[k];
  }
  on__clearpositiveboost(args) {
    const m = this.mon(args[0]);
    if (m) for (const k of Object.keys(m.boosts)) if (m.boosts[k] > 0) delete m.boosts[k];
  }
  on__invertboost(args) {
    const m = this.mon(args[0]);
    if (m) for (const k of Object.keys(m.boosts)) m.boosts[k] = -m.boosts[k];
  }
  on__copyboost(args) {
    // "|-copyboost|SOURCE|TARGET": SOURCE copies TARGET's boosts (Psych Up)
    const src = this.mon(args[0]);
    const tgt = this.mon(args[1]);
    if (src && tgt) src.boosts = {...tgt.boosts};
  }
  on__swapboost(args) {
    const a = this.mon(args[0]);
    const b = this.mon(args[1]);
    if (!a || !b) return;
    const stats = args[2] ? args[2].split(', ') : ['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'];
    for (const s of stats) {
      const t = a.boosts[s]; a.boosts[s] = b.boosts[s]; b.boosts[s] = t;
      if (!a.boosts[s]) delete a.boosts[s];
      if (!b.boosts[s]) delete b.boosts[s];
    }
  }

  on__start(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    let id = effectId(args[1]);
    if (/^perish\d$/.test(id)) {
      // shown as perish3 [silent] when the song is sung (Showdown duration 4 until that turn's residual), then
      // perish2, perish1 at each residual: the count equals the remaining duration after the residual
      m.volatiles.perishsong = {turns: +id.slice(6) + (kw.silent ? 1 : 0)};
      return;
    }
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
    if (id === 'typechange' || id === 'typeadd') { m.volatiles[id] = {value: args[2]}; return; }
    if (id === 'confusion') {
      m.volatiles.confusion = {turns: 0};
      if (kw.fatigue) m.fatigued = this.turn;   // a rampage ended (lockedmove)
      return;
    }
    const v = {};
    if (VOLATILE_DURATION[id] !== undefined && VOLATILE_DURATION[id] > 0) {
      v.turns = VOLATILE_DURATION[id];
      // Showdown: Taunt lasts a turn longer if the target was already in and will not move again this turn,
      // Encore if the target will not move again this turn
      if (id === 'taunt' && m.actedThisTurn && !m.switchedThisTurn) v.turns++;
      if (id === 'encore' && m.actedThisTurn) v.turns++;
    }
    if (id === 'encore') v.move = m.lastMove;
    if (id === 'disable' && args[2]) v.move = toID(args[2]);
    if (id === 'substitute') v.hp = m.exact ? Math.floor(m.maxhp / 4) : null;
    if (id === 'leechseed') {
      // whoever stands in the planter's slot gets the HP: that slot, and whether it is on the seeded one's own side
      const by = this.lastMoveEvent, src = by && this.sides[by.side].mons.find(x => x.name === by.mon);
      if (src && src.slot !== null) { v.slot = src.slot; v.ally = by.side === m.side; }
    }
    m.volatiles[id] = v;
  }
  on__end(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const id = effectId(args[1]);
    if (id === 'perishsong' || /^perish/.test(id)) delete m.volatiles.perishsong;
    // a move that breaks a Substitute prints -end with no -activate|[damage]; it still counts as hitting
    const mv = this.lastMoveEvent;
    if (id === 'substitute' && mv && (mv.side !== m.side || mv.mon !== m.name)) mv.subHit = true;
    delete m.volatiles[kw.partiallytrapped && id !== 'octolock' ? 'partiallytrapped' : id];
    if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
  }
  on__singlemove(args) {
    // Glaive Rush (hit for double, never missed) and Destiny Bond
    const m = this.mon(args[0]), id = effectId(args[1]);
    if (m && (id === 'glaiverush' || id === 'destinybond')) m.volatiles[id] = {};
  }
  on__singleturn(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const id = effectId(args[1]);
    m.volatiles[id] = {};
    if (STALL_COUNTERS.has(id)) m.protectedThisTurn = true;
  }
  on__activate(args, kw) {
    const m = this.mon(args[0]);
    const eff = String(args[1] || '');
    if (m && effectId(eff) === 'substitute' && kw.damage && this.lastMoveEvent) this.lastMoveEvent.subHit = true;
    if (m && (kw.broken || effectId(eff) === 'feint')) {
      // Feint / Phantom Force / Shadow Force broke the protection: Showdown (gen 6+) also deletes the counter
      m.protectCount = 0;
      m.protectedThisTurn = false;
      for (const v of STALL_MOVES) delete m.volatiles[v];
    }
    if (m && /^(trick|switcheroo)$/.test(effectId(eff)) && kw.of) {
      // the two swap items: each -item line that follows shows what the other one came with, unless that was known
      const o = this.mon(kw.of);
      this.swapped = o ? new Map([[m, o], [o, m]].map(([to, giver]) => [to, giver.itemKnown ? null : giver])) : null;
    }
    if (m && BINDING_MOVES.has(effectId(eff)) && kw.of) {
      const o = this.mon(kw.of);
      m.volatiles.partiallytrapped = {turns: o && this.itemOf(o) === 'gripclaw' ? 8 : 5, slot: o ? o.slot : null};
    }
    if (m && effectId(eff) === 'commander' && kw.of) {
      // Commander: the Tatsugiri is inside its Dondozo until the Dondozo faints or switches out
      const ally = this.mon(kw.of);
      m.volatiles.commanding = {};
      if (ally) ally.volatiles.commanded = {};
    }
    if (m && effectId(eff) === 'skillswap' && kw.of) {
      // Skill Swap (the move, or Wandering Spirit's contact swap): |-activate|SOURCE|Skill Swap|TARGET'S|SOURCE'S|[of] TARGET
      // (between allies both names are blank). The two Pokémon swap abilities until they switch out.
      const t = this.mon(kw.of);
      if (t) {
        const ta = args[2] ? toID(args[2]) : t.ability;
        const sa = args[3] ? toID(args[3]) : m.ability;
        if (args[2]) this.revealAbility(t, ta);
        if (args[3]) this.revealAbility(m, sa);
        m.ability = ta || null;
        t.ability = sa || null;
      }
      return;
    }
    if (m) {
      if (/^ability: /i.test(eff)) this.revealAbility(m, effectId(eff));
      else if (/^item: /i.test(eff)) this.revealItem(m, effectId(eff));
      if (kw.from) this.revealFrom(kw.from, kw.of ? this.mon(kw.of) : m);
    }
  }

  on__item(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const item = toID(args[1]);
    // Frisk / Trick / Thief: the mon now holds `item`
    if (!m.itemKnown && (!kw.from || /ability: Frisk/i.test(String(kw.from)))) m.firstItem = item;
    if (/move: (Trick|Switcheroo)/i.test(String(kw.from)) && this.swapped && this.swapped.get(m)) this.swapped.get(m).firstItem = item;
    if (m.item !== item && kw.from && !/ability: Frisk/i.test(String(kw.from))) {   // a new item: a Choice item's lock starts afresh
      m.choiceLock = '';
      m.itemIsNew = true;
    }
    m.item = item;
    m.itemKnown = true;
    if (kw.from) {
      const f = String(kw.from);
      if (/ability: Frisk/i.test(f) && kw.of) this.revealAbility(this.mon(kw.of), 'frisk');
    }
    this.events.push({type: 'item', turn: this.turn, side: m.side, mon: m.name, item, from: kw.from || null});
  }
  on__enditem(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const item = toID(args[1]);
    if (!m.itemKnown) m.firstItem = item;
    m.lostItem = item;
    m.item = '';
    m.itemKnown = true;
    m.choiceLock = '';
    if (m.slot !== null) m.itemLostActive = true;
    if (kw.from && /ability:/i.test(String(kw.from)) && kw.of) this.revealFrom(kw.from, this.mon(kw.of));
    this.events.push({type: 'enditem', turn: this.turn, side: m.side, mon: m.name, item, from: kw.from || null,
      eat: !!kw.eat, consumed: !!kw.consumed});
  }

  on__ability(args, kw) {
    const m = this.mon(args[0]);
    if (!m) return;
    const ab = toID(args[1]);
    if (kw.from && /ability: Trace/i.test(String(kw.from))) {
      this.revealAbility(m, 'trace', true);
      m.ability = ab;
      if (kw.of) this.revealAbility(this.mon(kw.of), ab);
      return;
    }
    if (kw.from && /move: (Skill Swap|Role Play|Entrainment|Worry Seed|Simple Beam|Doodle)/i.test(String(kw.from))) {
      m.ability = ab;
      return;
    }
    this.revealAbility(m, ab);
  }
  on__endability(args) {
    const m = this.mon(args[0]);
    if (m) m.volatiles.gastroacid = {};
  }

  on__weather(args, kw) {
    const w = WEATHER_IDS[toID(args[0])] || '';
    if (kw.upkeep) return;
    if (!w) { this.field.weather = ''; this.field.weatherTurns = 0; this.setterDone('weather'); return; }
    let src = kw.of ? this.mon(kw.of) : null;
    if (kw.from) this.revealFrom(kw.from, src);
    if (!src && this.lastMoveEvent) src = this.sides[this.lastMoveEvent.side].mons.find(x => x.name === this.lastMoveEvent.mon);
    const rock = WEATHER_ROCK[w];
    const item = src ? this.itemOf(src) : null;
    this.field.weather = w;
    this.field.weatherTurns = ['desolateland', 'primordialsea', 'deltastream'].includes(w) ? 0 : (rock && item === rock ? 8 : 5);
    this.setBy('weather', src, rock, this.field.weatherTurns);
    this.events.push({type: 'weather', turn: this.turn, weather: w, mon: src ? src.name : null});
  }

  on__fieldstart(args, kw) {
    const id = effectId(args[0]);
    let src = kw.of ? this.mon(kw.of) : null;
    if (kw.from) this.revealFrom(kw.from, src);
    if (!src && this.lastMoveEvent) src = this.sides[this.lastMoveEvent.side].mons.find(x => x.name === this.lastMoveEvent.mon);
    if (/terrain$/.test(id)) {
      this.field.terrain = id;
      this.field.terrainTurns = src && this.itemOf(src) === 'terrainextender' ? 8 : 5;
      this.setBy('terrain', src, 'terrainextender', this.field.terrainTurns);
    } else {
      this.field.pseudo[id] = FIELD_DURATION[id] || 5;
    }
  }
  on__fieldend(args) {
    const id = effectId(args[0]);
    if (/terrain$/.test(id)) { if (this.field.terrain === id) { this.field.terrain = ''; this.field.terrainTurns = 0; this.setterDone('terrain'); } }
    else delete this.field.pseudo[id];
  }
  on__sidestart(args, kw) {
    const sideId = args[0].slice(0, 2);
    const id = effectId(args[1]);
    const side = this.sides[sideId];
    let turns = SIDE_DURATION[id];
    if (turns === undefined) turns = 0;
    if (LONG_SCREENS.has(id)) {
      const ev = this.lastMoveEvent;
      const src = ev ? this.sides[ev.side].mons.find(x => x.name === ev.mon) : null;
      if (src && this.itemOf(src) === 'lightclay') turns = 8;
      this.setBy(`${sideId}:${id}`, src, 'lightclay', turns);
    }
    if (id === 'tailwind' && kw.persistent) turns = 6;
    const prev = side.conditions[id];
    side.conditions[id] = {turns, layers: prev ? (prev.layers || 1) + 1 : 1};
  }
  on__sideend(args) {
    const sideId = args[0].slice(0, 2);
    delete this.sides[sideId].conditions[effectId(args[1])];
    this.setterDone(`${sideId}:${effectId(args[1])}`);
  }
  on__swapsideconditions() {
    const a = this.sides.p1.conditions;
    this.sides.p1.conditions = this.sides.p2.conditions;
    this.sides.p2.conditions = a;
    const was = this.setters;   // Court Change: the screens' setters go with them
    this.setters = {};
    for (const [k, v] of Object.entries(was)) this.setters[k.replace(/^p[12]:/, x => x === 'p1:' ? 'p2:' : 'p1:')] = v;
  }

  on__transform(args) {
    const m = this.mon(args[0]);
    const t = this.mon(args[1]);
    if (!m || !t) return;
    // it has the other's species, stats (not HP), moves (5 PP each) and stat changes until it leaves
    m.movesUsed.clear();         // the copied moves are new ones
    m.volatiles.transform = {species: t.species, side: t.side, baseSpecies: t.baseSpecies, ppUsed: {}};
    m.boosts = {...t.boosts};
  }

  // --- reveals ----------------------------------------------------------------------------------------------

  revealMove(m, move, used) {
    if (!move || move === 'struggle' || move === 'recharge' || m.volatiles.transform) return;   // (a copied move isn't its own)
    if (!m.moves.includes(move)) {
      m.moves.push(move);
      this.events.push({type: 'reveal', what: 'move', turn: this.turn, side: m.side, mon: m.name, value: move});
    }
  }
  revealAbility(m, ab, isBase) {
    if (!m || !ab) return;
    if (m.ability !== ab) {
      this.events.push({type: 'reveal', what: 'ability', turn: this.turn, side: m.side, mon: m.name, value: ab});
    }
    m.ability = ab;
    if (!m.megaEvolved || isBase) m.baseAbility = m.baseAbility || ab;
  }
  revealItem(m, item) {
    if (!m || !item) return;
    if (m.item !== item) {
      this.events.push({type: 'reveal', what: 'item', turn: this.turn, side: m.side, mon: m.name, value: item});
    }
    if (!m.itemKnown) m.firstItem = item;
    m.item = item;
    m.itemKnown = true;
  }
  /** "[from] ability: X" / "[from] item: Y" attribute the effect to `m` (the [of] mon, or the line's mon). */
  revealFrom(from, m) {
    if (!m) return;
    const f = String(from);
    if (/^ability: /i.test(f)) this.revealAbility(m, effectId(f));
    else if (/^item: /i.test(f)) {
      const it = effectId(f);
      // berries/herbs announce through -enditem; Life Orb, Leftovers, Rocky Helmet ... through [from]
      if (m.item !== '' || m.lostItem !== it) this.revealItem(m, it);
    }
  }

  itemOf(m) {
    if (m.itemKnown) return m.item;
    if (this.knownItems) return this.knownItems(m.side, m) || null;
    return null;
  }

  // --- snapshot ---------------------------------------------------------------------------------------------

  /** Volatile list in the engine's string format (see docs/ARCHITECTURE.md). */
  volatileStrings(m) {
    const out = [];
    if (m.slot === null || m.fainted) return out;
    // mid-turn (U-turn / Parting Shot / Eject Button switch requests) a protect used this turn already counts
    const pc = m.protectCount + (m.protectedThisTurn ? 1 : 0);
    if (pc > 0) out.push(`protect_count:${pc}`);
    const as = m.allySwitchCount + (m.allySwitchedThisTurn ? 1 : 0);
    if (as > 0) out.push(`allyswitch_count:${as}${m.allySwitchedThisTurn ? ':now' : ''}`);
    if (m.timesAttacked > 0) out.push(`timesattacked:${m.timesAttacked}`);
    if (m.moveActions > 0) out.push('fakeoutused');
    // before encore, whose own move takes precedence
    if (m.lastMove) out.push(`lastmove:${m.lastMove}`);
    if (m.movesUsed.size) out.push(`movesused:${[...m.movesUsed].join(',')}`);
    if (m.choiceLock) out.push(`choicelock:${m.choiceLock}`);
    else if (m.itemIsNew) out.push('newitem');
    if (m.itemLostActive) out.push('itemlost');   // Unburden is on
    for (const [k, v] of Object.entries(m.volatiles)) {
      // single-turn effects (protect, helpinghand, followme, ...) only exist mid-turn; they end at upkeep
      if (k === 'encore') out.push(`encore:${v.turns ?? 3}:${v.move || ''}`);
      else if (k === 'disable') out.push(`disable:${v.turns ?? 4}:${v.move || ''}`);
      else if (k === 'substitute') out.push(v.hp ? `substitute:${v.hp}` : 'substitute');
      else if (k === 'perishsong') out.push(`perishsong:${v.turns}`);
      else if (k === 'confusion') out.push(`confusion:${v.turns}`);
      else if (k === 'typechange') out.push(`typechange:${toID(v.value || '')}`);
      else if (k === 'twoturnmove') out.push(`twoturnmove:${v.move}`);
      else if (k === 'leechseed') out.push(v.slot === undefined ? k : `leechseed:${v.slot}${v.ally ? ':ally' : ''}`);
      else if (k === 'partiallytrapped') out.push(`${k}:${v.turns}${v.slot === null ? '' : `:${v.slot}`}`);
      else if (k === 'lockedmove') out.push(`lockedmove:${v.move}:${v.uses}`);
      else if (typeof v.turns === 'number') out.push(`${k}:${v.turns}`);
      else out.push(k);
    }
    return out;
  }

  /** True between |turn| and |upkeep|: a switch request now is a mid-turn one (U-turn, Eject Button, ...). */
  get midTurn() { return this.turn > 0 && !this.inUpkeep && !this.ended; }

  /** Mons of a side in a stable order: preview order, unrevealed ones too (as preview stubs). */
  sideRoster(sideId) {
    const side = this.sides[sideId];
    const used = new Set();
    const roster = [];
    for (const p of side.preview) {
      const base = this.baseOf(p.species);
      const m = side.mons.find(x => !used.has(x) && (x.baseSpecies === base || this.baseOf(x.species) === base ||
        x.species === p.species));
      if (m) { used.add(m); roster.push({preview: p, mon: m}); } else roster.push({preview: p, mon: null});
    }
    for (const m of side.mons) if (!used.has(m)) roster.push({preview: null, mon: m});
    return roster;
  }
}

module.exports = {RAMPAGE_MOVES, Tracker, Mon, parseIdent, parseDetails, parseHP, splitLine, effectId, STALL_MOVES, STALL_COUNTERS,
  CHOICE_ITEMS};
