/**
 * "Why this lead": what the preview's recommended bring and lead does against each lead they're likely to open with,
 * which of their leads is its weak spot and what answers it, and which parts of the lead the wins depend on.
 *
 * It plays the same quick games as quick-preview.ts, with one difference: all of `weights` goes to the opponent's
 * plans with one lead, so each of their leads gets games of its own. Every plan of yours plays the same dice, so
 * luck mostly cancels between them.
 *
 *  1. Scan: all 90 of your plans against each likely lead, to find the plans worth a closer look.
 *  2. Judge: those plans play new games. The numbers shown come only from these, so a plan isn't flattered by the
 *     luck that got it picked.
 *  3. Take away: the recommended plan plays the same dice without one part of it (another move for Fake Out, another
 *     ability for Intimidate). Only a part whose loss clearly costs games is called a reason.
 *
 * When a best-of-three has given away some of their stat points, the games are played against several likely teams, as in the
 * preview, and the recommended plan also plays the same dice against the usual points, to say what the match has changed.
 */
import { STATS, toID, type PokemonSet } from '../ps.ts';
import { exportTeam, makeRng, type SetFactory } from '../data/sets.ts';
import { getPool } from './pool.ts';
import { completeSet } from './worlds.ts';
import { matchupTable } from './preview.ts';
import type { PickItem } from './fast-games.ts';
import { learnPicks, type SeenGame } from './opp-history.ts';
import { likelyTeams, PLANS, planWeights, realChance, smoothPlans, type Plan } from './quick-preview.ts';

export interface Pick { lead: string[]; back: string[] }
/** A win chance in %, scaled to real battles, and how far luck can move it (95%). */
export interface Chance { win: number; margin: number }
export interface Hit { from: string; move: string; to: string; dmg: number }
export interface TheirLead extends Chance {
  lead: string[];
  /** How likely they are to lead it, in %. */
  share: number;
  /** Your plans that do best against it, best first: only ones clearly better than the recommended plan. */
  better: (Pick & Chance)[];
  /** The biggest hit each way between the two leads, in % of HP. */
  theirHit: Hit | null;
  yourHit: Hit | null;
}
export interface Reason {
  who: string;
  what: string;
  /** What it was swapped for. */
  instead: string;
  /** Points of win chance it's worth, and how far luck can move that. */
  worth: number;
  margin: number;
  /** Clearly helps (or hurts, when `worth` is negative). Otherwise the games can't tell. */
  clear: boolean;
}
export interface LeadCoach {
  pick: Pick & Chance;
  /** Their likely leads, likeliest first. */
  leads: TheirLead[];
  /** How much of what they might lead the list covers, in %. */
  covered: number;
  /** Place in `leads` of the one your lead does worst against. */
  weak: number;
  /** The same four with another lead: the best of the other five, and what your lead gains on it (negative: that one is better). */
  order: (Pick & { gain: number; margin: number; clear: boolean }) | null;
  reasons: Reason[];
  /** What the match has given away about their stat points: whose, and what it adds to your lead's win chance over the usual points. */
  points: { who: string[]; gain: number; margin: number; clear: boolean } | null;
  games: number;
  guesses: number;
  ms: number;
}

const GUESSES = 16;
/** At most this many of their leads, and no more once this share is covered. */
const LEADS = 6, COVER = 0.9;
/** Games per lead of theirs: scanning all plans, judging the few, and for each part taken away. */
const SCAN = 16, JUDGE = 120, AWAY = 120;
/** Other leads of yours worth judging. */
const OTHERS = 6;
/** How many moves to try in a part's place: the quick games don't know every move. */
const SWAPS = 5;
/** Several parts are tried at once, so one has to clear more than the usual 1.96. */
const CLEAR = 2.6;

/** Parts of a lead people give as reasons. */
const MOVES = ['fakeout', 'tailwind', 'trickroom', 'followme', 'ragepowder', 'icywind', 'electroweb', 'taunt', 'spore', 'helpinghand', 'wideguard', 'quickguard', 'partingshot', 'auroraveil'];
const ABILITIES = ['intimidate', 'drought', 'drizzle', 'sandstream', 'snowwarning', 'psychicsurge', 'grassysurge', 'electricsurge', 'mistysurge', 'armortail', 'hospitality', 'prankster', 'defiant', 'competitive'];

const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length);
/** Standard error of a mean of per-game results or differences. Never zero: winning them all isn't proof of always winning. */
const errorOf = (x: number[]) => { const m = mean(x); return x.length > 1 ? Math.sqrt((x.reduce((a, b) => a + (b - m) ** 2, 0) + 1) / (x.length - 1) / x.length) : 1; };
const pts = (x: number) => Math.round(x * 1000) / 10;

/** Results by their lead (outer) and game (inner), averaged with their leads' shares: the mean and its error. */
export function weighted(rows: number[][], shares: number[]): { mean: number; error: number } {
  const all = shares.reduce((a, b) => a + b, 0);
  return {
    mean: rows.reduce((a, r, k) => a + shares[k] / all * mean(r), 0),
    error: Math.sqrt(rows.reduce((a, r, k) => a + (shares[k] / all * errorOf(r)) ** 2, 0)),
  };
}
/** A rate and its error as a win chance in real battles. */
export function chance(p: number, error: number): Chance {
  const at = (x: number) => realChance(Math.min(0.995, Math.max(0.005, x)));
  return { win: pts(at(p)), margin: pts((at(p + 1.96 * error) - at(p - 1.96 * error)) / 2) };
}
/** What winning at rate `p` instead of `p - d` is worth in real battles. The scale bends, so it goes by both ends, not by a slope. */
export function gainOf(p: number, d: number, error: number, z = 1.96) {
  const at = (x: number) => realChance(Math.min(0.995, Math.max(0.005, x))), worth = (x: number) => at(p) - at(p - x);
  return { gain: pts(worth(d)), margin: pts((worth(d + 1.96 * error) - worth(d - 1.96 * error)) / 2), clear: Math.abs(d) > z * error };
}

/** Their leads by likelihood: which plans have each, and its share. */
export function leadShares(weights: number[]): { lead: [number, number]; share: number; weights: number[] }[] {
  const by = new Map<string, number[]>();
  PLANS.forEach((p, i) => { const k = `${p[0]},${p[1]}`; by.set(k, [...(by.get(k) || []), i]); });
  const all = weights.reduce((a, b) => a + b, 0);
  return [...by.values()].map(at => ({
    lead: PLANS[at[0]].slice(0, 2) as [number, number],
    share: at.reduce((a, i) => a + weights[i], 0) / all,
    weights: PLANS.map((_, i) => (at.includes(i) ? weights[i] : 0)),
  })).filter(x => x.share > 0).sort((a, b) => b.share - a.share);
}

interface Part { at: number; what: string; swaps: { instead: string; set: PokemonSet }[] }
/** The recommended plan's lead without one part of it at a time: what could take its place, likeliest first. */
function takeAway(factory: SetFactory, mine: PokemonSet[], plan: Plan): Part[] {
  const out: Part[] = [];
  for (const at of plan.slice(0, 2)) {
    const set = mine[at], sp = factory.dex.species.get(set.species), has = set.moves.map(toID);
    // What people run instead, most used first.
    const used = new Map<string, number>();
    for (const e of factory.entriesFor(set.species)) for (const [m, share] of e.moves) used.set(toID(m), (used.get(toID(m)) || 0) + share * e.usage);
    const others = [...used].sort((a, b) => b[1] - a[1]).map(([m]) => factory.dex.moves.get(m))
      .filter((m: any) => m.exists && !has.includes(m.id) && !MOVES.includes(m.id) && m.category !== 'Status').slice(0, SWAPS);
    set.moves.forEach((m, k) => {
      if (!MOVES.includes(toID(m)) || !others.length) return;
      out.push({ at, what: factory.dex.moves.get(m).name, swaps: others.map((o: any) => ({ instead: o.name, set: { ...set, moves: set.moves.map((x, i) => (i === k ? o.name : x)) } })) });
    });
    // A Mega's ability changes when it evolves, so what the first one is worth can't be read off like this.
    if (ABILITIES.includes(toID(set.ability)) && !factory.dex.items.get(set.item).megaStone) {
      const alt = (Object.values(sp.abilities) as string[]).find(a => toID(a) !== toID(set.ability) && !ABILITIES.includes(toID(a)));
      if (alt) out.push({ at, what: factory.dex.abilities.get(set.ability).name, swaps: [{ instead: alt, set: { ...set, ability: alt } }] });
    }
  }
  return out;
}

/**
 * Explains `pick` (the preview's recommendation, or any other plan). The other arguments are quickPreview's.
 * Null when the quick games lack something in a team, it isn't six Pokémon, or the pick isn't four of them.
 */
export async function leadCoach(factory: SetFactory, mine: PokemonSet[], theirs: PokemonSet[], closed: boolean, pick: Pick,
  policy?: [string, number][], opts: { scale?: number; seed?: number; seen?: SeenGame[] } = {}): Promise<LeadCoach | null> {
  const t0 = Date.now(), { scale = 1, seed = 7001 } = opts;
  if (mine.length !== 6 || theirs.length !== 6) return null;
  const at = (names: string[]) => names.map(n => mine.findIndex(s => toID(s.species) === toID(n))).sort((x, y) => x - y);
  const four = [...at(pick.lead), ...at(pick.back)], chosen = PLANS.findIndex(p => p.every((x, i) => x === four[i]));
  if (chosen < 0) return null;

  const species = theirs.map(s => s.species);
  const guess = (g: number) => {
    const rng = makeRng(seed * 100 + g + 1), used = new Set<string>();
    return species.map(sp => {
      const s = factory.sampleSet(sp, rng, { team: species }, used);
      if (s.item) used.add(toID(s.item));
      return s;
    });
  };
  const full = mine.map(s => completeSet(s, factory));
  const guessed = closed ? Array.from({ length: GUESSES }, (_, g) => guess(g)) : likelyTeams(theirs, seed).map(t => t.map(s => completeSet(s, factory)));
  const teams = guessed.map(exportTeam), a = exportTeam(full);

  const all = leadShares(learnPicks(planWeights(policy), species, opts.seen || []));
  let covered = 0;
  const likely = all.filter((x, i) => { const take = i < LEADS && covered < COVER; if (take) covered += x.share; return take; });
  const shares = likely.map(x => x.share);
  let played = 0;
  /** Results by plan, then their lead, then game. The same `from` is the same dice, whichever teams or plans. */
  const play = async (team: string, plans: number[], n: number, from: number, against = teams): Promise<number[][][] | null> => {
    const items: PickItem[] = likely.flatMap(l => Array.from({ length: n }, (_, g) => ({ a: team, b: against[g % against.length], plans, weights: l.weights, seed, game: from + g })));
    const out = await getPool().run({ type: 'picks', key: 'lead-coach' }, items);
    const rows = plans.map(() => likely.map(() => [] as number[]));
    out.forEach((v, i) => { if (!Number.isNaN(v)) rows[i % plans.length][Math.floor(i / plans.length / n)].push(v); });
    played += out.length;
    return rows[0].every(r => r.length) ? rows : null;
  };

  // 1. Scan.
  const every = PLANS.map((_, i) => i), scan = await play(a, every, Math.max(4, Math.round(SCAN * scale)), 0);
  if (!scan) return null;
  const rate = likely.map((_, k) => smoothPlans(scan.map(r => r[k].reduce((x, y) => x + y, 0)), scan.map(r => r[k].length)));
  const overall = every.map(i => rate.reduce((s, r, k) => s + shares[k] * r[i], 0));
  const leadKey = (i: number) => PLANS[i].slice(0, 2).join(), fourKey = (i: number) => [...PLANS[i]].sort().join();
  const judge = new Set([chosen]);
  // The same four led differently, the best plans of other leads, and the best answer to each of their leads.
  for (const i of every) if (fourKey(i) === fourKey(chosen)) judge.add(i);
  const byLead = new Map<string, number>();
  for (const i of [...every].sort((x, y) => overall[y] - overall[x])) if (!byLead.has(leadKey(i))) byLead.set(leadKey(i), i);
  for (const i of [...byLead.values()].slice(0, OTHERS)) judge.add(i);
  for (const r of rate) judge.add(every.reduce((x, y) => (r[y] > r[x] ? y : x)));

  // 2. Judge, on new games.
  const plans = [...judge], n = Math.round(JUDGE * scale), res = await play(a, plans, n, 100000);
  if (!res) return null;
  const mineRows = res[0], base = weighted(mineRows, shares);
  const name = (i: number) => factory.dex.species.get(mine[i].species).name, their = (i: number) => factory.dex.species.get(species[i]).name;
  const asPick = (i: number): Pick => ({ lead: PLANS[i].slice(0, 2).map(name), back: PLANS[i].slice(2).map(name) });
  const against = (i: number) => res[i].map((r, k) => r.map((v, g) => mineRows[k][g] - v));

  // The biggest hits between the two leads, from the damage table (their likeliest sets on closed sheets, the middle of the likely points on open ones).
  const table = matchupTable(factory.formatId, full, closed ? species.map((sp, i) => completeSet({ ...guessed[0][i], ...factory.likelySet(sp, { team: species }) }, factory)) : theirs.map(s => completeSet(s, factory)));
  const biggest = (hits: { dmg: number; move: string }[][], from: number[], to: number[], who: (i: number) => string, whom: (i: number) => string): Hit | null => {
    const top = from.flatMap(i => to.map(j => ({ i, j, h: hits[i][j] }))).sort((x, y) => y.h.dmg - x.h.dmg)[0];
    return top && top.h.dmg > 0 ? { from: who(top.i), move: top.h.move, to: whom(top.j), dmg: Math.round(top.h.dmg * 100) } : null;
  };
  const myLead = [...PLANS[chosen].slice(0, 2)];
  const leads: TheirLead[] = likely.map((l, k) => {
    const p = mean(mineRows[k]);
    const better = plans.map((i, x) => ({ i, x })).slice(1).map(({ i, x }) => {
      const d = res[x][k].map((v, g) => v - mineRows[k][g]);
      return { i, d: mean(d), e: errorOf(d), p: mean(res[x][k]), pe: errorOf(res[x][k]) };
    }).filter(o => o.d - CLEAR * o.e > 0).sort((x, y) => y.d - x.d).slice(0, 2).map(o => ({ ...asPick(o.i), ...chance(o.p, o.pe) }));
    return {
      lead: l.lead.map(their), share: pts(l.share), ...chance(p, errorOf(mineRows[k])), better,
      theirHit: biggest(table.theirHits, l.lead, myLead, their, name), yourHit: biggest(table.myHits, myLead, l.lead, name, their),
    };
  });
  const weak = leads.reduce((w, l, k) => (l.win < leads[w].win ? k : w), 0);

  const order = plans.map((i, x) => ({ i, x })).slice(1).filter(({ i }) => fourKey(i) === fourKey(chosen))
    .map(({ i, x }) => ({ i, ...weighted(against(x), shares) })).sort((x, y) => x.mean - y.mean)[0];

  // 3. Take away.
  const reasons: Reason[] = [], m = Math.round(AWAY * scale), parts = takeAway(factory, full, PLANS[chosen]);
  if (parts.length) {
    const whole = await play(a, [chosen], m, 200000);
    for (const part of whole ? parts : []) for (const swap of part.swaps) {
      const without = await play(exportTeam(full.map((s, i) => (i === part.at ? swap.set : s))), [chosen], m, 200000);
      if (!without || without[0].some((r, k) => r.length !== whole![0][k].length)) continue;
      const d = weighted(whole![0].map((r, k) => r.map((v, g) => v - without[0][k][g])), shares), { gain, margin, clear } = gainOf(base.mean, d.mean, d.error, CLEAR);
      reasons.push({ who: name(part.at), what: part.what, instead: swap.instead, worth: gain, margin, clear });
      break;
    }
    reasons.sort((x, y) => Number(y.clear) - Number(x.clear) || y.worth - x.worth);
  }

  // What the match has said about their points, against the usual ones.
  let points: LeadCoach['points'] = null;
  const usual = theirs.map(s => (s.spreads?.length && !closed ? completeSet({ ...s, evs: factory.likelySpread(s.species, { item: s.item, nature: s.nature }), spreads: undefined }, factory) : null));
  const told = usual.flatMap((u, i) => (u && STATS.some(k => u.evs[k] !== theirs[i].evs[k]) ? [i] : []));
  if (told.length) {
    const before = await play(a, [chosen], n, 100000, [exportTeam(theirs.map((s, i) => usual[i] || completeSet(s, factory)))]);
    if (before) {
      const d = weighted(mineRows.map((r, k) => r.map((v, g) => v - before[0][k][g])), shares);
      points = { who: told.map(their), ...gainOf(base.mean, d.mean, d.error, CLEAR) };
    }
  }
  return {
    pick: { ...asPick(chosen), ...chance(base.mean, base.error) }, leads, covered: pts(covered), weak,
    order: order ? { ...asPick(order.i), ...gainOf(base.mean, order.mean, order.error, CLEAR) } : null,
    reasons, points, games: played, guesses: closed ? teams.length : 0, ms: Date.now() - t0,
  };
}
