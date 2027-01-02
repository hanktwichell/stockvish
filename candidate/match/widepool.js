#!/usr/bin/env node
'use strict';
// widepool.js ENGINE OUT [N]: tournament teams (all of them, or N) for the search for faults (pairs.sh, job cleanh), out of ENGINE/data/teams_md.json, the store every engine's closed sheets already read. Never for a match that measures strength.
// With N: first the teams that bring in what no earlier one had (a Pokémon with a move, an item or an ability), then others drawn by a fixed seed. Stat points aren't in the store: 32 in the stronger attack, 32 in Speed (HP when the nature slows it), 2 in the other.
// Only teams Showdown's validator accepts, one for each six. The same input gives the same file; pairs.sh checks its sha256.
const fs = require('fs'), path = require('path'), [E, OUT, N = 1e9] = process.argv.slice(2);
const at = f => require(path.join(path.resolve(E), 'harness', f)), {dex} = at('lib/sd'), {validate, exportTeam} = at('lib/teams'), {rng, hashSeed} = at('lib/stats');
const d = JSON.parse(fs.readFileSync(path.join(E, 'data/teams_md.json'), 'utf8')), r = rng(hashSeed('widepool'));
const slow = new Set(['brave', 'quiet', 'relaxed', 'sassy']);
const sets = d.sets.map(([p, i, a, n, ...m]) => {
  const s = dex.species.get(d.pokemon[p]), nature = dex.natures.get(d.natures[n]).name || 'Serious', phys = m.filter(x => x !== null && x !== undefined).map(x => dex.moves.get(d.moves[x]));
  const c = k => phys.filter(x => x.category === k).length, atk = c('Physical') > c('Special') || (c('Physical') === c('Special') && s.baseStats.atk > s.baseStats.spa) ? 'atk' : 'spa', lazy = slow.has(nature.toLowerCase());
  const evs = {hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0}; evs[atk] = 32; evs[lazy ? 'hp' : 'spe'] = 32; evs[lazy ? 'def' : 'hp'] += 2;
  return {name: '', species: s.name, item: dex.items.get(d.items[i]).name || '', ability: dex.abilities.get(d.abilities[a]).name, moves: phys.map(x => x.name), nature, level: 50, evs, gender: ''};
});
const key = t => t.slice(0, 6).map(x => sets[x].species).sort().join(), seen = new Set(), all = [];
for (const t of d.teams) { const k = key(t); if (!seen.has(k)) { seen.add(k); all.push(t.slice(0, 6)); } }
for (let i = all.length - 1; i > 0; i--) { const j = r.int(i + 1); [all[i], all[j]] = [all[j], all[i]]; }
const things = t => t.flatMap(x => { const s = sets[x]; return [s.item, s.ability, ...s.moves].map(y => s.species + '|' + y); });
const have = new Set(), out = [], rest = []; let bad = 0; const why = {};
const legal = t => { const e = validate(t.map(x => sets[x])); if (e.length) { bad++; const k = e[0].replace(/^.*?(is|has|can't|must|does)/, '$1').slice(0, 60); why[k] = (why[k] || 0) + 1; } return !e.length; };
for (const t of all) { if (out.length < +N && things(t).some(x => !have.has(x)) && legal(t)) { out.push(t); things(t).forEach(x => have.add(x)); } else rest.push(t); }
const first = out.length; for (const t of rest) { if (out.length >= +N) break; if (legal(t)) out.push(t); }
fs.writeFileSync(OUT, out.map((t, i) => `=== [gen9championsvgc2026regmd] W${String(i + 1).padStart(5, '0')} ===\n\n${exportTeam(t.map(x => sets[x])).trim()}\n`).join('\n'));
console.log(`${out.length} teams of ${all.length} different sixes, ${first} for something new; ${have.size} pairs of a Pokémon with a move, item or ability; ${bad} not legal ${JSON.stringify(Object.entries(why).sort((a, b) => b[1] - a[1]).slice(0, 6))}`);
