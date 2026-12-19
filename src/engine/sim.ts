/**
 * The units of simulation work the search farms out to worker threads. They are plain functions so
 * they can also run on the main thread (tests, single-threaded fallback).
 */
import type { PSBattle } from '../ps.ts';
import { restoreBattle, createBattle, type ConcreteBoard } from './state.ts';
import { evaluate } from './eval.ts';
import { policyChoice, playout } from './policy.ts';
import { makeRng } from '../data/sets.ts';

export type PairItem = [string, string, number];

function seedBattle(b: PSBattle, seed: number) {
  const s = (n: number) => ((seed * n + 0x9e37) >>> 0) % 65536;
  b.prng.setSeed(`${s(2654435761)},${s(40503)},${s(69069)},${s(1103515245)}`);
}

/** Resolve replacement switches after KOs so the evaluation sees the next turn's board. */
function settleForcedSwitches(b: PSBattle, seed: number) {
  const rng = makeRng(seed ^ 0x5bd1e995);
  for (let i = 0; i < 3 && !b.ended; i++) {
    const r0 = b.sides[0].activeRequest, r1 = b.sides[1].activeRequest;
    if (!r0?.forceSwitch && !r1?.forceSwitch) return;
    const c0 = r0?.forceSwitch ? policyChoice(b, 0, rng) : '';
    const c1 = r1?.forceSwitch ? policyChoice(b, 1, rng) : '';
    b.makeChoices(c0, c1);
  }
}

/** Play one turn with the given choices, then score the position (side 0's view, -1..1). */
export function evalPairs(json: string, pairs: PairItem[], extraTurns = 0): number[] {
  return pairs.map(([c0, c1, seed]) => {
    const b = restoreBattle(json);
    seedBattle(b, seed);
    try {
      b.makeChoices(c0, c1);
      settleForcedSwitches(b, seed);
      if (extraTurns > 0) {
        const rng = makeRng(seed);
        for (let t = 0; t < extraTurns && !b.ended; t++) {
          b.makeChoices(policyChoice(b, 0, rng, { temperature: 0.02 }), policyChoice(b, 1, rng, { temperature: 0.02 }));
          settleForcedSwitches(b, seed + t);
        }
      }
    } catch {
      return NaN;
    }
    return evaluate(b);
  });
}

/** Play one turn with the given choices, then let the heuristic players finish the game. 1 = side 0 wins. */
export function rolloutPairs(json: string, pairs: PairItem[]): number[] {
  return pairs.map(([c0, c1, seed]) => {
    const b = restoreBattle(json);
    seedBattle(b, seed);
    try {
      b.makeChoices(c0, c1);
    } catch {
      return NaN;
    }
    return playout(b, makeRng(seed)).result;
  });
}

export interface GameItem {
  board: ConcreteBoard;
  seed: number;
}
/** Full games from given leads (team preview already decided). 1 = side 0 wins. */
export function playGames(items: GameItem[]): number[] {
  return items.map(({ board, seed }) => {
    try {
      const b = createBattle(board, [seed % 65536, (seed >>> 3) % 65536, 77, 131]);
      return playout(b, makeRng(seed), 30).result;
    } catch (e) {
      if (process.env.VGC_DEBUG) console.error('playGames', e);
      return NaN;
    }
  });
}
