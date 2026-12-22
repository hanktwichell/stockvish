// What an opponent showed in earlier games against us, for the next game against the same player with the same team.
//
// On the ladder the same few players meet the bot again and again (ladder 1.1, Dec 20: 42 distinct teams in its
// first 88 games, one player 9 times). They know our team after one game; without memory we meet theirs fresh each
// time. The memory is keyed by the opponent's name and their six at team preview, and holds:
//   sets     per Pokémon (base species id): the item, ability, Mega and moves it revealed (moves merged over games)
//   brought  how often each Pokémon was brought, leads how often each pair led, n games, w our wins
//   belief   the adaptive prior's belief at the end of the last game (how much they play like the logged humans)
//   ours     our brought four (leads first) and the result, per game
//   recent   the last RECENT games, oldest first: {l: lead pair, b: brought, us: our six}, for `weighted`; and for
//            `openings` tl and ol: their leads and ours, t1: what each of their leads did on turn 1 (`openingFromLog`)
// The file is a JSON object; it holds player names, so it belongs with the ladder's local logs, never in the repo.
//
//   node harness/opp_memory.js build OUT.json GAME.json...   builds a memory from the ladder client's game files
//                                                            (each with {opponent, side, result, log}); with
//                                                            --belief=OLD.json, the beliefs of an earlier memory
//                                                            (the game files don't hold them)
const fs = require('fs');
const {Tracker} = require('./tracker');
const {toID} = require('./lib/sd');

const baseId = s => toID(String(s || '').replace(/-Mega(-[XYZ])?$/i, '').replace(/-\*$/, ''));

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
    const item = mon.itemKnown ? (mon.item || mon.lostItem || '') : null;
    sets[id] = {
      item: item || null,
      ability: mon.baseAbility || null,
      mega: mon.megaEvolved ? toID(mon.species) : null,
      moves: [...new Set(mon.moves)],
    };
  }
  return {preview, leads, brought: Object.keys(sets), sets, dexLeads: Object.keys(leadAt).sort().map(k => leadDex[k]).slice(0, 2),
    opening: openingFromLog(lines, foe)};
}

/** The species whose name or forme the engine's dex knows it by. */
const dexId = s => require('./state').baseSpeciesOf(String(s || '').replace(/-\*$/, ''));

/**
 * What each of `foe`'s leads did on turn 1: [[species, move id | "switch:SPECIES", whom the log says it was aimed at
 * (one of the other side's species, "own" for its own, "" unknown), 1 if it Mega Evolved], ...]. A Pokémon that didn't
 * act (flinched, KO'd first) isn't listed; moves another effect called don't count.
 */
function openingFromLog(lines, foe) {
  const at = {};   // position -> species
  const mega = {};
  const out = [];
  const done = new Set();
  let turn = 0;
  let moved = false;
  for (const l of lines) {
    const p = l.split('|');
    if (p[1] === 'turn') { turn = +p[2]; if (turn > 1) break; continue; }
    if (p[1] === 'upkeep') break;
    const m = /^(p[12])([ab]): /.exec(p[2] || '');
    if (!m) continue;
    const pos = m[1] + m[2];
    if (p[1] === 'switch' || p[1] === 'drag') {
      const sp = dexId(p[3].split(',')[0]);
      if (turn === 1 && p[1] === 'switch' && !moved && m[1] === foe && !done.has(pos) && at[pos] && at[pos] !== sp) {
        out.push([at[pos], `switch:${sp}`, '', 0]);
        done.add(pos);
      }
      at[pos] = sp;
    } else if (turn === 1 && p[1] === '-mega') mega[pos] = 1;
    else if (turn === 1 && (p[1] === 'move' || p[1] === 'cant')) {
      moved = true;
      if (m[1] !== foe || done.has(pos)) continue;
      if (p[1] === 'cant') { done.add(pos); continue; }
      if (p.slice(5).some(x => x.startsWith('[from]'))) continue;
      const t = /^(p[12])([ab]): /.exec(p[4] || '');
      const aim = !t ? '' : t[1] === foe ? 'own' : at[t[1] + t[2]] || '';
      out.push([at[pos], toID(p[3]), aim, mega[pos] || 0]);
      done.add(pos);
    }
  }
  return out;
}

/** The entry's earlier turn 1s as the engine reads them (`oppOpenings` in the state, `human::Openings`). */
function openings(entry) {
  return ((entry && entry.recent) || []).filter(g => g.t1 && g.t1.length && g.ol && g.tl)
    .map(g => ({l: g.tl, b: g.ol, a: g.t1}));
}

const RECENT = 60;
const sixKey = preview => [...preview].map(baseId).sort().join(',');

/**
 * An entry's previews with the latest games counting most: a game's weight is `decay` for each game since, times `same`
 * if we brought the team we bring now (`ourSix`, sixKey). Games from before `recent` was kept count as average ones of
 * their age. {n, leads, brought}, as the entry's own but for the weights.
 */
function weighted(entry, ourSix, {decay = 0.9, same = 4} = {}) {
  const out = {n: 0, leads: {}, brought: {}};
  const add = (o, k, w) => { if (w) o[k] = (o[k] || 0) + w; };
  const recent = entry.recent || [];
  recent.forEach((g, i) => {
    const w = decay ** (recent.length - 1 - i) * (g.us && g.us === ourSix ? same : 1);
    out.n += w;
    add(out.leads, g.l, g.l ? w : 0);
    for (const id of g.b) add(out.brought, id, w);
  });
  // the older games, known only as sums: the entry's counts less the recent games'
  const older = entry.n - recent.length;
  if (older > 0) {
    const mass = decay ** recent.length * (decay < 1 ? (1 - decay ** older) / (1 - decay) : older) / older;
    const less = (o, k, c) => c - recent.filter(g => o === 'l' ? g.l === k : g.b.includes(k)).length;
    out.n += mass * older;
    for (const [k, c] of Object.entries(entry.leads)) add(out.leads, k, mass * Math.max(0, less('l', k, c)));
    for (const [k, c] of Object.entries(entry.brought)) add(out.brought, k, mass * Math.max(0, less('b', k, c)));
  }
  return out;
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
    const tmp = this.file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.data));
    fs.renameSync(tmp, this.file);
    this.mtime = fs.statSync(this.file).mtimeMs;
  }

  lookup(name, preview) {
    this.reload();
    return this.data[keyOf(name, preview)] || null;
  }

  /** Adds one game: facts from factsFromLog, ours {leads, brought, preview}, won (bool). */
  record(name, facts, ours, won, belief) {
    if (!facts || !facts.preview.length) return;
    this.reload();
    const k = keyOf(name, facts.preview);
    const e = this.data[k] ||= {n: 0, w: 0, sets: {}, brought: {}, leads: {}, ours: []};
    e.n++;
    if (won) e.w++;
    for (const id of facts.brought) e.brought[id] = (e.brought[id] || 0) + 1;
    const pair = facts.leads.length === 2 ? [...facts.leads].sort().join('+') : '';
    const g = {l: pair, b: [...facts.brought], us: ours && ours.preview ? sixKey(ours.preview) : ''};
    if (facts.opening && facts.opening.length && facts.dexLeads.length === 2 && ours && ours.dexLeads && ours.dexLeads.length === 2) {
      Object.assign(g, {tl: facts.dexLeads, ol: ours.dexLeads, t1: facts.opening});
    }
    (e.recent ||= []).push(g);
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
    if (ours) e.ours.push({leads: ours.leads || [], brought: ours.brought || [], won: !!won});
    if (typeof belief === 'number') e.belief = belief;   // the adaptive prior's belief at the game's end
    this.save();
  }
}

function main() {
  const args = process.argv.slice(2);
  const old = args.find(a => a.startsWith('--belief='));
  const [cmd, out, ...files] = args.filter(a => a !== old);
  if (cmd !== 'build' || !out) {
    console.error('usage: node harness/opp_memory.js build OUT.json GAME.json...');
    process.exit(2);
  }
  const mem = new OppMemory(out);
  let n = 0;
  for (const f of files) {
    const g = JSON.parse(fs.readFileSync(f, 'utf8'));
    if (!g.log || !g.side) continue;
    const foe = g.side === 'p1' ? 'p2' : 'p1';
    const lines = Array.isArray(g.log) ? g.log : String(g.log).split('\n');
    const facts = factsFromLog(lines, foe);
    const mine = factsFromLog(lines, g.side);
    mem.record(g.opponent || '', facts, mine, g.result === 'win');
    n++;
  }
  if (old) {
    const was = JSON.parse(fs.readFileSync(old.slice(9), 'utf8'));
    for (const [k, e] of Object.entries(mem.data)) if (was[k] && typeof was[k].belief === 'number') e.belief = was[k].belief;
    mem.save();
  }
  console.error(`${n} games, ${Object.keys(mem.data).length} opponents with their teams`);
}

if (require.main === module) main();

module.exports = {OppMemory, factsFromLog, keyOf, baseId, sixKey, weighted, openingFromLog, openings};
