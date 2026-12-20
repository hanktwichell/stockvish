// What an opponent showed in earlier games against us, for the next game against the same player with the same team.
//
// On the ladder the same few players meet the bot again and again (ladder 1.1, Dec 20: 42 distinct teams in its
// first 88 games, one player 9 times). They know our team after one game; without memory we meet theirs fresh each
// time. The memory is keyed by the opponent's name and their six at team preview, and holds:
//   sets     per Pokémon (base species id): the item, ability, Mega and moves it revealed (moves merged over games)
//   brought  how often each Pokémon was brought, leads how often each pair led, n games, w our wins
//   belief   the adaptive prior's belief at the end of the last game (how much they play like the logged humans)
//   ours     our brought four (leads first) and the result, per game
// The file is a JSON object; it holds player names, so it belongs with the ladder's local logs, never in the repo.
//
//   node harness/opp_memory.js build OUT.json GAME.json...   builds a memory from the ladder client's game files
//                                                            (each with {opponent, side, result, log})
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
  const leadAt = {};   // position letter -> species (a log may hold a switch line twice: |split| copies)
  let turn = 0;
  for (const l of lines) {
    t.feed(l);
    if (/^\|turn\|/.test(l)) turn = +l.split('|')[2];
    const m = turn === 0 && /^\|(switch|drag)\|(p[12])([a-d]): /.exec(l);
    if (m && m[2] === foe && !leadAt[m[3]]) leadAt[m[3]] = baseId(l.split('|')[3].split(',')[0]);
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
  return {preview, leads, brought: Object.keys(sets), sets};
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

  /** Adds one game: facts from factsFromLog, ours {leads, brought}, won (bool). */
  record(name, facts, ours, won, belief) {
    if (!facts || !facts.preview.length) return;
    this.reload();
    const k = keyOf(name, facts.preview);
    const e = this.data[k] ||= {n: 0, w: 0, sets: {}, brought: {}, leads: {}, ours: []};
    e.n++;
    if (won) e.w++;
    for (const id of facts.brought) e.brought[id] = (e.brought[id] || 0) + 1;
    if (facts.leads.length === 2) {
      const lk = [...facts.leads].sort().join('+');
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
  const [cmd, out, ...files] = process.argv.slice(2);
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
    mem.record(g.opponent || '', facts, mine && {leads: mine.leads, brought: mine.brought}, g.result === 'win');
    n++;
  }
  console.error(`${n} games, ${Object.keys(mem.data).length} opponents with their teams`);
}

if (require.main === module) main();

module.exports = {OppMemory, factsFromLog, keyOf, baseId};
