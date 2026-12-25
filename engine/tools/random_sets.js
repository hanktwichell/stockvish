#!/usr/bin/env node
'use strict';
// The sets a Random Doubles team can have, sampled from Showdown's own generator: data/random_doubles.json, read by
// harness/random_sets.js. A Pokémon's level tells which of its entries it is (a Mega's differs from its base form's).
//
//   node tools/random_sets.js [--teams 60000] [--out data/random_doubles.json] [--seed 4] [--paste FILE --pastes 400]
//
// {"format", "generator" (a hash of Showdown's), "teams", "mons": {"<species>|<level>": {"n": times drawn, "mega": 0|1, "sets": [[count, item, ability, [moves],
// [stat points, hp to spe]], ...]}}}; sets drawn once in a table's worth of samples are kept only where the entry is rare.
// --paste also writes whole teams in the paste format, for the simulator's own games (`vgen`, `arena`).
const fs = require('fs');
const path = require('path');
const {Teams, Dex, toID} = require('../harness/lib/sd');
const {generatorId} = require('../harness/random_sets');

const FORMAT = 'gen9championsrandomdoublesbattle';
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args[i + 1]; };
const N = +opt('teams', 60000);
const out = opt('out', path.join(__dirname, '..', 'data', 'random_doubles.json'));
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const dex = Dex.forFormat(FORMAT);

const gen = Teams.getGenerator(FORMAT, [1, 2, 3, +opt('seed', 4)]);
const mons = new Map();
const pastes = [];
for (let t = 0; t < N; t++) {
  const team = gen.getTeam();
  if (pastes.length < +opt('pastes', 0)) pastes.push(team);
  for (const s of team) {
    const sp = dex.species.get(s.species);
    const id = toID(sp.isCosmeticForme ? sp.baseSpecies : sp.name);
    const key = `${id}|${s.level}`;
    if (!mons.has(key)) mons.set(key, {n: 0, mega: 0, sets: new Map()});
    const m = mons.get(key);
    m.n++;
    if (dex.items.get(s.item).megaStone) m.mega = 1;
    const set = [toID(s.item), toID(s.ability), s.moves.map(toID).sort(), STATS.map(k => s.evs[k])];
    const k = JSON.stringify(set);
    m.sets.set(k, (m.sets.get(k) || 0) + 1);
  }
}
const table = {};
let sets = 0;
for (const [key, m] of [...mons].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const list = [...m.sets].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
  const kept = list.filter(([, c], i) => i < 12 || c > 1 && c * 1000 >= m.n);
  sets += kept.length;
  table[key] = {n: m.n, mega: m.mega, sets: kept.map(([k, c]) => [c, ...JSON.parse(k)])};
}
const lines = Object.entries(table).map(([k, v]) => `${JSON.stringify(k)}:${JSON.stringify(v)}`);
fs.writeFileSync(out, `{"format":"${FORMAT}","generator":"${generatorId()}","teams":${N},"mons":{\n${lines.join(',\n')}\n}}\n`);
if (opt('paste')) {
  // one block a team, as teams/*.txt have them; the level says how the stats are made (src/team.rs)
  fs.writeFileSync(opt('paste'), pastes.map((t, i) => `=== [${FORMAT}] random ${i + 1} ===\n\n` + t.map(s => {
    const sp = dex.species.get(s.species);
    const name = sp.isCosmeticForme ? sp.baseSpecies : sp.name;
    const evs = STATS.map((k, j) => s.evs[k] ? `${s.evs[k]} ${['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'][j]}` : '').filter(Boolean);
    return `${name}${s.gender === 'M' || s.gender === 'F' ? ` (${s.gender})` : ''}${s.item ? ` @ ${s.item}` : ''}\nAbility: ${s.ability}\nLevel: ${s.level}\n` +
      `EVs: ${evs.join(' / ')}\nSerious Nature\n${s.moves.map(m => `- ${dex.moves.get(m).name}`).join('\n')}\n`;
  }).join('\n')).join('\n'));
}
console.log(`${N} teams, ${mons.size} species and levels, ${sets} sets, ${fs.statSync(out).size} bytes`);
