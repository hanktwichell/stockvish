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
}
export interface TunedSets {
  /** Tournament teams it's measured with, and games played. */
  teams: number;
  games: number;
  /** `base`: the most common set (its item, then its moves), which the others are measured against. */
  pokemon: Record<string, { base: string; sets: TunedSet[] }>;
}
const id = (x: string) => (x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
/** The same for the same item and moves. */
export const setKey = (item: string, moves: string[]): string => `${id(item)}: ${moves.map(id).sort().join(' ')}`;

/** What a team with the usual moves wins over its quick games' result, per unit of SetFactory.usualness (docs/BENCHMARKS.md). */
export const USUAL = 0.25;
