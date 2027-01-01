#!/usr/bin/env node
'use strict';
// showdown.js ENGINE GAMES SEED: is what we read off a real Showdown log about the opponent's choice ever wrong? Random legal play with the development and the wide tournament teams (TEAMS), both true choices kept;
// `read` sees only the log lines of the turn and the board before it. SHOWDOWN_DIR must be set. Prints counts and every wrong reading.
const path = require('path'); const E = process.argv[2], GAMES = +process.argv[3], SEED = process.argv[4] || '1';
const toID = s => ('' + (s || '')).toLowerCase().replace(/[^a-z0-9]+/g, '');
const base = s => toID(s.split('-')[0]);
/** The rule of reader.rs `shown`. foe: 'p1' or 'p2'; was: before the turn, per side [{name, ability} or null] x 2, and `team`, the same for all of a side. Per place: null (nobody there), {stayed: it isn't known what it would have done, only that it didn't switch}, {move, aim} (aim null: not sure), {to}; Mega apart. */
function read(lines, foe, was) {
  const me = foe === 'p1' ? 'p2' : 'p1', f = lines.map(l => l.split('|')), own = x => !x.slice(4).some(y => /^\[from\]/.test(y)), moved = x => x[1] === 'move' && own(x);
  // who of a side stood there or came in this turn; some abilities draw a move to their owner or take it out of reach
  const there = d => [...was[d], ...f.filter(x => ['switch', 'drag'].includes(x[1]) && x[2].startsWith(d)).map(x => was.team[d].find(m => base(m.name) === base(x[3].split(',')[0])))].filter(Boolean), has = (d, l) => there(d).some(m => l.includes(toID(m.ability)));
  const bend = f.some(x => moved(x) && x[2].startsWith(me) && ['Follow Me', 'Rage Powder', 'Ally Switch', 'Spotlight'].includes(x[3])) || has(me, ['lightningrod', 'stormdrain', 'commander']), drawn = has(foe, ['lightningrod', 'stormdrain']);
  const first = f.findIndex(x => x[1] === 'move' || x[1] === 'cant'), swapped = f.some(x => x[1] === 'move' && x[2].startsWith(foe) && x[3] === 'Ally Switch');
  // a Zoroark in disguise is never read, so nothing is read of a team that has one
  const mask = was.team[foe].some(m => base(m.name) === 'zoroark');
  return was[foe].map((m, q) => { if (!m) return null; if (mask) return {stayed: true, mask, mega: null}; const slot = foe + 'ab'[q], here = x => (x[2] || '').startsWith(slot);
    const sw = f.findIndex((x, i) => x[1] === 'switch' && here(x) && (first < 0 || i < first)); if (sw >= 0) return {to: base(f[sw][3].split(',')[0]), mega: false};
    const mega = f.some(x => here(x) && /ability: Commander/.test(x[3] || '')) ? null : f.some(x => x[1] === '-mega' && here(x)), at = f.findIndex(x => moved(x) && here(x)); if (at < 0 || swapped) return {stayed: true, mega};
    // somebody may have made it use another move than it chose
    if (f.slice(0, at).some(x => x[1] === 'move' && ['Encore', 'Instruct'].includes(x[3]))) return {stayed: true, mega};
    const t = /^(p[12])([ab])/.exec(f[at][4] || ''); let aim = null;
    if (t && t[1] === foe) aim = drawn || t[2] === 'ab'[q] ? null : -('ab'.indexOf(t[2]) + 1);
    else if (t && !bend && !drawn && was[me].every(z => z) && !['Dragon Darts', 'Expanding Force', 'Curse'].includes(f[at][3]) && !f[at].some(x => x.startsWith('[spread]')) && !f.slice(0, at).some(x => x[1] === 'faint' && x[2].startsWith(me))) aim = 'ab'.indexOf(t[2]) + 1;
    return {move: toID(f[at][3]), aim, mega}; });
}
module.exports = {read};
if (require.main !== module) return;
const {Battle, PRNG, FORMAT, dex} = require(path.resolve(E, 'harness/lib/sd.js')); const {loadTeams} = require(path.resolve(E, 'harness/lib/teams.js')); const {rng, hashSeed} = require(path.resolve(E, 'harness/lib/stats.js'));
const teams = loadTeams(process.env.TEAMS); const n = {games: 0, turns: 0, places: 0, full: 0, aimless: 0, stayed: 0, switches: 0, replies: 0, 'replies full': 0, 'replies part': 0, 'replies nothing': 0, 'wrong move': 0, 'wrong aim': 0, 'wrong switch': 0, 'wrong mega': 0}; const show = [], why = {};
for (let g = 0; g < GAMES; g++) { const r = rng(hashSeed(`${SEED}:${g}`)), a = teams[r.int(teams.length)], b = teams[r.int(teams.length)];
  const z = new Battle({formatid: FORMAT, seed: [1, 2, 3, 4].map(() => r.int(65536)).join(',') && PRNG.generateSeed ? `sodium,${[...Array(64)].map(() => '0123456789abcdef'[r.int(16)]).join('')}` : undefined, p1: {name: 'A', team: a.sets}, p2: {name: 'B', team: b.sets}});
  for (const s of z.sides) { const o = [1, 2, 3, 4, 5, 6].sort(() => r.int(2) - .5).slice(0, 4); z.choose(s.id, `team ${o.join('')}`) || z.choose(s.id, 'default'); }
  let guard = 0; while (!z.ended && guard++ < 200) {
    const turn = z.requestState === 'move', was = {}; for (const s of z.sides) was[s.id] = s.active.map(p => p && !p.fainted ? {name: p.species.name, ability: p.ability} : null);
    was.team = Object.fromEntries(z.sides.map(s => [s.id, s.pokemon.map(p => ({name: p.species.name, ability: p.ability}))])); const from = z.log.length, said = {};
    for (const s of z.sides) { const q = s.activeRequest; if (!q || q.wait) continue; let ok = false;
      for (let k = 0; k < 60 && !ok; k++) { let mg = false; const used = []; const c = s.active.map((p, i) => {
          const back = s.pokemon.map((m, j) => j).filter(j => j > 1 && !s.pokemon[j].fainted && !used.includes(j));
          if (q.forceSwitch) { if (!q.forceSwitch[i] || !back.length) return 'pass'; const j = back[r.int(back.length)]; used.push(j); return `switch ${j + 1}`; }
          if (!p || p.fainted) return 'pass'; const x = q.active[i];
          if (!x.trapped && back.length && r.int(6) === 0) { const j = back[r.int(back.length)]; used.push(j); return `switch ${j + 1}`; }
          const m = x.moves.map((m, j) => [m, j]).filter(m => !m[0].disabled); if (!m.length) return 'move 1'; const [mv, j] = m[r.int(m.length)]; let t = '';
          if (['normal', 'any', 'adjacentFoe'].includes(mv.target)) t = ' ' + (r.int(8) === 0 && mv.target !== 'adjacentFoe' ? -(2 - i) : 1 + r.int(2)); else if (mv.target === 'adjacentAlly') t = ' ' + -(2 - i); else if (mv.target === 'adjacentAllyOrSelf') t = ' ' + -(1 + r.int(2));
          const w = !mg && (x.canMegaEvo || x.canMegaEvoX || x.canMegaEvoY) && r.int(2); if (w) mg = true; return `move ${j + 1}${t}${w ? ' mega' : ''}`; });
        if (q.active) said[s.id] = c.map((y, i) => { const w = y.split(' '); if (w[0] === 'pass') return null; if (w[0] === 'switch') return {to: base(s.pokemon[w[1] - 1].species.name), mega: false}; const x = q.active[i].moves[w[1] - 1]; return {move: x ? toID(x.move) : 'struggle', aim: /^-?\d$/.test(w[2] || '') ? +w[2] : 0, mega: w.includes('mega'), lone: q.active[i].moves.length === 1}; });
        ok = s.choose(c.join(', ')); }
      if (!ok) { s.autoChoose(); delete said[s.id]; } }
    z.commitChoices ? z.commitChoices() : z.commitDecisions(); if (!turn) continue; n.turns++;
    let end = z.log.length; const lines = z.log.slice(from, end);
    for (const s of z.sides) { const t = said[s.id]; if (!t) continue; const x = read(lines, s.id, was); let un = 0, part = 0, live = 0;
      x.forEach((y, q) => { const c = t[q]; if (!y || !c) return; if (y.mask) { n.masked = (n.masked || 0) + 1; live++; un++; return; } n.places++; live++; let bad = null;
        if (y.mega !== null && y.mega !== c.mega) bad = 'wrong mega'; if (y.to) { n.switches++; if (c.to !== y.to) bad = 'wrong switch'; } else if (y.stayed) { n.stayed++; un++; if (c.to) bad = 'wrong switch'; } else if (c.move !== y.move) { bad = 'wrong move'; } else if (c.aim && y.aim !== null && c.aim !== y.aim) bad = 'wrong aim'; else if (c.aim && y.aim === null) { n.aimless++; part++; } else n.full++;
        if (bad) { n[bad]++; const k = `${bad}: ${c.move || 'switch'} read as ${y.move || y.to || 'stayed'}`; why[k] = (why[k] || 0) + 1; if (show.length < +(process.env.SHOW || 12)) show.push({bad, c, y, side: s.id, q, was, lines: lines.filter(l => /^\|(move|switch|cant|faint|-mega|drag|swap|-activate|-singleturn)/.test(l))}); } });
      if (live) { n.replies++; n[un === live ? 'replies nothing' : un || part ? 'replies part' : 'replies full']++; } } }
  n.games++; }
console.log(JSON.stringify(n)); console.log(why); for (const s of show) console.log(JSON.stringify(s));
