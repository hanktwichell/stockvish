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
// Whom a move was aimed at: who stood there when it was chosen, not who switched in. Unsure when Follow Me drew it, or a Pokémon on that side had just fainted.
const short = (turn: string) => parseReplay(['|gametype|doubles', '|player|p1|A|1|', '|player|p2|B|2|', '|gen|9', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D', '|teampreview|4', '|start',
  '|switch|p1a: Garchomp|Garchomp, L50|100/100', '|switch|p1b: Sneasler|Sneasler, L50|100/100', '|switch|p2a: Heatran|Heatran, L50|100/100', '|switch|p2b: Clefairy|Clefairy, L50|100/100', '|turn|1', ...turn.split('\n'), '|', '|upkeep', '|turn|2'].join('\n')).turns[0].actions[0].map(a => [a.move, a.targetSpecies, !!a.unsure]);
assert.deepEqual(short('|switch|p2a: Gholdengo|Gholdengo, L50|100/100\n|move|p1a: Garchomp|Earth Power|p2a: Gholdengo\n|move|p1b: Sneasler|Protect|p1b: Sneasler'), [['Earth Power', 'Heatran', false], ['Protect', 'Sneasler', false]]);
assert.deepEqual(short('|move|p2b: Clefairy|Follow Me|p2b: Clefairy\n|move|p1a: Garchomp|Earth Power|p2b: Clefairy'), [['Earth Power', 'Clefairy', true]]);
assert.deepEqual(short('|move|p1b: Sneasler|Close Combat|p2a: Heatran\n|-damage|p2a: Heatran|0 fnt\n|faint|p2a: Heatran\n|move|p1a: Garchomp|Earth Power|p2b: Clefairy'), [['Close Combat', 'Heatran', false], ['Earth Power', 'Clefairy', true]]);
console.log('Replay test passed.');
