/**
 * How each Pokémon has really done: a rating per Pokémon from the full standings of a regulation's online
 * tournaments (every player's six and record, not just the top cut). A logistic model of each team's wins and losses:
 * its log-odds are the event's average plus the sum of its six ratings, each pulled toward its rating in the regulation
 * before (or toward zero) the less it was seen. Ratings carry over well: Reg M-C's alone predict Reg M-D nearly as well as its own.
 * Together with quick simulated games this predicts the records of players it hasn't seen better than either alone;
 * pairs of Pokémon only added noise (docs/BENCHMARKS.md, "What predicts real results?").
 */
export interface Standing { event: string; species: string[]; wins: number; losses: number }
export interface Results {
  events: number;
  teams: number;
  matches: number;
  /** By Pokémon (Megas separately, "staraptormega"): its rating in log-odds per match, the teams it was on here, and the share of their matches they won. */
  ratings: Record<string, { name: string; rating: number; teams: number; won: number }>;
  /** The six ratings of an average team, summed. */
  average: number;
  /** The same sum for the best tenth of the teams. Real results stop improving about there, so ratings count no further. */
  top: number;
}

/** Seen on fewer teams than this, a Pokémon counts as average. */
const MIN_TEAMS = 8;
/** How much of a rating carries over to the next regulation. */
const CARRY = 0.7;
/** How strongly ratings are pulled toward that start: chosen on held-out players, where 60 to 120 did equally well. */
const PULL = 60;
const round = (v: number) => Math.round(v * 1000) / 1000;
const id = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Solves A x = b for a symmetric positive definite A (Cholesky). */
function solve(A: number[][], b: number[]): number[] {
  const n = b.length, L = A.map(r => r.slice()), x = b.slice();
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = L[i][j];
      for (let k = 0; k < j; k++) s -= L[i][k] * L[j][k];
      L[i][j] = i === j ? Math.sqrt(s) : s / L[j][j];
    }
  }
  for (let i = 0; i < n; i++) { for (let k = 0; k < i; k++) x[i] -= L[i][k] * x[k]; x[i] /= L[i][i]; }
  for (let i = n - 1; i >= 0; i--) { for (let k = i + 1; k < n; k++) x[i] -= L[k][i] * x[k]; x[i] /= L[i][i]; }
  return x;
}

export function rateResults(standings: Standing[], before: Results | null = null): Results | null {
  const start = (s: string) => CARRY * (before?.ratings[s]?.rating || 0);
  const rows = standings.filter(s => s.wins + s.losses > 0);
  const teams = new Map<string, number>(), called = new Map(Object.entries(before?.ratings || {}).map(([s, r]) => [s, r.name])), won = new Map<string, number>(), played = new Map<string, number>();
  const add = (m: Map<string, number>, s: string, n: number) => m.set(s, (m.get(s) || 0) + n);
  for (const r of rows) for (const name of new Set(r.species)) { const s = id(name); called.set(s, name); add(teams, s, 1); add(won, s, r.wins); add(played, s, r.wins + r.losses); }
  // A new regulation without results yet: the last one's ratings are all there is.
  if (!rows.length && before) return { ...before, ratings: Object.fromEntries(Object.entries(before.ratings).map(([s, r]) => [s, { ...r, rating: round(start(s)), teams: 0, won: 0 }])), average: round(CARRY * before.average), top: round(CARRY * before.top) };
  const names = [...teams.keys()].filter(s => teams.get(s)! >= MIN_TEAMS || start(s)).sort(), events = [...new Set(rows.map(r => r.event))];
  if (!names.length) return null;
  const at = new Map(names.map((s, i) => [s, i])), n = names.length + events.length;
  const x = rows.map(r => [...new Set(r.species.map(id))].flatMap(s => at.get(s) ?? []).concat(names.length + events.indexOf(r.event)));
  const first = [...names.map(start), ...events.map(() => 0)];
  let b = first;
  for (let step = 0; step < 8; step++) { // Newton's method; settles in about five
    const pull = b.map((_, i) => (i < names.length ? PULL : 0.05));
    const H = b.map((_, i) => b.map((_, j) => (i === j ? pull[i] : 0))), g = b.map((v, i) => -pull[i] * (v - first[i]));
    rows.forEach((r, k) => {
      const p = 1 / (1 + Math.exp(-x[k].reduce((a, i) => a + b[i], 0))), m = r.wins + r.losses;
      for (const i of x[k]) { g[i] += r.wins - m * p; for (const j of x[k]) H[i][j] += m * p * (1 - p); }
    });
    const d = solve(H, g);
    b = b.map((v, i) => v + d[i]);
  }
  const sums = x.map(r => r.reduce((t, i) => t + (i < names.length ? b[i] : 0), 0)).sort((a, c) => a - c);
  return {
    events: events.length, teams: rows.length, matches: rows.reduce((a, r) => a + r.wins + r.losses, 0),
    ratings: Object.fromEntries(names.map((s, i) => [s, { name: called.get(s)!, rating: round(b[i]), teams: teams.get(s) || 0, won: round((won.get(s) || 0) / (played.get(s) || 1)) }])),
    average: round(sums.reduce((a, v) => a + v, 0) / sums.length),
    top: round(sums[Math.floor(sums.length * 0.9)]),
  };
}

/** A win rate in the quick games and the members' ratings, as one number: the odds of beating an average tournament
 * team's player, both equally good. The weights are near the best for held-out players in both Reg M-C and Reg M-D. */
const PER_WIN_RATE = 0.8, PER_RATING = 0.7;
/** What a team's ratings are worth next to its simulated win rate (0-1), to rank teams by both. */
export function ratingBonus(results: Results | null | undefined, species: string[]): number {
  if (!results) return 0;
  const sum = species.reduce((a, s) => a + (results.ratings[id(s)]?.rating || 0), 0);
  return PER_RATING / PER_WIN_RATE * (Math.min(sum, results.top) - results.average);
}
export function expectedWinRate(winRate: number, bonus: number): number {
  return 1 / (1 + Math.exp(-PER_WIN_RATE * (winRate - 0.5 + bonus)));
}
