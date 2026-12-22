// Team Finder with fixed members: npm run test (or npx tsx test/finder.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { findTeams } from '../src/engine/teamfinder.ts';
import { race } from '../src/engine/race.ts';
import { importTeam } from '../src/data/sets.ts';
import { toID } from '../src/ps.ts';

const F = 'gen9championsvgc2026regmc';
const mine = importTeam(fs.readFileSync(new URL('./fixtures/team-mine.txt', import.meta.url), 'utf8'));
const block = (paste: string, species: string) => paste.split(/\n\s*\n/).find(b => b.startsWith(species)) || '';

// Four of your own sets (one made unusual, so a usual set can't pass for it) and one more by name.
const keep = mine.slice(0, 3).map(s => ({ ...s, moves: [...s.moves] }));
const odd = keep.find(s => !/ite( [XY])?$/.test(s.item))!;
odd.item = 'Mental Herb';
odd.moves = ['Protect', ...odd.moves.filter(m => m !== 'Protect')].slice(0, 2);
const other = mine[4].species;
const r = await findTeams(F, { quality: 'fast', keep, include: [other, keep[0].species] });
assert.equal(r.locked, 4, 'a Pokémon in both keep and include counts once');
assert.ok(r.teams.length >= 3, `several ways to fill two places, got ${r.teams.length}`);
const fills = r.teams.map(t => t.species.slice(4).sort().join('+'));
assert.equal(new Set(fills).size, fills.length, 'each team fills the places differently');
for (const t of r.teams) {
  assert.deepEqual(t.species.slice(0, 3), keep.map(s => s.species), 'your Pokémon come first');
  assert.ok(toID(t.species[3]).startsWith(toID(other)), 'then the ones asked for by name');
  const b = block(t.paste, odd.species);
  assert.match(b, /@ Mental Herb/, 'your item stays');
  assert.deepEqual(b.split('\n').filter(l => l.startsWith('- ')).map(l => l.slice(2).trim()), odd.moves, 'your moves stay');
  const items = t.paste.split('\n').filter(l => l.includes(' @ ')).map(l => l.split(' @ ')[1].trim());
  assert.equal(new Set(items).size, items.length, 'no item twice');
}
console.log(`Finder, 4 fixed: ${r.teams.length} teams in ${(r.ms / 1000).toFixed(1)}s; fills ${fills.join(' | ')}`);

// Sun and rain setters that both carry Weather Ball are not each other's weather core.
const both = await findTeams(F, { quality: 'fast', include: ['Charizard-Mega-Y', 'Politoed'] });
for (const t of both.teams) for (const h of t.highlights) assert.ok(!(/ core: /.test(h) && /Charizard/.test(h) && /Politoed/.test(h)), h);

await assert.rejects(findTeams(F, { quality: 'fast', include: ['Charizard-Mega-Y', 'Swampert-Mega', 'Metagross-Mega'] }), /at most two Mega/);
await assert.rejects(findTeams(F, { quality: 'fast', keep: [mine[0], mine[0]] }), /two of the same/);
// The race: half go on each round, two are left for the last, and a small sample can't outrank a solid one.
const truth = [0.3, 0.5, 0.7, 0.4, 0.45, 0.35, 0.2, 0.55];
const contest = race(truth.length, [2, 2, 4, 8]), fields: number[] = [];
let step = contest.next();
while (!step.done) {
  const { teams, lo, hi } = step.value;
  fields.push(teams.length);
  step = contest.next(teams.map(t => Array.from({ length: (hi - lo) * 10 }, (_, i) => (i % 20 < truth[t] * 20 ? 1 : 0))));
}
assert.deepEqual(fields, [8, 4, 2, 2]);
assert.equal(step.value[0], 2, 'the best team wins the race');
assert.equal(new Set(step.value).size, truth.length, 'every team is ranked');
const games = r.teams.map(t => t.games!);
assert.ok(games[0] > Math.min(...games), 'the top team played more than those out early');
assert.ok(r.teams[0].margin! < 20, `the top win rate is reasonably sure, got ±${r.teams[0].margin}`);
console.log('Finder test passed.');
process.exit(0);
