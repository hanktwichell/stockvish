// Sets from tournament lists and their measured versions: npm run test (or npx tsx test/lists.ts).
import assert from 'node:assert/strict';
import { loadUsage } from '../src/data/usage.ts';
import { loadCurated } from '../src/data/curated.ts';
import { withLists, type Lists } from '../src/data/lists.ts';
import { setKey } from '../src/data/tuned-sets.ts';
import { SetFactory, exportTeam, importTeam, makeRng } from '../src/data/sets.ts';
import { toID, type PokemonSet } from '../src/ps.ts';

const F = 'gen9championsvgc2026regmd';
const usage = (await loadUsage(F))!, borrowed = (await loadUsage(F, false))!;
const factory = new SetFactory(F, usage), item = (s: PokemonSet) => toID(s.item);

// A new regulation's sets come from its own tournaments, not from the regulation its usage stats are borrowed from.
if (borrowed.borrowedFrom) {
  assert.ok(usage.lists!.teams > 1000, 'enough lists');
  assert.equal(item(factory.likelySet('Rillaboom')), 'assaultvest', 'the item nearly everyone brings');
  assert.notEqual(item(new SetFactory(F, borrowed).likelySet('Rillaboom')), 'assaultvest', 'which the borrowed stats don’t know');
}
// With few teams, the borrowed stats still count.
const few: Lists = { regulation: 'M-D', latest: '', events: 1, teams: 5, top: {}, pokemon: { rillaboom: { name: 'Rillaboom', n: 5, items: { leftovers: 5 }, abilities: {}, natures: {}, moves: {}, mates: {}, sets: [] } } };
const mixed = new Map(withLists(borrowed, few).entries.find(e => e.species === 'Rillaboom')!.items);
assert.ok(mixed.get('leftovers')! >= 0.5 && mixed.get('leftovers')! < 0.7, `half from five teams, got ${mixed.get('leftovers')}`);

// What's known of a set stays, and the rest fits it.
const known = factory.likelySet('Rillaboom', { item: 'Choice Band', moves: ['U-turn'] });
assert.equal(known.item, 'Choice Band');
assert.ok(known.moves.includes('U-turn') && known.moves.length === 4);
assert.notEqual(item(factory.likelySet('Rillaboom', {}, new Set(['assaultvest']))), 'assaultvest', 'a taken item isn’t used');
const rng = makeRng(3), drawn = Array.from({ length: 60 }, () => factory.sampleSet('Sneasler', rng));
assert.ok(new Set(drawn.map(s => setKey(s.item, s.moves))).size > 5, 'drawn sets vary');
assert.ok(drawn.every(s => s.moves.length === 4 && new Set(s.moves).size === 4));

// Versions of a set: different, usable, and measured ones best first.
const locks = (s: PokemonSet) => /^choice/i.test(s.item) || s.item === 'Assault Vest';
let measured = 0;
for (const name of ['Rillaboom', 'Sneasler', 'Kingambit', 'Garchomp', 'Charizard-Mega-Y', 'Farigiraf']) {
  const mega = name.includes('Mega'), base = factory.likelySet(name, mega ? {} : { noMega: true }), versions = factory.variants(name, base), keys = versions.map(s => setKey(s.item, s.moves));
  assert.ok(versions.length > 0, name);
  assert.equal(new Set([...keys, setKey(base.item, base.moves)]).size, keys.length + 1, `${name}: no version twice, nor the set itself`);
  for (const s of versions) {
    assert.ok(s.moves.length === 4 && new Set(s.moves.map(toID)).size === 4, `${name}: four moves`);
    assert.ok(item(s) !== 'assaultvest' || s.moves.every(m => factory.dex.moves.get(m).category !== 'Status'), `${name}: Assault Vest with ${s.moves}`);
    if (mega) assert.equal(s.item, base.item, 'a Mega keeps its stone');
    if (!locks(s)) assert.ok(factory.usualness(name, s) <= 0);
  }
  const tuned = factory.tunedSets(name);
  measured += tuned.length - 1;
  assert.deepEqual(tuned.map(x => x.value), tuned.map(x => x.value).sort((a, b) => b - a), `${name}: best first`);
  assert.ok(tuned.some(x => x.gain === 0 && setKey(x.set.item, x.set.moves) === setKey(base.item, base.moves)), `${name}: the usual set is one of them`);
}
assert.ok(measured > 15, `versions were measured, got ${measured}`);
// Once new lists change the most common set, measurements are compared with the new one's, or dropped if it has none.
const old = usage.tuned!.kingambit, other = old.sets[1];
const moved = (base: string) => new SetFactory(F, { ...usage, tuned: { kingambit: { base, sets: [{ ...old.sets[0], gain: 0.03 }, { ...other, item: old.base.split(':')[0], moves: old.base.split(': ')[1].split(' '), gain: 0.01 }] } } }).tunedSets('Kingambit');
assert.ok(Math.abs(Math.max(...moved('somethingelse: a b c d').map(x => x.gain)) - 0.02) < 1e-9, 'against the present usual set');
assert.equal(new SetFactory(F, { ...usage, tuned: { kingambit: { base: 'other: a', sets: [other] } } }).tunedSets('Kingambit').length, 1, 'nothing to compare with');
assert.equal(setKey('Life Orb', ['Fake Out', 'Close Combat']), setKey('lifeorb', ['closecombat', 'fakeout']));

// Top cuts come with their exact lists.
const events = (await loadCurated(F))!.events, listed = events.flatMap(e => e.teams).filter(t => t.paste);
assert.ok(listed.length >= 40, `${listed.length} lists`);
for (const t of listed) {
  const team = importTeam(t.paste!);
  assert.deepEqual(team.map(s => factory.dex.species.get(s.species).num).sort(), t.pokemon.map(n => factory.dex.species.get(n).num).sort(), `${t.player}'s own six`);
  assert.equal(new Set(team.map(item)).size, 6, exportTeam(team));
}
console.log(`Lists: ${usage.lists?.teams} teams, ${listed.length} top-cut lists, ${measured} measured versions of 6 Pokémon`);
