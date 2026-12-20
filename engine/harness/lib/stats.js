'use strict';
// Small statistics helpers for match results.

/** Wilson score interval for a binomial proportion (z = 1.96 → 95%). */
function wilson(successes, n, z = 1.96) {
  if (n === 0) return {p: NaN, lo: 0, hi: 1};
  const p = successes / n;
  const z2 = z * z;
  const denom = 1 + z2 / n;
  const center = (p + z2 / (2 * n)) / denom;
  const half = (z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / denom;
  return {p, lo: Math.max(0, center - half), hi: Math.min(1, center + half)};
}

/** Elo difference implied by a score fraction, with its 95% interval from the Wilson bounds. */
function eloDiff(score) {
  if (score <= 0) return -Infinity;
  if (score >= 1) return Infinity;
  return -400 * Math.log10(1 / score - 1);
}

/** Deterministic 32-bit PRNG (mulberry32) for harness-side randomness (players, team picks). */
function rng(seed) {
  let a = (seed >>> 0) || 0x9e3779b9;
  const next = () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.int = n => Math.floor(next() * n);
  next.pick = arr => arr[Math.floor(next() * arr.length)];
  next.weighted = (items, weightOf) => {
    let tot = 0;
    for (const x of items) tot += Math.max(0, weightOf(x));
    if (tot <= 0) return items[Math.floor(next() * items.length)];
    let r = next() * tot;
    for (const x of items) {
      r -= Math.max(0, weightOf(x));
      if (r < 0) return x;
    }
    return items[items.length - 1];
  };
  next.shuffle = arr => {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  };
  return next;
}

/** Hash a string to a 32-bit seed. */
function hashSeed(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619) >>> 0;
  return h;
}

module.exports = {wilson, eloDiff, rng, hashSeed};
