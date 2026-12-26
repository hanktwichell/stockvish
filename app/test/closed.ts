// Closed sheets with the Engine's simulator: guesses at their team as open sheets, and its answers for them as one.
import assert from 'node:assert/strict';
import { SetFactory } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { guessedBoards } from '../src/engine/worlds.ts';
import { closedGuesses, mergeAnswers } from '../src/engine/rust-search.ts';
import type { Board } from '../src/engine/types.ts';
import { toID } from '../src/ps.ts';

const F = 'gen9championsvgc2026regmd', factory = new SetFactory(F, await loadUsage(F));
const six = (names: string[]) => names.map(n => factory.likelySet(n, { team: names }));
const mine = six(['Garchomp', 'Rillaboom', 'Incineroar', 'Gholdengo']), theirs = ['Charizard', 'Whimsicott', 'Rillaboom', 'Regidrago', 'Gholdengo', 'Sneasler'];
const board: Board = {
  formatId: F, sheets: 'closed', turn: 3, field: {},
  mine: { mons: mine.map((set, i) => ({ species: set.species, set, hp: 100, slot: i < 2 ? i as 0 | 1 : null, brought: true })) },
  opp: { mons: theirs.map((species, i) => ({ species, hp: 100, slot: i < 2 ? i as 0 | 1 : null, mega: i === 0, known: i === 1 ? { item: 'Mental Herb', moves: ['Taunt'] } : i === 0 ? { moves: ['Solar Beam'] } : undefined })) },
};
const guesses = guessedBoards(board, factory, 8);
for (const g of guesses) {
  assert.equal(g.sheets, 'open');
  const [zard, whims] = g.opp.mons;
  assert.ok(toID(zard.set!.item).startsWith('charizardite') && zard.set!.moves.includes('Solar Beam'), 'a Mega on the field has its stone');
  assert.ok(whims.set!.item === 'Mental Herb' && whims.set!.moves.includes('Taunt') && whims.set!.moves.length === 4, 'what was seen stays');
  assert.equal(new Set(g.opp.mons.map(m => toID(m.set!.item))).size, 6, 'no item twice');
  assert.ok(g.opp.mons.every((m, i) => m.species === theirs[i] && Object.values(m.set!.evs).some(v => v > 0)), 'full sets, in order');
}
const typed = { ...factory.likelySet('Rillaboom'), moves: ['Fake Out', 'Protect', 'Taunt', 'U-turn'] };
const withTyped = guessedBoards({ ...board, opp: { mons: board.opp.mons.map(m => m.species === 'Rillaboom' ? { ...m, set: typed } : m) } }, factory, 2);
assert.ok(withTyped.every(g => g.opp.mons[2].set!.moves.join() === typed.moves.join()), 'a full set typed in is used as it is');
assert.ok(new Set(guesses.map(g => JSON.stringify(g.opp.mons.map(m => m.set)))).size > 3, 'the guesses differ');
assert.ok(board.opp.mons.every(m => !m.set), 'the board itself is left alone');

const questions = closedGuesses(board, factory)!;
assert.equal(questions.length, 4);
assert.ok(questions.every(q => q.sheets === 'open' && q.teams[1].includes('Whimsicott @ Mental Herb') && q.request), 'each with their team as an open sheet');
assert.equal(closedGuesses({ ...board, sheets: 'open' }, factory), undefined, 'open sheets need none');

const a = { op: 'best', choice: 'move 1', policy: [['move 1', 0.6], ['move 2', 0.4]], values: [['move 1', 0.7], ['move 2', 0.6], ['move 3', 0.2]], value: 0.7, p1_win: 0.7, sims: 10, ms: 5 };
const b = { op: 'best', choice: 'move 2', policy: [['move 2', 1]], values: [['move 2', 0.5], ['move 1', 0.3]], value: 0.5, p1_win: 0.5, sims: 20, ms: 5 };
const m = mergeAnswers([a, b]), near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-9, `${x} ${y}`);
assert.equal(m.choice, 'move 2', 'the likeliest play in the average mix');
near(m.policy[0][1], 0.7); near(m.values[0][1], 0.55); near(new Map<string, number>(m.values).get('move 3')!, 0.25); near(m.value, 0.6);
assert.deepEqual([m.sims, m.ms], [30, 10]);
const w = mergeAnswers([a, { error: 'x' }, b], [3000, 500, 1000]);
near(w.value, 0.65); near(new Map<string, number>(w.policy).get('move 1')!, 0.45);
assert.equal(mergeAnswers([{ error: 'x' }, a]).choice, 'move 1', 'a failed guess is left out');
assert.equal(mergeAnswers([{ error: 'x' }, { error: 'y' }]).error, 'x');
const forced = { choice: 'pass', policy: [['pass', 1]], values: [], forced: true };
assert.deepEqual([mergeAnswers([forced, forced]).choice, mergeAnswers([forced, forced]).value], ['pass', undefined]);
console.log(`Closed sheets: ${questions.length} guesses at ${theirs.length} Pokémon, answers merged.`);
