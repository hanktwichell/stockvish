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
const o = { phi, tau, tail };

assert.ok(Math.abs(scoreFor(tail(2.33), tail) - 2.33) < 1e-3);
assert.equal(corrected([], { ...o, seed: 'x' }), null); assert.equal(corrected([{ decisions: 7, excess: 9, variance: 2 }], { ...o, seed: 'x' }), null, 'too few turns');
const one: Look = { decisions: 40, excess: 8, variance: 12 }, z = 8 / Math.sqrt(phi * 12 + (tau * 40) ** 2);
assert.ok(Math.abs(corrected([one], { ...o, seed: 'x' })! - z) < 1e-9, 'one look needs no correction');

const N = 1500, MATCHES = 20, TURNS = 13;
let naive = 0, fixed = 0;
for (let i = 0; i < N; i++) {
  const style = tau * normal(), looks: Look[] = []; let s = 0;
  for (let k = 1; k <= MATCHES; k++) { s += style * TURNS + Math.sqrt(phi * variance * TURNS) * normal(); looks.push({ decisions: k * TURNS, excess: s, variance: variance * TURNS * k }); }
  const top = Math.max(...looks.map(l => l.excess / Math.sqrt(phi * l.variance + (tau * l.decisions) ** 2)));
  if (top >= 2.33) naive++;
  if (top >= 2.2 && corrected(looks, { ...o, seed: String(i) })! >= 2.33) fixed++;
}
console.log(`Honest accounts that came up over ${MATCHES} matches: ${(100 * naive / N).toFixed(1)}% uncorrected, ${(100 * fixed / N).toFixed(1)}% corrected (one look: 1.0%).`);
assert.ok(naive > 1.4 * fixed, 'looking often does raise false alarms'); assert.ok(fixed / N < 0.018, 'and the correction brings them back');
