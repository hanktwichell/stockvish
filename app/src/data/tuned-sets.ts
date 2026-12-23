/**
 * How much better or worse each Pokémon does with the other sets people run on it, over thousands of quick games in real
 * tournament teams against real tournament teams (src/data/sets/<format>.json, measured by scripts/tune-sets.ts). Most of
 * what a set is worth is the same in any team, and measuring it while someone waits finds little (docs/BENCHMARKS.md).
 */
export interface TunedSet {
  item: string;
  /** Ids, sorted. */
  moves: string[];
  ability: string;
  nature: string;
  /** Win rate over the most common set's in the same games, pulled to the average by how few there were; and its standard error. */
  gain: number;
  error: number;
  n: number;
  /** What the quick player alone said (gain, error), where a strong one has checked since (scripts/check-sets.ts), and its games. */
  quick?: [number, number];
  strong?: number;
}
export interface TunedSets {
  /** Tournament teams it's measured with, and games played. */
  teams: number;
  games: number;
  /** `base`: the most common set (its item, then its moves), which the others are measured against. */
  pokemon: Record<string, { base: string; sets: TunedSet[] }>;
}
/**
 * Stat points that win more games than a set's usual ones (src/data/spreads/<format>.json, from scripts/tune-spreads.ts),
 * by Pokémon and setKey. Lists show natures but no points, so the usual ones are a guess, and some guesses are poor.
 */
export interface TunedSpread {
  /** What it was measured against, and what to run: "Adamant:32/32/0/0/2/0". */
  usual: string;
  best: string;
  /** What that wins over the usual points, over all games the Pokémon is brought to, and its standard error. */
  gain: number;
  error: number;
}
export interface TunedSpreads {
  games: number;
  /** Sets measured; only those with something better are listed. */
  measured: number;
  /** What the checking games won, from what the search had said: from + slope x that, and the variance left over. */
  trust?: { slope: number; from: number; spread: number };
  pokemon: Record<string, Record<string, TunedSpread>>;
}

const id = (x: string) => (x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** The same for the same item and moves. */
export const setKey = (item: string, moves: string[]): string => `${id(item)}: ${moves.map(id).sort().join(' ')}`;

/** A smaller gain than this shows as +0: no reason to change a set. */
export const LEAST_GAIN = 0.0005;

/** What a team with the usual moves wins over its quick games' result, per unit of SetFactory.usualness (docs/BENCHMARKS.md). */
export const USUAL = 0.25;
