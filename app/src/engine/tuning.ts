/**
 * Tunable engine weights. Defaults are the shipped values; the benchmark can try others without
 * code changes, e.g. VGC_TUNE='{"stallFactor":1}' npm run benchmark (worker threads inherit it).
 */
export const TUNE = {
  /** Value multiplier for an active Pokémon that Protected this turn (its next Protect will likely fail). */
  stallFactor: 0.96,
  /** Candidate screening: also add the best joint play for every individual option not yet covered (1) or cap at 2k (0). */
  coverAllOptions: 1,
  /** Screening: how many of the opponent's best screened replies our options are also tested against. */
  screenReplies: 3,
  /** Extra candidates per side on top of the quality preset's k. */
  kBonus: 0,
  /** Second-turn lookahead: weight of the turn-2 game's value against the one-turn value (0 = off, 1 = turn 2 only). */
  lookaheadWeight: 0.85,
  /** Common random numbers in the payoff matrix and lookahead (1) or independent seeds per cell (0). */
  crn: 1,
  /** Eval weight per remaining turn of Tailwind / Trick Room. */
  speedCtl: 0.06,
  /** 1 = scale Tailwind's value by the speed matchups it flips (0.5x-1.5x). */
  tailwindFlip: 0,
  ...(JSON.parse(process.env.VGC_TUNE || '{}') as Record<string, number>),
};
