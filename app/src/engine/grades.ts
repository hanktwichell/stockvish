/**
 * How good a play was, in chess.com's words. Everything goes by its cost: how many points of win chance (0-100) it gave
 * up against the engine's best, halved when the position is decided either way.
 *
 *   Brilliant !!  the best play, and hardly anyone would find one as good: 3% of players or fewer
 *   Great !       the best play, and at most 10% would
 *   Book          a usual first turn, and a sound one
 *   Best ★        the engine's play, or one it can't tell from it
 *   Good ✓        costs little, or is part of the engine's own mix
 *   Miss          a winning position let go to about even
 *   Mistake ?     costs 7 points or more
 *   Blunder ??    costs 15 points or more
 *
 * What lies between Good and Mistake isn't marked. "Would find" comes from the Engine project's model of human play, so
 * without it (the built-in search) there is no Brilliant, Great or Book. Limits: docs/BENCHMARKS.md.
 */
import { labelMatches, samePokemon } from './replay-board.ts';
import type { Did } from './watch-story.ts';

export type Grade = 'brilliant' | 'great' | 'best' | 'good' | 'book' | 'unmarked' | 'miss' | 'mistake' | 'blunder';
export const GRADES: Grade[] = ['brilliant', 'great', 'best', 'good', 'book', 'unmarked', 'miss', 'mistake', 'blunder'];
export const noGrades = () => Object.fromEntries(GRADES.map(g => [g, 0])) as Record<Grade, number>;

/** Up to where a cost is the engine's noise, Good, and unmarked, and from where a mistake is a blunder. */
export interface Limits { best: number; good: number; mistake: number; blunder: number }
/** The built-in search counts position points. */
export const TS_LIMITS: Limits = { best: 0.75, good: 2, mistake: 4.5, blunder: 9 };
/** The Rust engine counts win-chance points; the Engine project's own cut-offs (engine/src/review.rs). */
export const RUST_LIMITS: Limits = { best: 0.75, good: 2.99, mistake: 6.99, blunder: 14.99 };

/** One of the plays the engine looked at. `mix`: its share of the engine's own mix; `human`: how likely a person plays it; both 0-100. */
export interface Play { labels: string[]; score: number; mix?: number; human?: number }

/** What the play gave up; `decided`: as it counts for the verdict. */
export function costOf(best: number, mine: number): { cost: number; decided: number } {
  const cost = Math.max(0, Math.round((best - mine) * 10) / 10);
  return { cost, decided: (best >= 75 && mine >= 75) || (best <= 25 && mine <= 25) ? cost / 2 : cost };
}
/** Of 100 players, how many would play something about as good as the best, and what the average player gives up. */
export function findable(plays: Play[]): { share: number; usual: number } | null {
  const all = plays.reduce((a, p) => a + (p.human || 0), 0), best = Math.max(...plays.map(p => p.score));
  if (all < 20) return null; // the engine looked at too few of the plays people make
  return {
    share: 100 * plays.reduce((a, p) => a + (p.score >= best - 3 ? p.human || 0 : 0), 0) / all,
    usual: best - plays.reduce((a, p) => a + (p.human || 0) * p.score, 0) / all,
  };
}

export function gradePlay(plays: Play[], mine: Play, limits: Limits, opening = false): Grade {
  const best = Math.max(...plays.map(p => p.score)), { decided } = costOf(best, mine.score), found = findable(plays);
  const top = mine === plays[0] || decided <= limits.best;
  if (top && found && found.usual >= 10 && best > 10 && best < 90 && found.share <= 10) return found.share <= 3 ? 'brilliant' : 'great';
  if (opening && found && decided <= limits.good && plays.filter(p => (p.human || 0) > (mine.human || 0)).length < 10) return 'book';
  if (top) return 'best';
  if (decided <= limits.good || (mine.mix || 0) >= 10) return 'good';
  if (decided <= limits.mistake) return 'unmarked';
  if (best >= 65 && mine.score >= 45 && mine.score < 60) return 'miss';
  return decided <= limits.blunder ? 'mistake' : 'blunder';
}
/** What a play is worth in the accuracy score. */
export function creditOf(grade: Grade, cost: number, limits: Limits): number {
  if (grade === 'good') return 0.85;
  if (grade === 'unmarked') return 0.55;
  if (grade === 'miss') return cost <= limits.blunder ? 0.25 : 0;
  return grade === 'mistake' ? 0.25 : grade === 'blunder' ? 0 : 1;
}

/** One side's turn in a match on video. */
export interface Mark { grade: Grade; cost: number; labels: string[]; best: string[] }
/** How sure the verdict has to be when only part of a play was seen. */
const SURE = 0.8;

/** What was seen of a play, of what each Pokémon did. */
const seenOf = (did: Did[]) => did.filter(d => d.kind === 'move' || d.kind === 'switch');
/** The plays that show like that; none if nothing was seen. */
export function couldBe(plays: Play[], did: Did[]): Play[] {
  const seen = seenOf(did);
  return seen.length ? plays.filter(p => seen.every(d => p.labels.some(l => labelMatches(l, {
    species: d.species, kind: d.kind, move: d.move, switchTo: d.to, targetSpecies: d.target?.species, mega: !!d.mega,
  } as Parameters<typeof labelMatches>[1])))) : [];
}
const weight = (p: Play) => (p.human || 0) + 0.05;
/** The one people would most likely have made, of those it can have been that get this grade. */
export function likeliestPlay(plays: Play[], did: Did[], limits: Limits, grade: Grade, opening = false): Play | null {
  const these = couldBe(plays, did).filter(p => gradePlay(plays, p, limits, opening) === grade);
  return these.length ? these.reduce((a, p) => (weight(p) > weight(a) ? p : a)) : null;
}

/**
 * Grades what was seen of a play. A target nobody could make out, or a Pokémon that fainted before it moved, leaves
 * several plays it can have been: each counts by how likely people are to play it, and one verdict has to stand out.
 */
export function markPlay(plays: Play[], did: Did[], limits: Limits, opening = false): Mark | null {
  const seen = seenOf(did), could = couldBe(plays, did);
  if (!could.length) return null;
  const all = could.reduce((a, p) => a + weight(p), 0), by = new Map<Grade, number>();
  const graded = could.map(p => ({ p, grade: gradePlay(plays, p, limits, opening) }));
  for (const { p, grade } of graded) by.set(grade, (by.get(grade) || 0) + weight(p) / all);
  const [grade, share] = [...by].reduce((a, b) => (b[1] > a[1] ? b : a));
  if (share < SURE) return null;
  const these = graded.filter(x => x.grade === grade).map(x => x.p), sum = these.reduce((a, p) => a + weight(p), 0), best = plays.reduce((a, p) => (p.score > a.score ? p : a));
  return {
    grade, best: best.labels, cost: Math.round(these.reduce((a, p) => a + weight(p) * costOf(best.score, p.score).cost, 0) / sum * 10) / 10,
    labels: seen.map(d => {
      const lines = [...new Set(could.map(p => p.labels.find(l => samePokemon(l.split(': ')[0], d.species))))];
      return lines.length === 1 && lines[0] ? lines[0] : `${d.species}: ${d.kind === 'switch' ? `switch to ${d.to}` : lines[0]?.replace(/^.*?: (Mega Evolve \+ )?/, '$1').replace(/ → .*/, '') || d.move}`;
    }),
  };
}
