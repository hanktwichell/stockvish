// What an opponent showed in earlier games against us, for the next game against the same player with the same team.
//
// On the ladder the same few players meet the bot again and again (ladder 1.1, Dec 20: 42 distinct teams in its
// first 88 games, one player 9 times). They know our team after one game; without memory we meet theirs fresh each
// time. The memory is keyed by the opponent's name and their six at team preview, and holds:
//   sets     per Pokémon (base species id): the item, ability, Mega and moves it revealed (moves merged over games), and
//            ev, how likely the damage and turn orders of all games make each full set (infer.js, `Belief.evidence`)
//   brought  how often each Pokémon was brought, leads how often each pair led, n games, w our wins
//   belief   the adaptive prior's belief at the end of the last game (how much they play like the logged humans)
//   ours     our leads, the four we brought, our six and the result, per game (`ownResults`); both sides' leads (ol, tl) and
//            what ours chose on turn 1 (a), for `ownOpenings`
//   recent   the last RECENT games, oldest first: {l: lead pair, b: brought, us: our six, r: room}, for `weighted`; and for
//            `openings` tl and ol: their leads and ours, t1: what each of their leads did on turn 1
//            (`turnFromLog`); for `habits` t2: turn 2's, h: what each Pokémon chose from turn 2 on (`habitsFrom`)
// The file is a JSON object; it holds player names, so it belongs with the ladder's local logs, never in the repo.
//
//   node harness/opp_memory.js build OUT.json GAME.json|DIR...   builds a memory from the ladder client's game files
//                                                            (a folder's in the order of their room numbers;
//                                                            each with {opponent, side, result, log}); with
//                                                            --belief=OLD.json, the beliefs of an earlier memory
//                                                            (the game files don't hold them)
//                                                            and with --teams=FILE|DIR[,...], the teams we played by the
//                                                            game files' teamName, what the damage and turn orders of
//                                                            the last 30 games with each said of their sets (a second for
//                                                            every four games). If OUT.json exists, the games it doesn't
//                                                            have yet are added, so a bot also learns from the others'
//                                                            games: run it on their new files now and then
//   node harness/opp_memory.js fix-items MEM.json GAME.json|DIR... [--dry]   corrects items taken for the opponent's own
//                                                            that it only got in the game (Trick), prints each change
const fs = require('fs');
const path = require('path');
const {Tracker} = require('./tracker');
const {toID} = require('./lib/sd');

const baseId = s => toID(String(s || '').replace(/-Mega(-[XYZ])?$/i, '').replace(/-\*$/, ''));

const roomId = room => String(room).replace(/^battle-/, '').split('-')[1] || String(room);

function keyOf(name, preview) {
  return `${toID(name)}|${[...preview].map(baseId).sort().join(',')}`;
}

/** The facts of one finished (or running) game from the opponent's side: {preview, leads, brought, sets}. */
function factsFromLog(lines, foe) {
  const t = new Tracker({});
  const leadDex = {};
  const leadAt = {};   // position letter -> species (a log may hold a switch line twice: |split| copies)
  let turn = 0;
  for (const l of lines) {
    t.feed(l);
    if (/^\|turn\|/.test(l)) turn = +l.split('|')[2];
    const m = turn === 0 && /^\|(switch|drag)\|(p[12])([a-d]): /.exec(l);
    if (m && m[2] === foe && !leadAt[m[3]]) {
      leadAt[m[3]] = baseId(l.split('|')[3].split(',')[0]);
      leadDex[m[3]] = dexId(l.split('|')[3].split(',')[0]);
    }
  }
  const leads = Object.keys(leadAt).sort().map(k => leadAt[k]).slice(0, 2);
  const side = t.sides[foe];
  if (!side) return null;
  const preview = side.preview.map(p => p.species);
  const sets = {};
  for (const mon of side.mons) {
    if (!mon.revealed) continue;
    const id = baseId(mon.baseSpecies || mon.species);
    sets[id] = {
      item: mon.firstItem || null,   // the one it came with: after a Trick it holds ours
      ability: mon.baseAbility || null,
      mega: mon.megaEvolved ? toID(mon.species) : null,
      moves: [...new Set(mon.moves)],
    };
  }
  const acts = actsByTurn(lines, foe);
  return {preview, leads, brought: Object.keys(sets), sets, dexLeads: Object.keys(leadAt).sort().map(k => leadDex[k]).slice(0, 2),
    opening: acts[1] || [], turn2: acts[2] || [], habits: habitsFrom(acts, sets)};
}

/** The species whose name or forme the engine's dex knows it by. */
const dexId = s => require('./state').baseSpeciesOf(String(s || '').replace(/-\*$/, ''));

/**
 * What each of `foe`'s active Pokémon did on turn `want`: [[species, move id | "switch:SPECIES", whom the log says it was
 * aimed at (one of the other side's species, "own" for its own, "" unknown), 1 if it Mega Evolved], ...]. A Pokémon that
 * didn't act (flinched, KO'd first) isn't listed; moves another effect called don't count.
 */
function turnFromLog(lines, foe, want) {
  return actsByTurn(lines, foe, want)[want] || [];
}
const openingFromLog = (lines, foe) => turnFromLog(lines, foe, 1);

/** `turnFromLog` for every turn up to `last`: {turn: acts}. */
function actsByTurn(lines, foe, last = Infinity) {
  const at = {};   // position -> species
  const all = {};
  let mega = {};
  let done = new Set();
  let turn = 0;
  let moved = false;
  let over = true;   // between turns: replacements aren't choices
  for (const l of lines) {
    const p = l.split('|');
    if (p[1] === 'turn') {
      if (+p[2] === turn) continue;
      turn = +p[2];
      if (turn > last) break;
      [mega, done, moved, over] = [{}, new Set(), false, false];
      all[turn] = [];
      continue;
    }
    if (p[1] === 'upkeep') { over = true; continue; }
    const m = /^(p[12])([ab]): /.exec(p[2] || '');
    if (!m) continue;
    const pos = m[1] + m[2];
    if (p[1] === 'switch' || p[1] === 'drag') {
      const sp = dexId(p[3].split(',')[0]);
      if (!over && p[1] === 'switch' && !moved && m[1] === foe && !done.has(pos) && at[pos] && at[pos] !== sp) {
        all[turn].push([at[pos], `switch:${sp}`, '', 0]);
        done.add(pos);
      }
      at[pos] = sp;
    } else if (!over && p[1] === '-mega') mega[pos] = 1;
    else if (!over && (p[1] === 'move' || p[1] === 'cant')) {
      moved = true;
      if (m[1] !== foe || done.has(pos)) continue;
      if (p[1] === 'cant') { done.add(pos); continue; }
      if (p.slice(5).some(x => x.startsWith('[from]'))) continue;
      const t = /^(p[12])([ab]): /.exec(p[4] || '');
      const aim = !t ? '' : t[1] === foe ? 'own' : at[t[1] + t[2]] || '';
      all[turn].push([at[pos], toID(p[3]), aim, mega[pos] || 0]);
      done.add(pos);
    }
  }
  return all;
}

/** How often each Pokémon chose each move ("sw": a switch) from turn 2 on: {species: {move: times}}. A Choice item's
 * repeats (`sets`' items) aren't choices. */
function habitsFrom(acts, sets) {
  const out = {};
  const last = {};
  for (const t of Object.keys(acts).map(Number).sort((a, b) => a - b)) {
    for (const [sp, what] of acts[t]) {
      const mv = what.startsWith('switch:') ? 'sw' : what;
      const locked = last[sp] === `${t - 1}:${mv}` && /^choice/.test(((sets || {})[sp] || {}).item || '');
      last[sp] = `${t}:${mv}`;
      if (t < 2 || locked) continue;
      (out[sp] ||= {})[mv] = (out[sp][mv] || 0) + 1;
    }
  }
  return out;
}

/** The entry's earlier turn 1s as the engine reads them (`oppOpenings` in the state, `human::Openings`). */
function openings(entry) {
  return lastOf(entry).filter(g => g.t1 && g.t1.length && g.ol && g.tl)
    .map(g => ({l: g.tl, b: g.ol, a: g.t1}));
}

const samePair = (a, b) => !!a && !!b && a.length === 2 && b.length === 2 && a.every(x => b.includes(x)) && b.every(x => a.includes(x));

/**
 * What the entry's earlier games say about turn `turn` (2 on) of this one, for the engine (`oppHabits` in the state,
 * `human::Habits`): moves: {species: {move | "sw": times chosen from turn 2 on}}, and on turn 2, t2: what they did on
 * it in the games with these leads of theirs, [{s: 1 with these leads of ours too, a: acts}]. Null if nothing.
 */
function habits(entry, turn, theirLeads, ourLeads) {
  const out = {moves: {}, t2: []};
  for (const g of lastOf(entry)) {
    for (const [sp, c] of Object.entries(g.h || {})) {
      const o = out.moves[sp] ||= {};
      for (const [mv, n] of Object.entries(c)) o[mv] = (o[mv] || 0) + n;
    }
    if (turn === 2 && g.t2 && g.t2.length && samePair(g.tl, theirLeads)) out.t2.push({s: samePair(g.ol, ourLeads) ? 1 : 0, a: g.t2});
  }
  return Object.keys(out.moves).length || out.t2.length ? out : null;
}

const RECENT = 300;   // games kept a pairing (several accounts can share a memory)
const LAST = 60;      // of those, the latest ones `openings`, `habits` and `backs` look at
const lastOf = entry => ((entry && entry.recent) || []).slice(-LAST);
const sixKey = preview => [...preview].map(baseId).sort().join(',');

/**
 * An entry's previews with the latest games counting most: a game's weight is `decay` for each game since, times `same`
 * if we brought the team we bring now (`ourSix`, sixKey). Games from before `recent` was kept count as average ones of
 * their age. {n, leads, brought}, as the entry's own but for the weights. `lost`: a game they lost counts this many times
 * as much (people change their plan after a loss: in best-of-threes 24% lead alike in the next game, 49% after a win).
 * `other`: a game with the team we have now ages only by later games with it, and the rest by this much a game (regulars
 * answer our six, so what they did against others in between says little); the result then also has `with`, what they
 * brought by the pair that led: {pair: {n, id: count}}, as a lead mostly comes with the same back.
 */
function weighted(entry, ourSix, {decay = 0.9, same = 4, lost = 1, other} = {}) {
  const out = {n: 0, leads: {}, brought: {}};
  if (other !== undefined) out.with = {};
  const add = (o, k, w) => { if (w) o[k] = (o[k] || 0) + w; };
  const recent = entry.recent || [], ours = entry.ours || [];
  const like = g => !!g.us && g.us === ourSix;
  let since = recent.filter(like).length;   // games with this team from this one on
  recent.forEach((g, i) => {
    const res = ours[ours.length - recent.length + i];   // both lists end with the latest game
    if (like(g)) since--;
    const w = (other === undefined ? decay ** (recent.length - 1 - i) : like(g) ? decay ** since : other ** (recent.length - 1 - i)) *
      (like(g) ? same : 1) * (res && res.won ? lost : 1);
    out.n += w;
    if (out.with && g.l) {
      const o = out.with[g.l] ||= {n: 0};
      o.n += w;
      for (const id of g.b) add(o, id, w);
    }
    add(out.leads, g.l, g.l ? w : 0);
    for (const id of g.b) add(out.brought, id, w);
  });
  // the older games, known only as sums: the entry's counts less the recent games'
  const older = entry.n - recent.length;
  if (other !== undefined) decay = other;
  if (older > 0) {
    const mass = decay ** recent.length * (decay < 1 ? (1 - decay ** older) / (1 - decay) : older) / older;
    const less = (o, k, c) => c - recent.filter(g => o === 'l' ? g.l === k : g.b.includes(k)).length;
    out.n += mass * older;
    for (const [k, c] of Object.entries(entry.leads)) add(out.leads, k, mass * Math.max(0, less('l', k, c)));
    for (const [k, c] of Object.entries(entry.brought)) add(out.brought, k, mass * Math.max(0, less('b', k, c)));
  }
  return out;
}

/**
 * Which Pokémon wait in the back, from the entry's earlier games: every way to fill the places still unseen, with its
 * chance. `ids` are their six (baseId, preview order), `leads` the indexes they led with, `seen` those shown so far.
 * A game with these leads counts fully, with one of them 0.15, with neither 0.05; 0.93 for each game since, and 8 times
 * as much if we had the team we have now (`ourSix`). On top, one game's weight of how often each was brought at all.
 * Fitted on the first half of 6,725 ladder games whose four were all seen (docs/ENGINE.md, Dec 22).
 * [[[index, ...], chance], ...], likeliest first; null when nothing is left to guess or remembered.
 */
function backs(entry, ids, leads, seen, ourSix, {decay = 0.93, same = 8, one = 0.15, none = 0.05, base = 1} = {}) {
  const left = 4 - seen.length;
  if (!entry || !entry.n || leads.length !== 2 || ids.length !== 6 || left < 1 || left > 2 || !leads.every(i => seen.includes(i))) return null;
  const rest = ids.map((_, i) => i).filter(i => !leads.includes(i));
  // how often each was brought, shrunk toward 4 of 6, as the chance of each pair drawn one after the other
  const w = i => ((entry.brought[ids[i]] || 0) + 4 / 3) / (entry.n + 2);
  const tot = rest.reduce((a, i) => a + w(i), 0);
  const pairs = [];
  rest.forEach((i, k) => rest.slice(k + 1).forEach(j => pairs.push({
    p: [i, j], ids: [ids[i], ids[j]], c: 0, b: w(i) / tot * w(j) / (tot - w(i)) + w(j) / tot * w(i) / (tot - w(j))})));
  const lead = leads.map(i => ids[i]);
  const recent = lastOf(entry);
  recent.forEach((g, k) => {
    const theirs = String(g.l || '').split('+');
    if (theirs.length !== 2) return;
    const both = theirs.filter(x => lead.includes(x)).length;
    const wt = decay ** (recent.length - 1 - k) * (g.us && g.us === ourSix ? same : 1) * (both === 2 ? 1 : both ? one : none);
    const had = g.b.filter(x => !lead.includes(x));   // the others it showed then: up to two fit a pair, more hold it
    if (!had.length) return;
    const fits = pairs.filter(x => had.every(y => x.ids.includes(y)) || (both < 2 && x.ids.every(y => had.includes(y))));
    const sum = fits.reduce((a, x) => a + x.b, 0);
    for (const x of fits) x.c += wt * x.b / sum;
  });
  const out = pairs.filter(x => seen.every(i => leads.includes(i) || x.p.includes(i)))
    .map(x => [x.p.filter(i => !seen.includes(i)), x.c + base * x.b]);
  const all = out.reduce((a, x) => a + x[1], 0);
  return all > 0 ? out.map(([p, c]) => [p, +(c / all).toFixed(4)]).sort((a, b) => b[1] - a[1]) : null;
}

/** An entry's `ours`, only those of the engine `by` if given: engines can share a memory (what the opponent did is the same
 * for all), but how a plan went says less about another engine's play. Games that don't say whose they are count. */
const byUs = (entry, by) => ((entry && entry.ours) || []).filter(g => !by || !g.by || g.by === by);
/** The engine that played a ladder game, from its version: "tyranitar-1.9" -> "tyranitar", a bare number Dragonite's. */
const engineOf = version => (/^([a-z]+)-/.exec(String(version || '')) || [0, 'dragonite'])[1];

/**
 * How our own plans did in the entry's last LAST games with the team we have now (`ours`: our preview, baseId, in its
 * order), for the engine (`ownResults` in the state, `preview::OwnResults`): [[leads, brought, won 1 | 0], ...] as indexes
 * of `ours`, oldest first. An entry written before `ours` kept our six takes it from `recent`, whose games are its last.
 */
function ownResults(entry, ours, by) {
  const at = new Map(ours.map((id, i) => [id, i]));
  const six = sixKey(ours);
  const all = byUs(entry, by), recent = (entry && entry.recent) || [];
  const idx = ids => ids.map(x => at.get(baseId(x)));
  return all.map((g, i) => ({g, us: g.us || (by ? '' : (recent[recent.length - all.length + i] || {}).us)}))
    .filter(x => x.us === six && x.g.leads.length === 2)
    .map(({g}) => [idx(g.leads), idx([...new Set([...g.leads, ...g.brought])]), g.won ? 1 : 0])
    .filter(g => [...g[0], ...g[1]].every(i => i !== undefined)).slice(-LAST);
}

/**
 * Our own turn 1s in the entry's last LAST games with the team we have now (`ourSix`, sixKey), and how those games ended,
 * for the engine (`ownOpenings` in the state, `human::OwnOpenings`); `four`: the four we have now. Null if none.
 */
function ownOpenings(entry, ourSix, four, by) {
  const games = byUs(entry, by).filter(g => g.us === ourSix && g.a && g.a.length && g.ol && g.tl).slice(-LAST)
    .map(g => ({l: g.ol, b: g.tl, f: g.brought, a: g.a, w: g.won ? 1 : 0}));
  return games.length ? {four, games} : null;
}

class OppMemory {
  constructor(file) {
    this.file = file;
    this.data = {};
    this.mtime = 0;
    this.reload();
  }

  reload() {
    if (!this.file || !fs.existsSync(this.file)) return;
    const mt = fs.statSync(this.file).mtimeMs;
    if (mt === this.mtime) return;
    try { this.data = JSON.parse(fs.readFileSync(this.file, 'utf8')); this.mtime = mt; } catch { /* keep the last good copy */ }
  }

  save() {
    if (!this.file) return;
    const tmp = `${this.file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
    this.mtime = fs.statSync(this.file).mtimeMs;
  }

  /** Runs f with the file to itself: several bots can share a memory. A lock left behind by a bot that died is taken over. */
  alone(f) {
    if (!this.file) return f();
    const lock = this.file + '.lock';
    for (let i = 0; ; i++) {
      try { fs.mkdirSync(lock); break; } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        let age = 0;
        try { age = Date.now() - fs.statSync(lock).mtimeMs; } catch { continue; }
        if (age > 15000) { try { fs.rmdirSync(lock); } catch { /* another was faster */ } continue; }
        Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 10 + i % 7);
      }
    }
    try { return f(); } finally { try { fs.rmdirSync(lock); } catch { /* taken over */ } }
  }

  lookup(name, preview) {
    this.reload();
    return this.data[keyOf(name, preview)] || null;
  }

  /** Adds one game: facts from factsFromLog, ours {leads, brought, preview}, won (bool), by: the engine that played, room: its room. */
  record(...game) {
    this.alone(() => { this.mtime = 0; this.reload(); this.add(...game); this.save(); });
  }

  /** Whether a game is in it already, by its room; one older than all of a full `recent` counts as in it. */
  has(name, facts, room) {
    const e = facts && this.data[keyOf(name, facts.preview)], recent = e && e.recent || [];
    if (!room || !recent.length) return false;
    const r = roomId(room);
    return recent.some(g => g.r === r) || recent.length >= RECENT && +recent[0].r > +r;
  }

  add(name, facts, ours, won, belief, by, room) {
    if (!facts || !facts.preview.length || this.has(name, facts, room)) return;
    const k = keyOf(name, facts.preview);
    const e = this.data[k] ||= {n: 0, w: 0, sets: {}, brought: {}, leads: {}, ours: []};
    e.n++;
    if (won) e.w++;
    for (const id of facts.brought) e.brought[id] = (e.brought[id] || 0) + 1;
    const pair = facts.leads.length === 2 ? [...facts.leads].sort().join('+') : '';
    const g = {l: pair, b: [...facts.brought], us: ours && ours.preview ? sixKey(ours.preview) : '', ...(room ? {r: roomId(room)} : {})};
    if (facts.opening && facts.opening.length && facts.dexLeads.length === 2 && ours && ours.dexLeads && ours.dexLeads.length === 2) {
      Object.assign(g, {tl: facts.dexLeads, ol: ours.dexLeads, t1: facts.opening, t2: facts.turn2});
    }
    if (facts.habits && Object.keys(facts.habits).length) g.h = facts.habits;
    const recent = e.recent ||= [];
    let at = recent.length;   // another bot's game may come in late
    while (at && +recent[at - 1].r > +g.r) at--;
    recent.splice(at, 0, g);
    if (e.recent.length > RECENT) e.recent = e.recent.slice(-RECENT);
    if (pair) {
      const lk = pair;
      e.leads[lk] = (e.leads[lk] || 0) + 1;
    }
    for (const [id, s] of Object.entries(facts.sets)) {
      const o = e.sets[id] ||= {item: null, ability: null, mega: null, moves: []};
      if (s.item) o.item = s.item;
      if (s.ability) o.ability = s.ability;
      if (s.mega) o.mega = s.mega;
      for (const mv of s.moves) if (!o.moves.includes(mv)) o.moves.push(mv);
      if (o.moves.length > 4) o.moves = o.moves.slice(-4);   // a changed set: keep the latest four
    }
    for (const [id, ev] of Object.entries(facts.evidence || {})) if (e.sets[id]) e.sets[id].ev = ev;
    if (ours) {
      const o = {leads: ours.leads || [], brought: ours.brought || [], won: !!won, us: g.us, ...(by ? {by} : {})};
      if (ours.opening && ours.opening.length && (ours.dexLeads || []).length === 2 && (facts.dexLeads || []).length === 2) {
        Object.assign(o, {ol: ours.dexLeads, tl: facts.dexLeads, a: ours.opening});
      }
      e.ours.push(o);
    }
    if (typeof belief === 'number') e.belief = belief;   // the adaptive prior's belief at the game's end
  }
}

/**
 * Corrects a memory written before the fix of Dec 25, 2026: items the opponent only got during a game, mostly from
 * us by a Trick, stored as its own. `games`: the ladder's game files ({side, opponent, log}), oldest first. An item
 * that is such a one becomes the last one the games show it really came with, or unknown. Returns what changed.
 */
function fixSwapped(mem, games) {
  const swapped = new Map(), real = new Map();   // "key|species" -> items got in a game; -> the last one it came with
  for (const g of games) {
    if (!g.log || !g.side) continue;
    const foe = g.side === 'p1' ? 'p2' : 'p1';
    const lines = Array.isArray(g.log) ? g.log : String(g.log).split('\n');
    const facts = factsFromLog(lines, foe);
    if (!facts || !facts.preview.length) continue;
    const k = keyOf(g.opponent || '', facts.preview);
    if (!mem.data[k]) continue;
    for (const [id, s] of Object.entries(facts.sets)) {
      if (s.item) real.set(`${k}|${id}`, s.item);
    }
    if (!lines.some(l => l.startsWith('|-item|') && l.includes('|[from] '))) continue;
    const t = new Tracker({});
    for (const l of lines) t.feed(l);
    for (const m of t.sides[foe].mons) {
      const last = m.itemKnown && (m.item || m.lostItem);
      if (!last || last === m.firstItem) continue;
      const at = `${k}|${baseId(m.baseSpecies || m.species)}`;
      if (!swapped.has(at)) swapped.set(at, new Set());
      swapped.get(at).add(last);
    }
  }
  const out = [];
  for (const [at, items] of swapped) {
    const cut = at.lastIndexOf('|'), id = at.slice(cut + 1), e = mem.data[at.slice(0, cut)];
    const set = e.sets[id], now = real.get(at) || null;
    if (!set || !items.has(set.item) || set.item === now) continue;
    out.push({six: at.slice(at.indexOf('|') + 1, cut), games: e.n, species: id, was: set.item, now});
    set.item = now;
  }
  return out;
}

/** The entry a game file's game belongs to, from the lines before the first turn. */
function pairing(g) {
  const lines = Array.isArray(g.log) ? g.log : String(g.log).split('\n');
  const foe = g.side === 'p1' ? 'p2' : 'p1';
  const preview = lines.filter(l => l.startsWith(`|poke|${foe}|`)).map(l => l.split('|')[3].split(',')[0]);
  return keyOf(g.opponent || '', preview.slice(0, 6));
}

function main() {
  const args = process.argv.slice(2);
  if (args[0] === 'fix-items' && args[1]) {   // fix-items MEMORY.json GAME.json|DIR...: corrects the file in place
    const files = args.slice(2).filter(f => f !== '--dry').flatMap(f => fs.statSync(f).isDirectory()
      ? fs.readdirSync(f).filter(x => x.endsWith('.json')).sort().map(x => path.join(f, x)) : [f]);
    const mem = new OppMemory(args[1]);
    const games = (function* () { for (const f of files) yield JSON.parse(fs.readFileSync(f, 'utf8')); })();
    const out = fixSwapped(mem, games);
    if (out.length && !args.includes('--dry')) mem.save();
    for (const x of out) console.log(JSON.stringify(x));
    return;
  }
  const old = args.find(a => a.startsWith('--belief='));
  const pastes = args.find(a => a.startsWith('--teams='));
  const [cmd, out, ...paths] = args.filter(a => a !== old && a !== pastes);
  if (cmd !== 'build' || !out) {
    console.error('usage: node harness/opp_memory.js build OUT.json GAME.json|DIR... [--teams=FILE|DIR,...]');
    process.exit(2);
  }
  const number = f => +(/(\d+)\.json$/.exec(f) || [])[1] || 0;   // Showdown's room numbers follow time
  const files = paths.flatMap(f => fs.statSync(f).isDirectory()
    ? fs.readdirSync(f).filter(x => x.endsWith('.json')).sort((a, b) => number(a) - number(b)).map(x => path.join(f, x)) : [f]);
  const mem = new OppMemory(out);
  const teams = new Map(), unknown = new Map();   // (the site drops the "Stockvish/" of a team's name)
  const plain = name => String(name || '').replace(/^Stockvish\//, '');
  if (pastes) for (const p of pastes.slice(8).split(',')) for (const t of require('./lib/teams').loadTeams(p)) teams.set(plain(t.name), t.sets);
  const {Inference} = pastes ? require('./infer') : {};
  const book = pastes ? require('./team_prior').teamBook() : null;
  const later = new Map();   // pairing -> games still to come, for the last 30
  if (pastes) {
    for (const f of files) {
      const g = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (g.log && g.side) { const k = pairing(g); later.set(k, (later.get(k) || 0) + 1); }
    }
  }
  let n = 0, read = 0;
  const games = [];
  for (const f of files) {
    const g = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!g.log || !g.side) continue;
    const foe = g.side === 'p1' ? 'p2' : 'p1';
    const lines = Array.isArray(g.log) ? g.log : String(g.log).split('\n');
    const facts = factsFromLog(lines, foe);
    const mine = factsFromLog(lines, g.side);
    if (mem.has(g.opponent || '', facts, g.room)) { if (pastes) later.set(pairing(g), later.get(pairing(g)) - 1); continue; }
    const k = pastes && pairing(g), team = teams.get(plain(g.teamName));
    if (pastes && !team) unknown.set(plain(g.teamName), (unknown.get(plain(g.teamName)) || 0) + 1);
    if (pastes) later.set(k, later.get(k) - 1);
    if (team && facts && later.get(k) < 30 && (later.get(k) > 0 || mem.data[k])) {   // (a team met once: not worth it)
      const inf = new Inference({side: g.side, team, memory: mem.data[k] || null, book});
      inf.feedAll(lines);
      facts.evidence = inf.evidence();
      read++;
    }
    const game = [g.opponent || '', facts, mine, g.result === 'win', undefined, engineOf(g.version), g.room];
    mem.add(...game);
    games.push(game);
    n++;
  }
  // a bot may have written to the file meanwhile
  mem.alone(() => {
    if (fs.existsSync(out)) {
      mem.mtime = 0;
      mem.reload();
      for (const game of games) mem.add(...game);
    }
    if (old) beliefs();
    mem.save();
  });
  function beliefs() {
    const was = JSON.parse(fs.readFileSync(old.slice(9), 'utf8'));
    for (const [k, e] of Object.entries(mem.data)) if (was[k] && typeof was[k].belief === 'number') e.belief = was[k].belief;
  }
  console.error(`${n} games${pastes ? ` (${read} read for what they say of sets)` : ''}, ${Object.keys(mem.data).length} opponents with their teams`);
  for (const [name, k] of unknown) console.error(`  no team "${name}" in --teams: its ${k} games say nothing of sets`);
}

if (require.main === module) main();

module.exports = {OppMemory, factsFromLog, keyOf, baseId, sixKey, weighted, openingFromLog, openings, turnFromLog, habits, backs, ownResults, ownOpenings, dexId, engineOf, fixSwapped};
