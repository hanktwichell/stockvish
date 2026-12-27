/**
 * Game review: run the move search on every turn of a replay from one player's side (as they saw
 * it, under closed sheets unless the game had open team sheets) and grade each play against the
 * engine's best, the way a chess engine annotates a game.
 *
 * Grades (grades.ts) go by what the played move gave up against the engine's best, in points of the position (0-100,
 * 50 = even). With the Rust engine, its model of human play says which plays few would have found.
 *
 * With `rust`, the Engine project's simulator ranks each turn instead (its `best` op, through
 * positionLog()), and is asked to rank the played move too: its search leaves out plays it thinks can't be right,
 * such as not Mega Evolving. An engine build that can't be asked leaves those ungraded.
 */
import type { SetFactory } from '../data/sets.ts';
import type { ReplayData, ReplayAction } from '../data/replay.ts';
import { inferReplaySets, boardFromReplay, labelMatches } from './replay-board.ts';
import { bestMove, type Quality } from './search.ts';
import { rustBoardRanking, type RustEngine } from './rust-search.ts';
import { positionLog, priorFromPolicy } from './position-log.ts';
import { costOf, creditOf, gradePlay, markPlay, noGrades, RUST_LIMITS, TS_LIMITS, type Grade, type Play } from './grades.ts';

export interface ReviewTurn {
  turn: number;
  played: ReplayAction[];
  playedLabels?: string[];
  engine?: string[];
  /** The position's value (0-100, 50 = even) for the reviewed side with the engine's best play: the eval graph. */
  engineScore?: number;
  playedScore?: number;
  regret?: number;
  rank?: number;
  grade?: Grade;
  /** Why this turn wasn't graded. */
  skipped?: string;
  /** What the engine compared, best first, when asked to keep it. */
  plays?: Play[];
}
/** Review with the Engine project's simulator: `ms` of search per turn. */
export interface RustReview { engine: RustEngine; ms: number }
export interface ReviewResult {
  player: string;
  side: 0 | 1;
  turns: ReviewTurn[];
  /** 0-100: how much of the graded turns was played well, with partial credit for small slips. */
  accuracy: number | null;
  /** The graded turns' credits added up. */
  credit: number;
  counts: Record<Grade, number>;
  /** Did the reviewed side win? (null if the log has no winner.) Ends the eval graph at 100 or 0. */
  won: boolean | null;
  ms: number;
  /** Which search ranked the turns. */
  engine?: 'ts' | 'rust';
  /** The turns that look like they gave up the most, worst first: where a guided review (guided.ts) looks again. */
  key: number[];
}
/** Only some turns, keeping every play compared on them. */
export interface ReviewOnly { turns: number[]; top: number }
/** How many turns a guided review looks at again: more than it shows, as some won't hold up. */
const KEY_TURNS = 5;

export async function reviewGame(r: ReplayData, side: 0 | 1, factory: SetFactory, quality: Quality,
  onProgress?: (msg: string, frac: number) => void, maxTurns = Infinity, rust?: RustReview, only?: ReviewOnly): Promise<ReviewResult> {
  const t0 = Date.now();
  const sets = inferReplaySets(r, factory);
  const sheets = r.sets[1 - side] ? 'open' : 'closed';
  const turns: ReviewTurn[] = [];
  const counts = noGrades(), limits = rust ? RUST_LIMITS : TS_LIMITS;
  let credit = 0;
  for (let t = 1; t <= Math.min(r.turns.length, maxTurns); t++) {
    if (only && !only.turns.includes(t)) continue;
    onProgress?.(only ? `Looking longer at turn ${t}` : `Reviewing turn ${t} of ${r.turns.length}`, only ? turns.length / only.turns.length : (t - 1) / r.turns.length);
    const snap = r.turns[t - 1];
    const played = snap.actions[side];
    const actors = snap.sides[side].mons.filter(m => m.slot !== null && !m.fainted && !m.commanding).length;
    const entry: ReviewTurn = { turn: t, played };
    turns.push(entry);
    if (!played.length) { entry.skipped = 'No choice recorded (nothing to do, or the game ended).'; continue; }
    // A turn where a Pokémon never acted can't be graded, but it still gets a position score for the graph.
    const forced = played.some(x => x.forced), gradable = played.length >= actors && !forced;
    const matchesPlayed = (labels: string[]) => played.every(x => labels.some(l => labelMatches(l, x)));
    try {
      const board = boardFromReplay(r, t, side, sets, sheets);
      let best: Play, mine: (Play & { rank: number }) | undefined, plays: Play[];
      if (rust) {
        const ranked = (await rustBoardRanking(rust.engine, board, factory, rust.ms, undefined, gradable ? matchesPlayed : undefined)).best;
        best = ranked[0];
        if (!best) throw new Error('no choices ranked');
        const human = await humanPlays(rust.engine, board, factory);
        plays = ranked.map(x => ({ ...x, human: 100 * (human[x.labels.join(' / ')] || 0) }));
        mine = (plays as (Play & { rank: number })[]).find(x => matchesPlayed(x.labels));
      } else {
        const res = await bestMove(board, quality, undefined, gradable ? { top: only?.top || 3, include: matchesPlayed } : { top: only?.top || 3 });
        best = res.best[0];
        mine = res.included?.[0];
        plays = mine?.rank === 0 ? [mine, ...res.best.slice(1)] : res.best;
        if (only && mine && !plays.includes(mine)) plays = [...plays.filter(p => p.labels.join() !== mine!.labels.join()), mine];
      }
      entry.engine = best.labels;
      entry.engineScore = best.score;
      if (only) entry.plays = plays;
      if (forced) { entry.skipped = "Encore hit before a Pokémon moved and changed its move, so its choice isn't in the log."; continue; }
      if (!gradable) { entry.skipped = "A Pokémon didn't get to act (fainted first, flinched, asleep...), so its choice isn't in the log."; continue; }
      if (!mine) { entry.skipped = rust ? "Stockvish Dragonite couldn't be asked about this play (an effect it doesn't model, or an older build of it)." : "The engine couldn't reproduce this play (an effect or forme it doesn't model)."; continue; }
      entry.playedLabels = mine.labels;
      entry.playedScore = mine.score;
      entry.rank = mine.rank;
      let { cost, decided } = costOf(best.score, mine.score);
      if (played.some(x => x.unsure) && plays.filter(p => matchesPlayed(p.labels)).length > 1) {
        // It can have been aimed at either of two: both have to come to the same verdict.
        const mark = markPlay(plays, played.map(x => ({ side, species: x.species, kind: x.kind, move: x.move, to: x.switchTo, mega: x.mega, target: x.unsure || !x.targetSpecies ? undefined : { side: 1 - side as 0 | 1, species: x.targetSpecies } })), limits, t === 1);
        if (!mark) { delete entry.rank; delete entry.playedScore; entry.skipped = "The log doesn't show which of the two it was aimed at (Follow Me, or the other one had just fainted), and that decides the verdict."; continue; }
        entry.playedLabels = mark.labels; entry.regret = cost = decided = mark.cost; entry.grade = mark.grade; delete entry.rank;
      } else {
        entry.regret = cost;
        entry.grade = gradePlay(plays, mine, limits, t === 1);
      }
      credit += creditOf(entry.grade, decided, limits);
      counts[entry.grade]++;
    } catch (e: any) {
      entry.skipped = `Search failed: ${e.message}`;
    }
  }
  const graded = turns.filter(t => t.grade);
  const accuracy = graded.length ? Math.round(credit / graded.length * 100) : null;
  const key = turns.filter(t => t.grade === 'miss' || t.grade === 'mistake' || t.grade === 'blunder')
    .sort((a, b) => (b.regret || 0) - (a.regret || 0)).slice(0, KEY_TURNS).map(t => t.turn);
  const won = r.winner ? r.winner === r.players[side] : null;
  return { player: r.players[side], side, turns, accuracy, credit, counts, won, ms: Date.now() - t0, engine: rust ? 'rust' : 'ts', key };
}

/** How likely a person is to make each play, by its labels; nothing where the engine build can't say. */
export async function humanPlays(engine: RustEngine, board: Parameters<typeof positionLog>[0], factory: SetFactory): Promise<Record<string, number>> {
  const pos = positionLog(board, factory);
  const out = await engine.ask({ op: 'policy', who: 'self', log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, top: 300 }).catch(() => null);
  return out?.op === 'policy' && Array.isArray(out.policy) ? priorFromPolicy(pos, 'self', out.policy) : {};
}
