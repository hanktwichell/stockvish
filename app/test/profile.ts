/** Mistake classification for the player review: played labels vs the engine's best, Pokémon by Pokémon. */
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
console.log('Profile test passed.');
