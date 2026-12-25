/** The correction for repeated looks: honest accounts watched after every match must not come up more often than those looked at once. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { corrected, scoreFor, type Look } from '../src/looks.ts';

// The same normal tail as the detector's, to double precision enough.
const tail = (z: number): number => { const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI), p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429)))); return z >= 0 ? p : 1 - p; };
const { people: model, variance } = JSON.parse(readFileSync(new URL('../../app/src/engine/fairplay-model.json', import.meta.url), 'utf8'));
// Whatever the model is fitted to next: `node test/looks.test.ts PHI TAU` tries other values.
const phi = Number(process.argv[2]) || model.phi, tau = Number(process.argv[3]) || model.tau;
let a = 12345; const u = () => { a = (Math.imul(a, 1103515245) + 12345) & 0x7fffffff; return (a + 0.5) / 0x7fffffff; };
const normal = () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u());
const SKEW = model.skew ?? 1.49, TURN_SPREAD = model.turn_phi ?? 1.38, o = { phi, tau, tail, skew: SKEW, turn_phi: TURN_SPREAD };

assert.ok(Math.abs(scoreFor(tail(2.33), tail) - 2.33) < 1e-3);
assert.equal(corrected([], { ...o, seed: 'x' }), null); assert.equal(corrected([{ decisions: 7, excess: 9, variance: 2 }], { ...o, seed: 'x' }), null, 'too few turns');
const one: Look = { decisions: 40, excess: 8, variance: 12 }, z = 8 / Math.sqrt(phi * 12 + (tau * 40) ** 2);
assert.ok(Math.abs(corrected([one], { ...o, seed: 'x' })! - z) < 1e-9, 'one look needs no correction');

/**
 * Honest accounts, turn by turn: each turn's evidence is skewed (a shifted gamma), turns of one match share an effect, and people differ in style.
 * Not the way looks.ts draws them, so this tests its shortcuts too. The skew and the spreads are the App project's for 249 honest people.
 */
const N = 3000, MATCHES = 20, TURNS = 12, shape = 4 / SKEW ** 2;
const gamma = (): number => { const d = shape - 1 / 3, c = 1 / Math.sqrt(9 * d); for (;;) { const x = normal(), v = (1 + c * x) ** 3; if (v > 0 && Math.log(u()) < x * x / 2 + d - d * v + d * Math.log(v)) return d * v; } };
const turnSd = Math.sqrt(Math.min(TURN_SPREAD, phi) * variance), matchSd = Math.sqrt(Math.max(0, phi - TURN_SPREAD) * variance * TURNS);
let naive = 0, fixed = 0, first = 0, last = 0;
for (let i = 0; i < N; i++) {
  const style = tau * normal(), looks: Look[] = []; let s = 0, top = -9, z = 0;
  for (let k = 1; k <= MATCHES; k++) {
    for (let t = 0; t < TURNS; t++) s += style + turnSd * (gamma() - shape) / Math.sqrt(shape);
    s += matchSd * normal(); looks.push({ decisions: k * TURNS, excess: s, variance: variance * TURNS * k });
    z = s / Math.sqrt(phi * variance * TURNS * k + (tau * k * TURNS) ** 2); top = Math.max(top, z); if (k === 1 && z >= 2.33) first++;
  }
  if (z >= 2.33) last++; if (top >= 2.33) naive++;
  if (top >= 2.33 && corrected(looks, { ...o, seed: String(i) })! >= 2.33) fixed++;
}
const pc = (x: number) => `${(100 * x / N).toFixed(1)}%`;
console.log(`Honest accounts at 2.33 or more: ${pc(first)} in one look after 1 match, ${pc(last)} in one look after ${MATCHES}; in any of ${MATCHES} looks ${pc(naive)} uncorrected, ${pc(fixed)} corrected.`);
assert.ok(naive > 1.4 * fixed, 'looking often does raise false alarms'); assert.ok(fixed / N < 0.022, 'and the correction brings them back to about one look\'s');
