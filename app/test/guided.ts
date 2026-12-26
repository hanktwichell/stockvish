// Guided review: which plays a stop offers, what it accepts, and what it says about them.
import assert from 'node:assert/strict';
import { factsFor, focusOf, smallestFix, stopOptions } from '../src/engine/guided.ts';
import { readFileSync } from 'node:fs';
import { parseReplay } from '../src/data/replay.ts';
import { samePokemon, withOwnTeam } from '../src/engine/replay-board.ts';
import type { Play } from '../src/engine/grades.ts';
import type { BoardReport } from '../src/engine/report.ts';

const play = (score: number, human: number, ...labels: string[]): Play => ({ score, human, labels });
const plays = [
  play(70, 2, 'Sneasler: Rock Slide (spread)', 'Dragonite: Heat Wave (spread)'),
  play(68.5, 5, 'Sneasler: Rock Slide (spread)', 'Dragonite: Dragon Pulse → Regidrago'),
  play(60, 30, 'Sneasler: Close Combat → Regidrago', 'Dragonite: Protect'),
  play(50, 4, 'Sneasler: Protect', 'Dragonite: Dragon Pulse → Regidrago'),
  play(45, 1, 'Sneasler: Protect', 'Dragonite: Tailwind'),
  play(40, 1, 'Sneasler: switch to Kingambit', 'Dragonite: Tailwind'),
];
const played = plays[3].labels, options = stopOptions(plays, played, 3);
assert.equal(options.length, 5);
assert.deepEqual(options.filter(o => o.played).map(o => o.score), [50], 'the play made is there, once');
assert.ok(options.some(o => o.score === 70 && o.ok) && options.some(o => o.score === 60 && !o.ok), "the best, and what most people would play");
assert.ok(options.every(o => o.ok === (70 - o.score <= 3)), 'every play within the limit is right');
assert.deepEqual(options.map(o => o.labels.join()), options.map(o => o.labels.join()).sort(), "the order doesn't give the answer away");
assert.equal(new Set(options.map(o => [...o.labels].sort().join())).size, options.length, 'no play twice');
assert.equal(stopOptions(plays.slice(0, 2), plays[1].labels, 3).length, 2, 'only as many as there are');

assert.deepEqual(smallestFix(plays, played, 3), plays[1].labels, 'keeps Dragon Pulse, though Heat Wave scores a little higher');
assert.deepEqual(smallestFix(plays, played, 1), plays[0].labels, "but only among plays that are as good");

const line = (move: string, min: number, max: number, ko = 0) => ({ move, type: '', category: '', spread: false, min, max, ko, effectiveness: 1 });
const report = {
  calcs: [
    { attackerSide: 0, attacker: 'Sneasler', defender: 'Charizard-Mega-Y', defenderHp: 100, variant: '', lines: [line('Rock Slide', 121.6, 143.2, 95)] },
    { attackerSide: 0, attacker: 'Sneasler', defender: 'Regidrago', defenderHp: 53, variant: '', lines: [line('Rock Slide', 28.5, 33.9)] },
    { attackerSide: 1, attacker: 'Regidrago', defender: 'Sneasler', defenderHp: 100, variant: '', lines: [line('Dragon Energy', 80, 95)] },
  ],
  switchIns: [{ side: 0, species: 'Kingambit', hp: 100, intimidate: false, hits: [{ attacker: 'Regidrago', move: 'Dragon Energy', min: 30, max: 36, ko: 0, effectiveness: 0.5 }] }],
} as unknown as BoardReport;
assert.deepEqual(factsFor(report, plays[1].labels, played), ["Sneasler's Rock Slide does 121.6–143.2% to Charizard-Mega-Y: a knockout 95% of the time.", "Sneasler's Rock Slide does 28.5–33.9% to Regidrago, which is at 53%."], 'only what changes');
assert.match(factsFor(report, ['Sneasler: Protect'], [])[0], /^Regidrago's Dragon Energy does 80–95% to Sneasler/);
assert.match(factsFor(report, ['Sneasler: switch to Kingambit'], [])[0], /Kingambit coming in is Regidrago's Dragon Energy: 30–36%.* On Sneasler, staying in, .*80–95%/);

const theme = (text: string) => ({ kind: 'move' as const, text });
assert.deepEqual(focusOf([{ turn: 2, cost: 10, themes: [theme('a')] }, { turn: 5, cost: 24, themes: [theme('b'), theme('a')] }, { turn: 7, cost: 5, themes: [theme('b')] }]), { text: 'a', turns: [2, 5] }, 'a turn with two kinds counts half for each');
assert.equal(focusOf([]), null);
// Your own team, when it's the one that was played.
const replay = parseReplay(readFileSync(new URL('./fixtures/regmc-sample.log', import.meta.url), 'utf8')), last = replay.turns[replay.turns.length - 1].sides[0].mons;
const mine = replay.teams[0].map(species => { const k = last.find(m => m.species === species)?.known; return { species, item: k?.item || 'Leftovers', moves: [...new Set([...(k?.moves || []), 'Protect'])] }; }) as any[];
const closed = { ...replay, sets: [null, null] as typeof replay.sets };
const own = withOwnTeam(closed, 0, [...mine].reverse());
assert.ok(own.sets[0]?.every((s, i) => samePokemon(s.species, replay.teams[0][i])), "taken, and put in the game's order");
assert.equal(closed.sets[0], null, 'the replay itself is left alone');
assert.equal(own.sets[1], null, 'only that side');
const shown = mine.findIndex(s => s.moves.length > 1);
assert.equal(withOwnTeam(closed, 0, mine.map((s, i) => (i === shown ? { ...s, moves: ['Protect'] } : s))), closed, 'a set without a move the game showed is another version of the team');
assert.equal(withOwnTeam(closed, 1, mine), closed, "not the other side's");
assert.equal(withOwnTeam(closed, 0, mine.slice(1)), closed, 'nor part of a team');

console.log('Guided review: options, fixes, facts and focus are right');
