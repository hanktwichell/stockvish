// Sets from tournament lists and their measured versions: npm run test (or npx tsx test/lists.ts).
import assert from 'node:assert/strict';
import { loadUsage } from '../src/data/usage.ts';
import { loadCurated } from '../src/data/curated.ts';
import { withLists, type Lists } from '../src/data/lists.ts';
import { setKey } from '../src/data/tuned-sets.ts';
import { SetFactory, exportTeam, importTeam, makeRng, parseSpread } from '../src/data/sets.ts';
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

// A closed team's sets are guessed from the teams most like it.
const book = usage.teams!, same = (s: PokemonSet, t: number) => { const [, i, , , ...m] = book.sets[t]; return setKey(s.item, s.moves) === setKey(book.items[i], m.map(x => book.moves[x])); };
assert.ok(book.lists > 1000 && book.ladder > 5000 && book.sets.every(s => s.length > 4 && s.every(x => x >= 0)), 'whole teams');
assert.ok(!JSON.stringify(Object.keys(book)).includes('player'), 'teams only');
{
  const nameOf = (t: number) => factory.dex.species.get(book.pokemon[book.sets[t][0]]).name;
  const sixOf = (t: number[]) => t.slice(0, 6).map(i => book.pokemon[book.sets[i][0]]).sort().join();
  const often = new Map<string, number>();
  for (const t of book.teams) often.set(sixOf(t), (often.get(sixOf(t)) || 0) + t[6]);
  const popular = book.teams.filter(t => t[6] >= 5).sort((a, b) => b[6] / often.get(sixOf(b))! - a[6] / often.get(sixOf(a))!).slice(0, 20);
  let right = 0, before = 0;
  for (const t of popular) {
    const team = t.slice(0, 6).map(nameOf), used = new Set<string>(), usedOld = new Set<string>();
    t.slice(0, 6).forEach((id, i) => {
      const s = factory.likelySet(team[i], { team }, used), o = factory.likelySet(team[i], {}, usedOld);
      used.add(item(s)); usedOld.add(item(o));
      right += +same(s, id); before += +same(o, id);
      assert.ok(s.moves.length === 4 && new Set(s.moves.map(toID)).size === 4, `${team[i]}: four moves`);
    });
    assert.equal(used.size, 6, 'no item twice');
  }
  const n = popular.length * 6;
  assert.ok(right > 0.8 * n && right > before + n / 10, `a team many play is recognised: ${right} of ${n} sets, ${before} without its teammates`);
  // What was seen always stays, even a move and an item nobody runs together.
  const team = popular[0].slice(0, 6).map(nameOf), odd = factory.likelySet(team[0], { team, item: 'Leftovers', moves: ['Protect'], ability: undefined });
  assert.equal(odd.item, 'Leftovers');
  assert.ok(odd.moves.includes('Protect') && odd.moves.length === 4);
  const rng = makeRng(5), draws = Array.from({ length: 40 }, () => factory.sampleSet(team[0], rng, { team, moves: ['Protect'] }));
  assert.ok(draws.every(s => s.moves.includes('Protect') && new Set(s.moves).size === 4), 'drawn sets keep it too');
  // A Mega that was seen keeps its stone; one ruled out has none.
  assert.equal(factory.likelySet('Charizard-Mega-Y', { team: ['Charizard', ...team.slice(0, 5)] }).item, 'Charizardite Y');
  assert.ok(!factory.dex.items.get(factory.likelySet('Charizard', { noMega: true, team: ['Charizard', ...team.slice(0, 5)] }).item).megaStone);
  // Someone nobody plays, or teammates nobody has seen, still gets a set.
  for (const name of ['Pikachu', 'Rillaboom']) assert.equal(factory.likelySet(name, { team: [name, 'Pikachu', 'Snorlax', 'Gengar'] }).moves.length, 4, name);
}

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
// Better stat points: legal, measured against the ones the app gives out, and nothing else about the set changes.
let respread = 0, fitting = 0;
for (const [name, sets] of Object.entries(usage.spreads!)) for (const [key, x] of Object.entries(sets)) {
  const { nature, evs } = parseSpread(x.best, true), values = Object.values(evs);
  assert.ok(factory.dex.natures.get(nature).exists && values.every(v => v >= 0 && v <= 32) && values.reduce((a, b) => a + b, 0) <= 66, `${name}: ${x.best}`);
  assert.ok(x.best !== x.usual && x.gain > 0 && x.error > 0, name);
  respread++;
  const v = factory.tunedSets(factory.dex.species.get(name).name).find(t => setKey(t.set.item, t.set.moves) === key);
  const better = v && factory.betterPoints(name, v.set);
  if (!v || !better?.fits) continue;
  fitting++;
  assert.deepEqual({ ...better.set, nature: v.set.nature, evs: v.set.evs }, v.set, `${name}: only its points change`);
  assert.equal(`${better.set.nature}:${values.join('/')}`, x.best);
  assert.equal(factory.betterPoints(name, better.set), undefined, 'nothing better than the best');
  assert.equal(factory.betterPoints(name, { ...v.set, evs: { ...v.set.evs, hp: 11 } })!.fits, false, 'your own points are not the ones it beat');
}
assert.ok(respread > 20 && fitting > respread * 0.9, `${fitting} of ${respread} better points fit the sets given out`);
assert.equal(factory.betterPoints('Rillaboom', { ...factory.likelySet('Rillaboom'), moves: ['Splash'] }), undefined, 'a set nobody measured');

assert.equal(setKey('Life Orb', ['Fake Out', 'Close Combat']), setKey('lifeorb', ['closecombat', 'fakeout']));

// Top cuts come with their exact lists.
const events = (await loadCurated(F))!.events, listed = events.flatMap(e => e.teams).filter(t => t.paste);
assert.ok(listed.length >= 40, `${listed.length} lists`);
for (const t of listed) {
  const team = importTeam(t.paste!);
  assert.deepEqual(team.map(s => factory.dex.species.get(s.species).num).sort(), t.pokemon.map(n => factory.dex.species.get(n).num).sort(), `${t.player}'s own six`);
  assert.equal(new Set(team.map(item)).size, 6, exportTeam(team));
}
console.log(`Lists: ${usage.lists?.teams} teams, ${listed.length} top-cut lists, ${usage.teams!.teams.length} whole teams, ${measured} measured versions of 6 Pokémon`);
