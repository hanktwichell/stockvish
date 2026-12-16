'use strict';
// harness/difftest.js: the fixed PRNG follows the spec, a spec replays to the same states, the fixed modes do
// what they promise in real games (f = 0: nothing misses; f = 0.999: no crits, every roll 85%), and agent 1's
// difftrace format round-trips through --trace.
const test = require('node:test');
const assert = require('node:assert');
const {FixedPRNG, makePrng, recordPrng, runSpec, playGames, gamesFromLines, specFromGame, checkTrace} =
  require('../difftest');

test('FixedPRNG: random / randomChance / sample / shuffle', () => {
  const p = new FixedPRNG(0.5);
  assert.strictEqual(p.random(), 0.5);
  assert.strictEqual(p.random(16), 8);
  assert.strictEqual(p.random(2, 6), 4);
  assert.strictEqual(p.random(0), 0);
  assert.strictEqual(p.randomChance(1, 2), false);       // random(2) = 1, not < 1
  assert.strictEqual(p.randomChance(51, 100), true);     // random(100) = 50
  assert.strictEqual(p.sample([2, 3, 3]), 3);
  assert.throws(() => p.sample([]), RangeError);
  const a = [1, 2, 3, 4];
  p.shuffle(a, 0, 4);
  assert.deepStrictEqual(a, [1, 2, 3, 4], 'shuffle is a no-op');
  const fy = new FixedPRNG(0.5, 'fy');
  const b = [1, 2, 3, 4];
  fy.shuffle(b, 1, 4);   // i=1: random(1,4)=2 -> swap 1,2; i=2: random(2,4)=3 -> swap 2,3
  assert.deepStrictEqual(b, [1, 3, 4, 2], "Showdown's Fisher-Yates with the fixed random");
  const z = [1, 2, 3];
  new FixedPRNG(0, 'fy').shuffle(z);
  assert.deepStrictEqual(z, [1, 2, 3], 'at f = 0 Fisher-Yates swaps nothing');
  assert.strictEqual(new FixedPRNG(0.999).random(16), 15);
  assert.throws(() => new FixedPRNG(1));
  assert.strictEqual(makePrng('seed', 3).constructor.name, 'PRNG');
});

test('recordPrng counts top-level calls only', () => {
  const calls = [];
  const p = recordPrng(new FixedPRNG(0.25), (m, a, r) => calls.push([m, r]));
  p.randomChance(1, 4);
  p.sample(['a', 'b']);
  p.random(10);
  assert.deepStrictEqual(calls, [['randomChance', false], ['sample', 'a'], ['random', 2]]);
});

async function play(n, rng, extra = {}) {
  const lines = [];
  await playGames({n, rng, seed: 11, emit: o => lines.push(o), maxTurns: 40, ...extra});
  return gamesFromLines(lines);
}

for (const f of [0, 0.5, 0.999]) {
  test(`f = ${f}: played games replay to identical states`, async () => {
    const games = await play(3, f);
    assert.strictEqual(games.length, 3);
    for (const g of games) {
      assert.ok(g.steps.length > 2 && g.end && g.end.type === 'end');
      assert.ok(g.steps[0].state.request === 'Move' && g.steps[0].state.turn === 1);
      const steps = [];
      const r = runSpec(specFromGame(g), o => { if (o.type === 'step') steps.push(o); });
      assert.ok(r.ok, JSON.stringify(r));
      assert.strictEqual(steps.length, g.steps.length);
      g.steps.forEach((s, i) => assert.deepStrictEqual(steps[i].state, s.state, `step ${i}`));
    }
  });
}

test('the fixed modes in real games: f = 0 never misses, f = 0.999 never crits and rolls 85%', async () => {
  const logOf = games => games.flatMap(g => g.steps.flatMap(s => s.log));
  const zero = logOf(await play(4, 0));
  assert.ok(zero.some(l => l.startsWith('|-crit|')), 'f = 0 crits');
  assert.ok(!zero.some(l => l.startsWith('|-miss|')), 'f = 0 never misses');
  const high = logOf(await play(4, 0.999));
  assert.ok(!high.some(l => l.startsWith('|-crit|')), 'f = 0.999 never crits');
  // every damage roll is the lowest: check through the recorded calls
  const rolls = new Set();
  await playGames({n: 2, rng: 0.999, seed: 5, maxTurns: 30,
    record: (m, a, r) => { if (m === 'random' && a[0] === 16 && a[1] === undefined) rolls.add(r); }});
  assert.deepStrictEqual([...rolls], [15]);
});

test('a spec with a wrong or missing choice is reported, not played on', async () => {
  const [g] = await play(1, 0.5);
  const spec = specFromGame(g);
  spec.choices = spec.choices.slice(0, 2);
  spec.choices[1] = [null, spec.choices[1][1] || 'move 1'];
  const out = [];
  const r = runSpec(spec, o => out.push(o));
  assert.strictEqual(r.ok, false);
  assert.ok(out.some(o => o.type === 'error' && /no choice|rejected|nothing to choose/.test(o.error)));
});

test("agent 1's difftrace format: a trace of our own states compares equal", async () => {
  for (const f of [0, 0.5]) {
    const games = await play(2, f, {shuffle: 'fy'});
    for (const g of games) {
      const trace = {game: g.start.game, f, teams: g.start.teams, names: g.start.names, preview: g.start.preview,
        steps: g.steps.map(s => ({choices: s.choices, state: s.state, log: s.log}))};
      const r = checkTrace(trace, new Set(), 'fy');
      assert.ok(r.ok, JSON.stringify(r.diffs));
      // a changed HP is found at its step
      const bad = JSON.parse(JSON.stringify(trace));
      const k = Math.min(2, bad.steps.length - 1);
      bad.steps[k].state.sides[0].mons[0].hp += 1;
      const r2 = checkTrace(bad, new Set(), 'fy');
      assert.strictEqual(r2.ok, false);
      assert.strictEqual(r2.step, k);
    }
  }
});
