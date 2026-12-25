/**
 * Looking at an account after every match gives luck many chances to push the score over the line. The score that
 * counts here is corrected for that: the highest it ever stood, brought down to what would be as unusual if we had
 * looked only once.
 *
 * How likely honest play is to reach that high at any of the looks comes from drawing honest players from the
 * detector's own model of people: a personal style that pulls every turn the same way (tau), plus luck (phi times the
 * positions' own variance), with this account's turns at each look. Luck isn't a bell curve here: a rare engine-like
 * play counts for much and a human one for little, so high scores come more often than a bell curve says, most of all
 * after few turns. The draws have that skew too.
 */
/** Of the extra spread phi, this much belongs to single turns, which are skewed; the rest is shared by a match and isn't (the App project's figures: 1.38 a turn, 1.81 a match). */
export const TURN_SPREAD = 1.38;
export interface Look { decisions: number; excess: number; variance: number }
/** Below this many judged turns there is nothing to score (the app draws the same line). */
export const LEAST_TURNS = 8;
const DRAWS = 20_000;

/** Luck over some turns: mean 0, spread 1, the skew of a sum of that many turns (a cubed normal, after Wilson and Hilferty's shape for a gamma). */
export function skewed(normal: number, skew: number): number {
  if (skew < 0.01) return normal;
  const g = Math.min(skew, 4) / 6, x = (Math.max(1 + g * normal - g * g, 0) ** 3 - 1) / (3 * g);
  return x;
}
/** The other way round: the normal value that this one came from. */
const unskewed = (x: number, skew: number) => { if (skew < 0.01) return x; const g = Math.min(skew, 4) / 6; return (Math.cbrt(Math.max(0, 3 * g * x + 1)) - 1 + g * g) / g; };

function rng(seed: string) {
  let a = 2166136261;
  for (const c of seed) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
/** The score whose tail is p. */
export function scoreFor(p: number, tail: (z: number) => number): number {
  let lo = -8, hi = 12;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (tail(mid) > p) lo = mid; else hi = mid; }
  return (lo + hi) / 2;
}

/** `looks`: the running totals each time the account was scored, oldest first. Null: too few turns ever. */
export function corrected(looks: Look[], o: { phi: number; tau: number; seed: string; tail: (z: number) => number; skew?: number }): number | null {
  const spread = (l: Look) => Math.sqrt(o.phi * l.variance + (o.tau * l.decisions) ** 2), use = looks.filter(l => l.decisions >= LEAST_TURNS && l.variance > 0);
  if (!use.length) return null;
  const top = Math.max(...use.map(l => l.excess / spread(l)));
  if (use.length === 1) return top;
  const once = o.tail(top), most = Math.min(1, use.length * once), next = rng(o.seed), draws = Math.min(DRAWS, Math.ceil(5e6 / use.length));
  const normal = () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
  const steps = use.map((l, i) => { const b = use[i - 1]; return { turns: l.decisions - (b?.decisions ?? 0), skew: (o.skew ?? 0) * Math.min(1, TURN_SPREAD / o.phi) ** 1.5 / Math.sqrt(Math.max(1, l.decisions - (b?.decisions ?? 0))), luck: Math.sqrt(o.phi * Math.max(0, l.variance - (b?.variance ?? 0))), line: top * spread(l) }; });
  let hits = 0;
  for (let k = 0; k < draws; k++) {
    const style = o.tau * normal();
    let sum = 0;
    for (const s of steps) { sum += style * s.turns + s.luck * skewed(normal(), s.skew); if (sum >= s.line) { hits++; break; } }
  }
  // How many times likelier the looks together are than the last one alone. Too few hits to count on: as if each look were a new chance.
  const end = use.at(-1)!, lean = (o.skew ?? 0) * Math.min(1, TURN_SPREAD / o.phi) ** 1.5 / Math.sqrt(end.decisions) * (Math.sqrt(o.phi * end.variance) / spread(end)) ** 3;
  const p = hits >= 20 ? Math.min(most, once * Math.max(1, hits / draws / o.tail(unskewed(top, lean)))) : most;
  return scoreFor(p, o.tail);
}
