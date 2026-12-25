/** How many games the group's average counts for when a win rate is pulled toward it. True win rates of finalists spread by about 9 points, which makes 30 games worth as much as knowing the group. */
const GROUP_GAMES = 30;

/** Win rates from summed results and game counts, each pulled toward the group's average the fewer games it rests on. */
export function pulled(sum: number[], count: number[]): number[] {
  const group = sum.reduce((a, s, t) => a + (count[t] ? s / count[t] : 0.5), 0) / sum.length;
  return sum.map((s, t) => (s + GROUP_GAMES * group) / (count[t] + GROUP_GAMES));
}

/** A round of a race: games per opponent, and whether the better player plays them (MatchItem.wide). */
export type Round = number | { wide: number };
/** Results summed over a team's games, by who played them. */
export interface Tally { sum: number[]; count: number[] }

/**
 * What both players together say of each team. The quick player misjudges a team by 2 points however many games it plays,
 * the better one by nothing measurable (docs/BENCHMARKS.md), so with few games luck decides which to believe, and with
 * many the better one counts for more. Teams the finder puts in its last race truly differ by about 3.6 points.
 * All in the better player's win rates: it scores the same teams a little higher or lower overall.
 */
const SPREAD = 0.036, MISJUDGED = 0.02, LUCK = 0.245;
export function combined(quick: Tally, wide: Tally): number[] {
  const group = quick.sum.reduce((a, s, t) => a + s / Math.max(1, quick.count[t]), 0) / quick.sum.length;
  const first = quick.sum.map((s, t) => {
    const p = 1 / SPREAD ** 2, q = quick.count[t] ? 1 / (MISJUDGED ** 2 + LUCK / quick.count[t]) : 0;
    return { rate: (group * p + (q && (s / quick.count[t]) * q)) / (p + q), sure: p + q };
  });
  const both = first.flatMap((x, t) => (wide.count[t] ? [{ off: wide.sum[t] / wide.count[t] - x.rate, w: 1 / (1 / x.sure + LUCK / wide.count[t]) }] : []));
  const shift = both.reduce((a, x) => a + x.off * x.w, 0) / (both.reduce((a, x) => a + x.w, 0) || 1);
  return first.map((x, t) => {
    const w = wide.count[t] / LUCK;
    return (x.rate * x.sure + (w && (wide.sum[t] / wide.count[t] - shift) * w)) / (x.sure + w) + shift;
  });
}

/**
 * Spend test games where they matter: every team plays a first round, then only the better half
 * plays the next, longer one, and so on (successive halving), with two left for the last round.
 *
 * Ranked at the end by win rate, each pulled toward the group's average the fewer games it rests on:
 * 60% over 16 games is weaker evidence than 56% over 200.
 *
 * `bonus` is what else is known about each team, in win rate; ranking counts it on top of the games.
 *
 * A generator, so the caller plays the games however it likes: it yields who plays which game
 * numbers (lo..hi-1 against every opponent), and which player, and takes each team's results; it returns the ranking,
 * with those pulled win rates.
 */
export function* race(n: number, rounds: Round[], bonus: number[] = new Array(n).fill(0)): Generator<{ teams: number[]; lo: number; hi: number; wide: boolean }, { i: number; rate: number }[], number[][]> {
  const all = Array.from({ length: n }, (_, i) => i), none = (): Tally => ({ sum: new Array(n).fill(0), count: new Array(n).fill(0) });
  const quick = none(), better = none();
  // Teams still in have all played the same games.
  const now = (t: number) => (quick.count[t] ? quick.sum[t] / quick.count[t] : 0.5);
  const rates = () => (better.count.some(Boolean) ? combined(quick, better) : pulled(quick.sum, quick.count));
  let alive = all, lo = 0;
  for (const [k, round] of rounds.entries()) {
    const wide = typeof round !== 'number', more = wide ? round.wide : round;
    if (k) {
      const r = better.count.some(Boolean) ? rates() : all.map(now);
      alive = [...alive].sort((a, b) => r[b] + bonus[b] - r[a] - bonus[a]).slice(0, Math.max(2, Math.ceil(alive.length / 2)));
    }
    const results = yield { teams: alive, lo, hi: lo + more, wide }, to = wide ? better : quick;
    lo += more;
    alive.forEach((t, i) => { for (const v of results[i]) if (!Number.isNaN(v)) { to.sum[t] += v; to.count[t]++; } });
  }
  const rate = rates();
  return all.map(i => ({ i, rate: rate[i] })).sort((a, b) => b.rate + bonus[b.i] - a.rate - bonus[a.i]);
}
