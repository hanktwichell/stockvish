// Replay import: the protocol log is replayed into per-turn board snapshots.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseReplay } from '../src/data/replay.ts';

const log = readFileSync(new URL('./fixtures/regmc-sample.log', import.meta.url), 'utf8');
const r = parseReplay(log);
assert.equal(r.formatId, 'gen9championsvgc2026regmc');
assert.deepEqual(r.players, ['Alice', 'Bob']);
assert.equal(r.winner, 'Alice');
assert.equal(r.turns.length, 10);
assert.deepEqual([r.playedAt, parseReplay(`|t:|1797937737\n${log}\n|t:|1797937999`).playedAt], [undefined, 1797937737000], 'when it started, if the log says');
assert.deepEqual(r.teams.map(t => t.length), [6, 6]);

const mon = (turn: number, side: number, species: string) => r.turns[turn - 1].sides[side].mons.find(m => m.species === species)!;
// Turn 1: leads, nothing revealed, Fake Out available.
assert.equal(mon(1, 0, 'Froslass').slot, 0);
assert.equal(mon(1, 0, 'Sneasler').notFirstTurn, false);
assert.deepEqual(r.turns[0].actions[0].map(a => `${a.species}:${a.mega ? 'M+' : ''}${a.move}`), ['Sneasler:Fake Out', 'Froslass:M+Blizzard']);
// Turn 2: Mega Froslass's Snow Warning set snow on turn 1 (5 turns, one has passed); Protect last turn.
assert.equal(r.turns[1].field.weather, 'snowscape');
assert.equal(r.turns[1].field.weatherTurns, 4);
assert.equal(mon(2, 0, 'Froslass').mega, true);
assert.equal(mon(2, 0, 'Froslass').known.item, 'Froslassite');
assert.equal(mon(2, 1, 'Whimsicott').protectedLastTurn, true);
// Turn 3: Tailwind (set turn 2) has 3 turns left; Focus Sash and White Herb used up; freeze.
assert.equal(r.turns[2].sides[1].tailwind, 3);
assert.equal(mon(3, 1, 'Whimsicott').itemConsumed, true);
assert.equal(mon(3, 1, 'Whimsicott').known.item, 'Focus Sash');
assert.equal(mon(3, 1, 'Sneasler').status, 'frz');
// Turn 3: both sides switched Sneasler out for Basculegion.
assert.ok(r.turns[2].actions[0].some(a => a.kind === 'switch' && a.species === 'Sneasler' && a.switchTo === 'Basculegion'));
// Turn 10: Basculegion is Encored into Protect.
assert.equal(mon(10, 0, 'Basculegion').fx.encoreMove, 'Protect');
assert.equal(mon(10, 1, 'Whimsicott').fainted, true);
console.log('Replay test passed.');
