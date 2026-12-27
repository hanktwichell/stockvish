#!/usr/bin/env node
'use strict';
// The teams of a "ladder field" with their sets as all our games against them say, not only as they were shown.
//
//   node tools/logs/field_sheets.js FIELD_DIR OUT_DIR --ladder LADDER_DIR --teams FILE|DIR,... [--last 60] [--part I/N]
//
// FIELD_DIR is teambuilder/scripts/ladder-opponents.py's --field: a list a team, with its previews.json and weights.json. That
// script knows the items, moves and abilities that were seen; the rest it takes from usage, and every spread. But a Choice Scarf, a Life
// Orb that isn't there or a Speed investment show in the games too: in who moved first, in the damage, in what an item would have done.
// Here the harness's inference (harness/infer.js) reads our games against each team, its last --last ones with the player who
// brought it most, one after the other with a memory of the ones before (harness/opp_memory.js), as the ladder's players do; OUT_DIR gets each
// team's likeliest sets after the last. A team none of our games can be read for is copied as it is.
// LADDER_DIR holds games.json, games/ and logs/ (origin/main's ladder/). --teams: pastes with our own teams' sets, which the damage and the
// turn orders are read against: for each of ours, the paste with its six whose moves, items and Megas agree best with what it showed.
// --part 0/4: every fourth team, to share the work out. Stdout: what changed.
const fs = require('fs');
const path = require('path');
const {OppMemory, factsFromLog, baseId, sixKey} = require('../../harness/opp_memory');
const {Inference} = require('../../harness/infer');
const {teamBook} = require('../../harness/team_prior');
const {parseTeamsText} = require('../../harness/lib/teams');
const {dex, toID} = require('../../harness/lib/sd');

// (a list's '#' lines are comments, which the paste reader would take for a Pokémon)
const loadTeams = f => parseTeamsText(fs.readFileSync(f, 'utf8').split('\n').filter(l => !l.startsWith('#')).join('\n'));

const STAT = [['hp', 'HP'], ['atk', 'Atk'], ['def', 'Def'], ['spa', 'SpA'], ['spd', 'SpD'], ['spe', 'Spe']];

/** Our sets for a team of our games, by what its Pokémon showed in them ({species: {moves, item, mega}}); null without a paste of that six. */
function ourSets(pastes, six, shown) {
  let best = null, most = -Infinity;
  for (const t of pastes.get(six) || []) {
    let fit = 0;
    for (const s of t) {
      const o = shown[baseId(s.species)];
      if (!o) continue;
      const moves = s.moves.map(toID);
      for (const m of o.moves) fit += moves.includes(m) ? 1 : -3;
      if (o.item) fit += o.item === toID(s.item) ? 1 : -3;
    }
    if (fit > most) { most = fit; best = t; }
  }
  return best;
}

function paste(sets) {
  return sets.map(p => {
    const evs = STAT.filter(([k]) => p.sp[k]).map(([k, n]) => `${p.sp[k]} ${n}`).join(' / ');
    return `${dex.species.get(p.species).name} @ ${dex.items.get(p.item).name}\nAbility: ${dex.abilities.get(p.ability).name}\nLevel: 50\n` +
      `EVs: ${evs}\n${dex.natures.get(p.nature).name} Nature\n` + p.moves.map(m => `- ${dex.moves.get(m).name}\n`).join('');
  }).join('\n');
}

function main() {
  const args = process.argv.slice(2);
  const opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args.splice(i, 2)[1]; };
  const ladder = opt('--ladder'), teams = opt('--teams'), last = +opt('--last', '60'), [part, parts] = opt('--part', '0/1').split('/').map(Number);
  const [from, to] = args;
  if (!ladder || !teams || !to) { console.error('usage: node tools/logs/field_sheets.js FIELD_DIR OUT_DIR --ladder DIR --teams FILE|DIR,...'); process.exit(2); }
  fs.mkdirSync(to, {recursive: true});
  const pastes = new Map();
  const add = f => {
    if (fs.statSync(f).isDirectory()) { for (const x of fs.readdirSync(f)) add(path.join(f, x)); return; }
    if (!f.endsWith('.txt')) return;
    let list;
    try { list = loadTeams(f); } catch { return; }
    for (const t of list) if (t.sets && t.sets.length === 6) { const k = sixKey(t.sets.map(s => s.species)); pastes.set(k, [...(pastes.get(k) || []), t.sets]); }
  };
  teams.split(',').forEach(add);
  const index = JSON.parse(fs.readFileSync(path.join(ladder, 'games.json'), 'utf8')).games.filter(g => g.oppTeam && g.log).sort((a, b) => (a.date < b.date ? -1 : 1));
  const read = g => JSON.parse(fs.readFileSync(path.join(ladder, g.file.replace('replays/', 'games/').replace('.html', '.json')), 'utf8'));
  const book = teamBook(), ours = new Map(), missing = new Map();
  const setsOf = g => {   // our sets in a game, looked up once a team name
    if (ours.has(g.team)) return ours.get(g.team);
    const shown = {};
    let six = '';
    for (const x of index.filter(y => y.team === g.team).slice(-40)) {
      const u = read(x).us;
      six = sixKey(u.preview);
      for (const p of u.revealed) {
        const o = shown[baseId(p.species)] ||= {moves: new Set(), item: null};
        p.moves.forEach(m => o.moves.add(toID(m)));
        if (p.item) o.item = toID(p.item);
      }
    }
    ours.set(g.team, ourSets(pastes, six, shown));
    return ours.get(g.team);
  };
  const files = fs.readdirSync(from).filter(f => f.endsWith('.txt')).sort();
  if (!part) for (const f of ['previews.json', 'weights.json']) if (fs.existsSync(path.join(from, f))) fs.copyFileSync(path.join(from, f), path.join(to, f));
  files.forEach((file, at) => {
    if (at % parts !== part) return;
    const text = fs.readFileSync(path.join(from, file), 'utf8');
    const was = loadTeams(path.join(from, file))[0].sets, six = sixKey(was.map(s => s.species));
    const met = index.filter(g => sixKey(g.oppTeam) === six), by = {};
    for (const g of met) by[g.opp] = (by[g.opp] || 0) + 1;
    const who = Object.keys(by).sort((a, b) => by[b] - by[a])[0];
    const games = met.filter(g => g.opp === who).slice(-last), mem = new OppMemory(null);
    let n = 0, out = null;
    for (const g of games) {
      const team = setsOf(g);
      if (!team) { missing.set(g.team, (missing.get(g.team) || 0) + 1); continue; }
      const lines = fs.readFileSync(path.join(ladder, g.log), 'utf8').split('\n'), me = read(g).us.side, foe = me === 'p1' ? 'p2' : 'p1';
      const facts = factsFromLog(lines, foe);
      if (!facts || facts.preview.length !== 6) continue;
      const inf = new Inference({side: me, team, memory: mem.lookup('x', facts.preview), book, unmoved: true});
      inf.feedAll(lines);
      facts.evidence = inf.evidence();
      mem.record('x', facts, factsFromLog(lines, me), g.result === 'win');
      n++;
      out = {me, team, preview: facts.preview};
    }
    if (!out) { fs.writeFileSync(path.join(to, file), text); console.log(`${file}: as it was (no game of ours to read)`); return; }
    // the memory alone, at a preview: what the next game would start from
    const inf = new Inference({side: 'p1', team: out.team, memory: mem.lookup('x', out.preview), book});
    inf.feedAll(['|gametype|doubles', '|clearpoke', ...out.team.map(s => `|poke|p1|${s.species}, L50|`), ...out.preview.map(s => `|poke|p2|${s}, L50|`), '|teampreview|4']);
    const states = inf.forState(), items = new Set(), sets = [];
    // the surest item first, each with its likeliest set whose item nobody has yet (Item Clause)
    const roster = inf.tracker.sideRoster('p2');
    const sure = i => Math.max(0, ...Object.values(states[i].itemProbs || {})) + states[i].sets[0].w / 100;
    for (const i of roster.map((_, k) => k).sort((x, y) => sure(y) - sure(x))) {
      const s = {...(states[i].sets.find(x => x.item && !items.has(x.item)) || states[i].sets[0])}, base = dex.species.get(s.species);
      const before = was.find(x => baseId(x.species) === baseId(s.species));
      if (items.has(s.item) && before && before.item && !items.has(toID(before.item))) s.item = toID(before.item);   // every guess is taken: the list's own
      if (items.has(s.item)) console.log(`${file}: two ${s.item}`);
      items.add(s.item);
      sets[i] = {...s, species: base.isMega || base.battleOnly ? roster[i].preview.species.replace(/-\*$/, '') : s.species};
    }
    const head = text.split('\n').filter(l => /^(#|===)/.test(l));
    fs.writeFileSync(path.join(to, file), `${head[0]}\n# Sets as ${n} of our games with the player who brought it most say (engine/tools/logs/field_sheets.js)\n\n${paste(sets)}`);
    const old = new Map(was.map(s => [baseId(s.species), s]));
    const diff = sets.map(s => { const o = old.get(baseId(s.species)); return o && toID(o.item) !== toID(s.item) ? `${s.species} ${toID(o.item)}>${toID(s.item)}` : ''; }).filter(Boolean);
    console.log(`${file}: ${n} games; items changed: ${diff.join(', ') || 'none'}`);
  });
  for (const [t, k] of missing) console.log(`no paste for our "${t}": ${k} games not read`);
}

main();
