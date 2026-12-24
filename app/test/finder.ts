// Team Finder with fixed members: npm run test (or npx tsx test/finder.ts).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { findTeams, testTeam } from '../src/engine/teamfinder.ts';
import { combined, race } from '../src/engine/race.ts';
import { SetFactory, exportTeam, importTeam } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { loadFastGames } from '../src/engine/games-file.ts';
import { rateResults, ratingBonus, type Standing } from '../src/data/results.ts';
import { Dex, toID } from '../src/ps.ts';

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
  assert.ok(!t.tuned?.some(x => keep.some(s => s.species === x.species)), 'your sets aren’t tuned');
}
console.log(`Finder, 4 fixed: ${r.teams.length} teams in ${(r.ms / 1000).toFixed(1)}s; fills ${fills.join(' | ')}`);

// At most two Mega Stones on a found team: "Dragonite" is one that doesn't Mega Evolve, whatever most Dragonite hold.
const dex = Dex.mod(Dex.formats.get(F).mod || 'gen9'), stones = (paste: string) => importTeam(paste).filter(s => dex.items.get(s.item).megaStone).length;
const open = await findTeams(F, { quality: 'fast' });
assert.ok(open.teams.length >= 4, `several different teams, got ${open.teams.length}`);
for (const t of open.teams) assert.ok(stones(t.paste) <= 2, `${stones(t.paste)} Mega Stones: ${t.species}`);
assert.deepEqual(open.teams.map(t => t.expected), open.teams.map(t => t.expected).sort((a, b) => b! - a!), 'best first, by games and tournament records');
assert.ok(open.quick, 'played with the quick games');
assert.ok(open.teams.every(t => t.expected! > 40 && t.expected! < 65), `real matches are never this one-sided: ${open.teams.map(t => t.expected)}`);

// Sets that aren't the most common ones say so, and only win: each was measured to do better.
const itemsOf = (paste: string) => importTeam(paste).map(s => toID(s.item)).filter(Boolean);
const tuned = await findTeams('gen9championsvgc2026regmd', { quality: 'fast' }), changed = tuned.teams.flatMap(t => (t.tuned || []).map(x => ({ t, x })));
assert.ok(changed.length >= 3, `tuned sets, got ${changed.length}`);
for (const t of tuned.teams) assert.equal(new Set(itemsOf(t.paste)).size, itemsOf(t.paste).length, `no item twice: ${t.paste}`);
for (const { t, x } of changed) {
  assert.ok(t.species.includes(x.species), x.species);
  const item = /^(.+?) instead of [^;,]+(;|$)/.exec(x.what)?.[1];
  assert.ok(!item || t.paste.includes(item), `${x.species}'s set has the change: ${x.what}`);
}
assert.ok(changed.every(({ x }) => x.gain > 0 && x.margin > 0));
// No Pokémon gets another set for a gain that rounds to nothing (Dragapult's did, and the card said +0).
const MD = 'gen9championsvgc2026regmd', mdUsage = (await loadUsage(MD))!, mdSets = new SetFactory(MD, mdUsage);
for (const name of Object.keys(mdUsage.tuned!)) {
  const [first] = mdSets.tunedSets(name);
  assert.ok(first.gain === 0 || first.gain >= 0.0005, `${name}: ${first.gain}`);
}

// Better stat points are on the team it hands out, not just on the card.
const respread = tuned.teams.flatMap(t => (t.points || []).map(x => ({ t, x })));
assert.ok(respread.length >= 5, `better stat points, got ${respread.length}`);
for (const { t, x } of respread) {
  const sheet = t.paste.split(/\n\s*\n/).find(b => b.includes(`${x.now.split(', ')[1]}`) && b.includes(`${x.now.split(',')[0]} Nature`));
  assert.ok(sheet, `${x.species} has ${x.now}`);
  assert.ok(x.gain > 0 && x.now !== x.was && !t.paste.includes('undefined'));
}
assert.ok(r.teams.every(t => !t.points?.some(x => keep.some(s => s.species === x.species))), 'your stat points stay');

// Set changes on a tested team: moves people run, on top of what's known of them, and no item twice.
const listed = importTeam(tuned.teams[0].paste).map(s => (toID(s.species) === toID(tuned.teams[0].species[0]) ? { ...s, moves: ['Protect', ...s.moves.filter(m => m !== 'Protect').slice(0, 3)] } : s));
const own = await testTeam('gen9championsvgc2026regmd', listed, 'fast');
assert.ok(own.tweaks && own.tweaks.length <= 3);
for (const x of own.tweaks!) {
  assert.ok(x.margin > 0 && x.margin < 8, `known better than a few games alone would say: ±${x.margin}`);
  const [set] = importTeam(x.paste), before = listed.find(s => s.species === set.species)!;
  assert.ok(set.nature === before.nature && set.ability === before.ability && !listed.some(s => s !== before && s.item && toID(s.item) === toID(set.item)), x.what);
}

// The quick games: the same seed is the same luck, and a stronger team wins more.
const fast = await loadFastGames(), paste = (s: typeof mine) => exportTeam(s);
const weak = mine.map(s => ({ ...s, moves: ['Protect'] }));
assert.ok(fast.team(paste(mine)) >= 0 && fast.team('Notamon @ Leftovers\n- Tackle') < 0, 'reads real teams only');
const one = [{ a: paste(mine), b: open.teams[0].paste, seed: 7, lo: 0, hi: 60, scout: 0 }];
assert.deepEqual([...fast.play(one)], [...fast.play(one)], 'repeatable');
assert.deepEqual([...fast.play([{ ...one[0], lo: 20, hi: 40 }])], [...fast.play(one)].slice(20, 40), 'game numbers, not order, set the luck');
assert.ok(fast.play([{ ...one[0], b: paste(weak) }]).reduce((a, b) => a + b, 0) > 50, 'beats a team that only protects');

// The better player: the same luck, other plays.
const wide = one.map(x => ({ ...x, wide: true }));
assert.deepEqual([...fast.play(wide)], [...fast.play(wide)], 'repeatable');
assert.notDeepEqual([...fast.play(wide)], [...fast.play(one)], 'another player');

// Both players' games together: with many, the better one decides; teams it didn't play stay in between, on its scale.
const tally = (...x: [number, number][]) => ({ sum: x.map(([rate, n]) => rate * n), count: x.map(([, n]) => n) });
const fused = combined(tally([0.6, 1000], [0.56, 1000], [0.5, 1000], [0.48, 100]), tally([0.55, 2000], [0.6, 2000], [0, 0], [0, 0]));
assert.ok(fused[1] > fused[0] && fused[0] > fused[2] && fused[1] - fused[0] < 0.05, `${fused}`);
const higher = combined(tally([0.6, 1000], [0.5, 1000]), tally([0.7, 2000], [0.6, 2000])), level = combined(tally([0.6, 1000], [0.5, 1000]), tally([0.6, 2000], [0.5, 2000]));
assert.ok(higher.every((x, i) => Math.abs(x - level[i] - 0.1) < 1e-9), 'a player that scores every team higher changes no ranking');
const mixed = race(4, [10, { wide: 10 }]), seen: string[] = [];
for (let next = mixed.next(); ; next = mixed.next(next.value.teams.map(t => new Array(10).fill(0).map((_, g) => +(g < 8 - t))))) {
  if (next.done) { assert.deepEqual(next.value.slice(0, 2).map(x => x.i), [0, 1]); break; }
  seen.push(`${next.value.teams.join()} ${next.value.lo}-${next.value.hi} ${next.value.wide}`);
}
assert.deepEqual(seen, ['0,1,2,3 0-10 false', '0,1 10-20 true'], 'the better player gets the last round');

// Tournament ratings: found through luck, pulled toward the last regulation's, and capped for a team.
const standings: Standing[] = [], filler = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
for (let i = 0; i < 400; i++) { const good = i % 2 === 0; standings.push({ event: `e${i % 3}`, species: [good ? 'Good-Mega' : 'Bad', ...filler.filter((_, k) => ((i >> 1) + k) % 8 < 5)], wins: good ? 5 : 3, losses: good ? 3 : 5 }); }
const rated = rateResults(standings)!;
assert.equal(rated.matches, 3200);
assert.ok(rated.ratings.goodmega.rating > 0.2 && rated.ratings.bad.rating < -0.2 && Math.abs(rated.ratings.a.rating) < 0.05, JSON.stringify(rated.ratings));
assert.equal(rated.ratings.goodmega.won, 0.625);
const next = rateResults([], rated)!;
assert.ok(next.ratings.goodmega.rating > 0.1 && next.ratings.goodmega.rating < rated.ratings.goodmega.rating, 'a new regulation starts from the last one');
assert.equal(ratingBonus(null, ['Good-Mega']), 0);
assert.ok(ratingBonus(rated, ['Good-Mega', 'A']) > ratingBonus(rated, ['Bad', 'A']));
assert.equal(ratingBonus(rated, ['Good-Mega', 'Good-Mega', 'Good-Mega']), ratingBonus(rated, ['Good-Mega', 'Good-Mega']), 'no credit for stacking beyond the best real teams');

// Scarlet/Violet formats aren't in the quick games: the app's own simulator plays them.
const sv = await findTeams('gen9vgc2025regi', { quality: 'fast' });
assert.ok(!sv.quick && sv.teams.length >= 3 && sv.teams[0].expected === undefined, 'SV formats use the app\'s own simulator');
for (const [i, t] of open.teams.entries()) for (const u of open.teams.slice(0, i)) assert.ok(t.species.filter(x => u.species.includes(x)).length < 4, 'no near copies');

// Test my team: swaps come with how sure they are, also for a team over the finder's own Mega limit.
const heavy = mine.map((s, i) => ({ ...s, ...(['Dragonite', 'Metagross', 'Gengar'][i] ? { species: ['Dragonite', 'Metagross', 'Gengar'][i], name: '', item: ['Dragoninite', 'Metagrossite', 'Gengarite'][i] } : {}) }));
const tested = await testTeam(F, heavy.filter((s, i) => heavy.findIndex(x => x.species === s.species) === i), 'fast');
assert.equal(tested.teams.length, 1);
assert.ok(tested.swapsTried! >= 5 && tested.swaps!.length >= 2, `swaps for a three-Mega team: ${tested.swapsTried} tried, ${tested.swaps!.length} listed`);
for (const x of tested.swaps!) { assert.ok(x.margin > 0 && x.margin < 40, `a margin on ${x.in}: ${x.margin}`); assert.ok(!tested.teams[0].species.includes(x.in), 'a newcomer'); }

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
assert.equal(step.value[0].i, 2, 'the best team wins the race');
assert.equal(new Set(step.value.map(x => x.i)).size, truth.length, 'every team is ranked');
const games = r.teams.map(t => t.games!);
assert.ok(games[0] > Math.min(...games), 'the top team played more than those out early');
assert.ok(r.teams[0].margin! < 20, `the top win rate is reasonably sure, got ±${r.teams[0].margin}`);
console.log('Finder test passed.');
process.exit(0);
