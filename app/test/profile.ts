/** Mistake classification for the player review: played labels vs the engine's best, Pokémon by Pokémon. */
import { gradePlay, markPlay, RUST_LIMITS, type Play } from '../src/engine/grades.ts';
import assert from 'node:assert/strict';
import { classifyMistake, parseLabel } from '../src/engine/profile.ts';

assert.deepEqual(parseLabel('Charizard: Mega Evolve + Heat Wave (spread)'), { who: 'Charizard', kind: 'move', move: 'Heat Wave', target: undefined, mega: true });
assert.deepEqual(parseLabel('Kingambit: Kowtow Cleave → Whimsicott'), { who: 'Kingambit', kind: 'move', move: 'Kowtow Cleave', target: 'Whimsicott', mega: false });
assert.deepEqual(parseLabel('Sneasler: switch to Basculegion'), { who: 'Sneasler', kind: 'switch', target: 'Basculegion', mega: false });

const cases: [string[], string[], string[]][] = [
  [['Kingambit: Kowtow Cleave → Whimsicott', 'Basculegion: Protect'], ['Kingambit: Kowtow Cleave → Whimsicott', 'Basculegion: Aqua Jet → Sneasler'], ['overprotect']],
  [['Kingambit: Iron Head → Sneasler', 'Basculegion: Aqua Jet → Sneasler'], ['Kingambit: Protect', 'Basculegion: Aqua Jet → Sneasler'], ['underprotect']],
  [['Kingambit: Kowtow Cleave → Sneasler', 'Basculegion: Aqua Jet → Sneasler'], ['Kingambit: Kowtow Cleave → Whimsicott', 'Basculegion: Aqua Jet → Sneasler'], ['target']],
  [['Sneasler: switch to Basculegion', 'Froslass: Blizzard (spread)'], ['Sneasler: Close Combat → Kingambit', 'Froslass: Blizzard (spread)'], ['switched']],
  [['Sneasler: Close Combat → Kingambit', 'Froslass: Blizzard (spread)'], ['Sneasler: switch to Basculegion', 'Froslass: Blizzard (spread)'], ['stayed']],
  [['Froslass: Blizzard (spread)', 'Sneasler: Fake Out → Whimsicott'], ['Froslass: Mega Evolve + Blizzard (spread)', 'Sneasler: Fake Out → Whimsicott'], ['mega']],
  [['Froslass-Mega: Shadow Ball → Sneasler', 'Sneasler: Dire Claw → Whimsicott'], ['Froslass-Mega: Blizzard (spread)', 'Sneasler: Dire Claw → Whimsicott'], ['move']],
  // Mega formes match their base species, and two different slips give two kinds.
  [['Froslass-Mega: Protect', 'Sneasler: switch to Basculegion'], ['Froslass: Shadow Ball → Sneasler', 'Sneasler: Dire Claw → Whimsicott'], ['overprotect', 'switched']],
  // Same play: nothing to classify.
  [['Kingambit: Swords Dance'], ['Kingambit: Swords Dance'], []],
];
for (const [played, engine, want] of cases) assert.deepEqual(classifyMistake(played, engine), want, `${played.join(' / ')} vs ${engine.join(' / ')}`);
// Marks. Rust reviews use the Engine project's cut-offs: 3, 7 and 15 win-chance points.
const plays = (...x: [string, number, number?, number?][]): Play[] => x.map(([label, score, human = 0, mix = 0]) => ({ labels: label.split(' / '), score, human, mix }));
const grade = (ps: Play[], i: number, opening = false) => gradePlay(ps, ps[i], RUST_LIMITS, opening);
assert.deepEqual([0.7, 2.9, 3, 6.9, 7, 14.9, 15].map(x => grade(plays(['A: X', 55], ['A: Y', 55 - x]), 1)),
  ['best', 'good', 'unmarked', 'unmarked', 'mistake', 'mistake', 'blunder']);
assert.equal(grade(plays(['A: X', 95], ['A: Y', 85]), 1), 'unmarked', 'in a decided position it counts half');
assert.equal(grade(plays(['A: X', 55], ['A: Y', 45, 0, 12]), 1), 'good', 'part of the mix');
assert.deepEqual([[80, 50], [80, 40], [62, 50]].map(([a, b]) => grade(plays(['A: X', a], ['A: Y', b]), 1)), ['miss', 'blunder', 'mistake'], 'a win let go to about even');
// The rare good ones: the best play, much better than what people usually do, by how few would find it.
assert.deepEqual([2, 9, 30].map(p => grade(plays(['A: X', 60, p], ['A: Y', 40, 100 - p]), 0)), ['brilliant', 'great', 'best']);
assert.equal(grade(plays(['A: X', 60, 2], ['A: Y', 56, 98]), 0), 'best', 'the usual play is about as good');
assert.equal(grade(plays(['A: X', 96, 2], ['A: Y', 70, 98]), 0), 'best', 'already won');
assert.equal(grade(plays(['A: X', 60], ['A: Y', 40]), 0), 'best', 'nothing known of what people play');
assert.deepEqual([true, false].map(first => grade(plays(['A: X', 60, 40], ['A: Y', 58.5, 50]), 1, first)), ['book', 'good']);
// Plays seen in a video: what couldn't be made out doesn't matter if every play it can have been gets the same mark.
const ranked = plays(['Sneasler: Close Combat → Kingambit / Rillaboom: Fake Out → Gholdengo', 60, 30], ['Sneasler: Close Combat → Kingambit / Rillaboom: Protect', 59.8, 20], ['Sneasler: Close Combat → Gholdengo / Rillaboom: Protect', 40, 30], ['Sneasler: switch to Basculegion / Rillaboom: Protect', 42, 5], ['Sneasler: Mega Evolve + Fake Out → Gholdengo / Rillaboom: Protect', 30, 5]);
const move = (species: string, move: string, target?: string) => ({ side: 0 as const, species, kind: 'move' as const, move, ...(target ? { target: { side: 1 as const, species: target } } : {}) });
const seen = (...did: Parameters<typeof markPlay>[1]) => markPlay(ranked, did, RUST_LIMITS);
assert.deepEqual(seen(move('Sneasler', 'closecombat', 'Kingambit'), { side: 0, species: 'Rillaboom', kind: 'unknown' }), { grade: 'best', cost: 0.1, best: ranked[0].labels, labels: ['Sneasler: Close Combat → Kingambit'] });
assert.equal(seen(move('Sneasler', 'closecombat'), move('Rillaboom', 'protect')), null, 'one of two very different plays');
assert.equal(seen({ side: 0, species: 'Sneasler', kind: 'switch', to: 'Basculegion' }, move('Rillaboom', 'protect'))?.grade, 'blunder');
assert.deepEqual([false, true].map(mega => seen({ ...move('Sneasler', 'fakeout', 'Gholdengo'), mega })?.labels), [undefined, ['Sneasler: Mega Evolve + Fake Out → Gholdengo']], 'not Mega Evolving is another play');
assert.equal(seen(move('Sneasler', 'direclaw')), null, 'not a play the engine looked at');
console.log('Profile test passed.');
