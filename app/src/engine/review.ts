/**
 * Game review: run the move search on every turn of a replay from one player's side (as they saw
 * it, under closed sheets unless the game had open team sheets) and grade each play against the
 * engine's best, the way a chess engine annotates a game.
 *
 * Grades use "regret": how many position points (0-100, 50 = even) the engine thinks the played move
 * gave up against its best play, halved when the position is already decided (both above 75 or both
 * below 25). Doubles turns are mixed strategies, so a play the equilibrium mixes in (mix ≥ 10%) is
 * never graded below Good.
 *
 * With `rust`, the Engine project's simulator ranks each turn instead (its `best` op, through
 * positionLog()). It can't be asked about one play the way bestMove()'s `include` can, so a play
 * outside the choices its search explored isn't graded.
 */
import type { SetFactory } from '../data/sets.ts';
import type { ReplayData, ReplayAction } from '../data/replay.ts';
import { inferReplaySets, boardFromReplay, labelMatches } from './replay-board.ts';
import { bestMove, type Quality } from './search.ts';
import { rustBoardRanking, type RustEngine } from './rust-search.ts';

export type Grade = 'best' | 'excellent' | 'good' | 'inaccuracy' | 'mistake' | 'blunder';
export const GRADE_LIMITS: [Grade, number][] = [['excellent', 0.75], ['good', 2], ['inaccuracy', 4.5], ['mistake', 9], ['blunder', Infinity]];
/**
 * The Rust engine's review is in win-chance points, and the Engine project measured how much of its losses show up in
 * the games that followed (engine/docs/ENGINE.md, Dec 21): under 15 points mostly noise (its best is the max of ~50
 * noisy values, so best minus played is biased up), 15-30 a few points, 30 or more about as called. So under 15 is at
 * worst an Inaccuracy, and only 30+ is a Blunder.
 */
export const RUST_GRADE_LIMITS: [Grade, number][] = [['excellent', 3], ['good', 7], ['inaccuracy', 15], ['mistake', 30], ['blunder', Infinity]];
/**
 * The same study: the engine prices a human's Protect or switch as an 11-12 point loss on average, and none of it
 * shows up in the games. A play with a Protect-type move or a switch gets this many points back before grading.
 */
export const RUST_DEFENSIVE_ALLOWANCE = 10;
const DEFENSIVE = /: (?:Protect|Detect|Spiky Shield|King's Shield|Baneful Bunker|Silk Trap|Burning Bulwark|Obstruct)\b|: switch to /;
/** Does this play (one label per Pokémon) protect or switch? */
export const isDefensive = (labels: string[]) => labels.some(l => DEFENSIVE.test(l));

export interface ReviewTurn {
  turn: number;
  played: ReplayAction[];
  playedLabels?: string[];
  engine?: string[];
  /** The position's value (0-100, 50 = even) for the reviewed side with the engine's best play: the eval graph. */
  engineScore?: number;
  playedScore?: number;
  regret?: number;
  /** Points given back before grading (Rust engine: a Protect or switch, see RUST_DEFENSIVE_ALLOWANCE). */
  allowance?: number;
  rank?: number;
  grade?: Grade;
  /** Why this turn wasn't graded. */
  skipped?: string;
}
/** Review with the Engine project's simulator: `ms` of search per turn. */
export interface RustReview { engine: RustEngine; ms: number }
export interface ReviewResult {
  player: string;
  side: 0 | 1;
  turns: ReviewTurn[];
  /** 0-100: share of graded turns that were best / excellent / good, with partial credit below. */
  accuracy: number | null;
  counts: Record<Grade, number>;
  /** Did the reviewed side win? (null if the log has no winner.) Ends the eval graph at 100 or 0. */
  won: boolean | null;
  ms: number;
  /** Which search ranked the turns. */
  engine?: 'ts' | 'rust';
}

export function gradeOf(regret: number, rank: number, mix: number, limits: [Grade, number][] = GRADE_LIMITS): Grade {
  if (rank === 0 || regret <= 0.05) return 'best';
  if (mix >= 10) return regret <= limits[0][1] ? 'excellent' : 'good';
  return limits.find(([, lim]) => regret <= lim)![0];
}
const CREDIT: Record<Grade, number> = { best: 1, excellent: 1, good: 0.85, inaccuracy: 0.55, mistake: 0.25, blunder: 0 };

export async function reviewGame(r: ReplayData, side: 0 | 1, factory: SetFactory, quality: Quality,
  onProgress?: (msg: string, frac: number) => void, maxTurns = Infinity, rust?: RustReview): Promise<ReviewResult> {
  const t0 = Date.now();
  const sets = inferReplaySets(r, factory);
  const sheets = r.sets[1 - side] ? 'open' : 'closed';
  const turns: ReviewTurn[] = [];
  const counts: Record<Grade, number> = { best: 0, excellent: 0, good: 0, inaccuracy: 0, mistake: 0, blunder: 0 };
  for (let t = 1; t <= Math.min(r.turns.length, maxTurns); t++) {
    onProgress?.(`Reviewing turn ${t} of ${r.turns.length}`, (t - 1) / r.turns.length);
    const snap = r.turns[t - 1];
    const played = snap.actions[side];
    const actors = snap.sides[side].mons.filter(m => m.slot !== null && !m.fainted).length;
    const entry: ReviewTurn = { turn: t, played };
    turns.push(entry);
    if (!played.length) { entry.skipped = 'No choice recorded (nothing to do, or the game ended).'; continue; }
    // A turn where a Pokémon never acted can't be graded, but it still gets a position score for the graph.
    const gradable = played.length >= actors;
    const matchesPlayed = (labels: string[]) => played.every(x => labels.some(l => labelMatches(l, x)));
    try {
      const board = boardFromReplay(r, t, side, sets, sheets);
      let best: { labels: string[]; score: number }, mine: { labels: string[]; score: number; rank: number; mix: number } | undefined;
      if (rust) {
        const ranked = (await rustBoardRanking(rust.engine, board, factory, rust.ms)).best;
        best = ranked[0];
        if (!best) throw new Error('no choices ranked');
        mine = ranked.find(x => matchesPlayed(x.labels));
      } else {
        const res = await bestMove(board, quality, undefined, gradable ? { top: 3, include: matchesPlayed } : { top: 3 });
        best = res.best[0];
        mine = res.included?.[0];
      }
      entry.engine = best.labels;
      entry.engineScore = best.score;
      if (!gradable) { entry.skipped = "A Pokémon didn't get to act (fainted first, flinched, asleep...), so its choice isn't in the log."; continue; }
      if (!mine) { entry.skipped = rust ? "The Rust engine's search didn't explore this play, so it can't grade it." : "The engine couldn't reproduce this play (an effect or forme it doesn't model)."; continue; }
      entry.playedLabels = mine.labels;
      entry.playedScore = mine.score;
      entry.rank = mine.rank;
      entry.regret = Math.max(0, Math.round((best.score - mine.score) * 10) / 10);
      // In a decided position (both plays clearly winning or clearly losing) a slip matters less.
      const decided = (best.score >= 75 && mine.score >= 75) || (best.score <= 25 && mine.score <= 25);
      let graded = entry.regret;
      if (rust && isDefensive(mine.labels) && graded > 0) {
        entry.allowance = Math.min(graded, RUST_DEFENSIVE_ALLOWANCE);
        graded -= entry.allowance;
      }
      entry.grade = gradeOf(decided ? graded / 2 : graded, mine.rank, mine.mix, rust ? RUST_GRADE_LIMITS : GRADE_LIMITS);
      counts[entry.grade]++;
    } catch (e: any) {
      entry.skipped = `Search failed: ${e.message}`;
    }
  }
  const graded = turns.filter(t => t.grade);
  const accuracy = graded.length ? Math.round(graded.reduce((a, t) => a + CREDIT[t.grade!], 0) / graded.length * 100) : null;
  const won = r.winner ? r.winner === r.players[side] : null;
  return { player: r.players[side], side, turns, accuracy, counts, won, ms: Date.now() - t0, engine: rust ? 'rust' : 'ts' };
}
