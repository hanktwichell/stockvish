/**
 * Team preview by quick games (fast-games.ts): every way to bring four and lead two plays the same games against what
 * people tend to bring with the opposing team, and the better ones play on. docs/BENCHMARKS.md has how it compares
 * with the engines' own previews.
 */
import { toID, type PokemonSet } from '../ps.ts';
import { exportTeam, makeRng, type SetFactory } from '../data/sets.ts';
import { getPool } from './pool.ts';
import { completeSet } from './worlds.ts';
import type { PickItem } from './fast-games.ts';
import { learnPicks, type SeenGame } from './opp-history.ts';

/** Two leads, then two behind, as places in the team (0-5). */
export type Plan = [number, number, number, number];

/** Every plan for a team of six, in the order games/ numbers them (tyranitar's bring::plans). */
export const PLANS: Plan[] = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = 0; c < 6; c++) for (let d = c + 1; d < 6; d++) {
  if (![a, b].includes(c) && ![a, b].includes(d)) PLANS.push([a, b, c, d]);
}

/** Each round: how many plans still play, and for how many games. */
const ROUNDS: [number, number][] = [[90, 8], [40, 16], [16, 32], [6, 80]];
/** Closed sheets: guesses at their team, taking turns. */
const GUESSES = 16;
/** And how many teams stand for an open sheet's likely stat points. */
const LIKELY = 8;
/** Games' worth of trust in what a plan's leads and backs do in the other plans. */
const PRIOR = 24;

/**
 * Quick games overstate an edge: over 893 real battles, players whose bring and lead won 79% of them won 64%. A win
 * chance is their log-odds times this (0.44, give or take 0.16).
 */
const REAL = 0.44;
export const realChance = (p: number) => 1 / (1 + ((1 - p) / p) ** REAL);

/** What each Pokémon adds as a lead and from the back (12 numbers around the mean), fitted over all plans, and each plan's rate pulled toward that. */
export function smoothPlans(sum: number[], count: number[]): number[] {
  const mean = sum.reduce((a, b) => a + b, 0) / Math.max(1, count.reduce((a, b) => a + b, 0));
  const parts = PLANS.map(([a, b, c, d]) => [a, b, 6 + c, 6 + d]), w = new Array<number>(12).fill(0);
  for (let pass = 0; pass < 60; pass++) for (let j = 0; j < 12; j++) {
    let a = 0, b = 4;
    parts.forEach((x, i) => {
      if (!count[i] || !x.includes(j)) return;
      a += sum[i] - count[i] * (mean + x.reduce((t, k) => t + (k === j ? 0 : w[k]), 0));
      b += count[i];
    });
    w[j] = a / b;
  }
  return parts.map((x, i) => (sum[i] + PRIOR * (mean + x.reduce((t, k) => t + w[k], 0))) / (count[i] + PRIOR));
}

/** How often they bring each plan, from [["team 3426", 0.12], ...] (1-based, leads first). Without an answer any plan is as likely. */
export function planWeights(policy: [string, number, ...unknown[]][] | undefined): number[] {
  const w = new Array<number>(PLANS.length).fill(0);
  for (const [choice, p] of policy || []) {
    const [a, b, c, d] = (String(choice).match(/\d/g) || []).map(x => Number(x) - 1);
    const i = PLANS.findIndex(x => x[0] === Math.min(a, b) && x[1] === Math.max(a, b) && x[2] === Math.min(c, d) && x[3] === Math.max(c, d));
    if (i >= 0 && p > 0) w[i] += p;
  }
  return w.some(x => x > 0) ? w : w.fill(1);
}

/** An open sheet's team: with what a match has given away about its stat points, several teams that share them out by their weights. */
export function likelyTeams(theirs: PokemonSet[], seed = 1): PokemonSet[][] {
  if (!theirs.some(s => (s.spreads?.length || 0) > 1)) return [theirs];
  const rng = makeRng(seed * 100 + 57), shift = theirs.map(() => rng()), step = theirs.map(() => [1, 3, 5, 7][Math.floor(rng() * 4)]);
  return Array.from({ length: LIKELY }, (_, g) => theirs.map((s, i) => {
    if (!s.spreads?.length) return s;
    // Each Pokémon goes through its spreads in its own order, so every one comes up as often as it should.
    let left = ((g * step[i]) % LIKELY + shift[i]) / LIKELY;
    return { ...s, evs: (s.spreads.find(x => (left -= x.w) < 0) || s.spreads[0]).evs };
  }));
}

export interface QuickPreview {
  /** Best first. Win chance in %, scaled to real battles. */
  picks: { lead: string[]; back: string[]; winChance: number; games: number }[];
  /** The pick asked about in `last`, however it did. */
  last?: { lead: string[]; back: string[]; winChance: number; games: number };
  /** What they're likely to bring, likeliest first: the six best guesses. Likelihood in %. */
  theirs: { lead: string[]; back: string[]; mix: number }[];
  games: number;
  /** Closed sheets: how many guesses at their team it played against. */
  guesses: number;
  ms: number;
}

/**
 * Your picks ranked. `theirs`: their open sheet, or on closed sheets just the species (`closed`). `policy`: what people
 * bring with their team. `seen`: games against this opponent before, which count toward what they bring now. `last`: a pick
 * of yours (last game's) to play every round, so it's judged as well as the best. Null when the quick games lack
 * something in a team, or it isn't six Pokémon.
 */
export async function quickPreview(factory: SetFactory, mine: PokemonSet[], theirs: PokemonSet[], closed: boolean, policy?: [string, number][],
  opts: { scale?: number; seed?: number; seen?: SeenGame[]; last?: { lead: string[]; back: string[] } } = {}): Promise<QuickPreview | null> {
  const t0 = Date.now(), { scale = 1, seed = 1 } = opts;
  if (mine.length !== 6 || theirs.length !== 6) return null;
  const species = theirs.map(s => s.species);
  const guess = (g: number) => {
    const rng = makeRng(seed * 100 + g + 1), used = new Set<string>();
    return species.map(sp => {
      const s = factory.sampleSet(sp, rng, { team: species }, used);
      if (s.item) used.add(toID(s.item));
      return s;
    });
  };
  const teams = closed ? Array.from({ length: GUESSES }, (_, g) => exportTeam(guess(g))) : likelyTeams(theirs, seed).map(t => exportTeam(t.map(s => completeSet(s, factory))));
  const a = exportTeam(mine.map(s => completeSet(s, factory))), weights = learnPicks(planWeights(policy), species, opts.seen || []);
  const sum = new Array<number>(PLANS.length).fill(0), count = new Array<number>(PLANS.length).fill(0);
  const mineAt = (names: string[] = []) => names.map(n => mine.findIndex(s => toID(s.species) === toID(n))).sort((x, y) => x - y);
  const [l, b] = [mineAt(opts.last?.lead), mineAt(opts.last?.back)], last = PLANS.findIndex(p => l.length === 2 && b.length === 2 && [...l, ...b].every((x, i) => x === p[i]));
  let alive = PLANS.map((_, i) => i), rate: number[] = [], game = 0;
  for (const [left, base] of ROUNDS) {
    if (rate.length) alive = alive.sort((x, y) => rate[y] - rate[x]).slice(0, left);
    if (last >= 0 && !alive.includes(last)) alive.push(last);
    const items: PickItem[] = Array.from({ length: Math.max(1, Math.round(base * scale)) }, () => ({ a, b: teams[game % teams.length], plans: alive, weights, seed, game: game++ }));
    const out = await getPool().run({ type: 'picks', key: 'picks' }, items);
    out.forEach((v, k) => { if (!Number.isNaN(v)) { sum[alive[k % alive.length]] += v; count[alive[k % alive.length]]++; } });
    // Only guesses with something the games lack are left out; your team or their sheet leaves nothing.
    if (!count[alive[0]]) return null;
    rate = smoothPlans(sum, count);
  }
  const name = (i: number) => factory.dex.species.get(mine[i].species).name;
  const theirName = (i: number) => factory.dex.species.get(species[i]).name;
  const pick = (i: number) => ({ lead: PLANS[i].slice(0, 2).map(name), back: PLANS[i].slice(2).map(name), winChance: Math.round(realChance(rate[i]) * 1000) / 10, games: count[i] });
  return {
    picks: alive.sort((x, y) => rate[y] - rate[x]).slice(0, ROUNDS[ROUNDS.length - 1][0]).map(pick),
    ...(last >= 0 ? { last: pick(last) } : {}),
    theirs: PLANS.map((p, i) => ({ lead: p.slice(0, 2).map(theirName), back: p.slice(2).map(theirName), mix: Math.round(weights[i] * 1000) / 10 })).sort((x, y) => y.mix - x.mix).slice(0, 6),
    games: count.reduce((x, y) => x + y, 0), guesses: closed ? teams.length : 0, ms: Date.now() - t0,
  };
}
