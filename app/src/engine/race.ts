/** How many games the group's average counts for when a win rate is pulled toward it. True win rates of finalists spread by about 9 points, which makes 30 games worth as much as knowing the group. */
const GROUP_GAMES = 30;

/**
 * Spend test games where they matter: every team plays a first round, then only the better half
 * plays the next, longer one, and so on (successive halving), with two left for the last round.
 *
 * Ranked at the end by win rate, each pulled toward the group's average the fewer games it rests on:
 * 60% over 16 games is weaker evidence than 56% over 200.
 *
 * A generator, so the caller plays the games however it likes: it yields who plays which game
 * numbers (lo..hi-1 against every opponent) and takes each team's results; it returns the ranking.
 */
export function* race(n: number, rounds: number[]): Generator<{ teams: number[]; lo: number; hi: number }, number[], number[][]> {
  const all = Array.from({ length: n }, (_, i) => i);
  const sum = new Array(n).fill(0), count = new Array(n).fill(0);
  const rate = (t: number) => (count[t] ? sum[t] / count[t] : 0.5);
  let alive = all, lo = 0;
  for (const [k, more] of rounds.entries()) {
    if (k) alive = [...alive].sort((a, b) => rate(b) - rate(a)).slice(0, Math.max(2, Math.ceil(alive.length / 2)));
    const results = yield { teams: alive, lo, hi: lo + more };
    lo += more;
    alive.forEach((t, i) => { for (const v of results[i]) if (!Number.isNaN(v)) { sum[t] += v; count[t]++; } });
  }
  const group = all.reduce((a, t) => a + rate(t), 0) / n;
  const adjusted = (t: number) => (sum[t] + GROUP_GAMES * group) / (count[t] + GROUP_GAMES);
  return all.sort((a, b) => adjusted(b) - adjusted(a));
}
