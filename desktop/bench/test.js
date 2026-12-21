'use strict';
// node --test desktop/bench/test.js   (needs app's npm install; the engine test is skipped without a built binary)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const {game} = require('./positions');
const {Engine} = require('./proto');

const ROOT = path.join(__dirname, '..', '..');
const LADDER = path.join(ROOT, 'ladder');
const id = 'battle-gen9championsvgc2026regmd-2732465990';
const g = JSON.parse(fs.readFileSync(path.join(LADDER, 'games', `${id}.json`), 'utf8'));
const {out, err} = game(g, fs.readFileSync(path.join(LADDER, 'logs', `${id}.log`), 'utf8'));

test('a ladder game is rebuilt as the engine saw it', () => {
  assert.equal(err, undefined);
  const r = out.find(x => x.turn === 3);
  const ours = r.state.sides[r.state.side].pokemon;
  // from the log: Rillaboom and Sneasler are in, unhurt, Sneasler's Grassy Seed used
  assert.deepEqual(ours.slice(0, 2).map(p => [p.species, p.hp === p.maxhp, p.item === '']),
    [['rillaboom', true, false], ['sneasler', true, true]]);
  assert.equal(r.opp.length, 2);
  // nothing of the opponent's that hadn't been shown is given as known
  for (const p of r.state.sides[1 - r.state.side].pokemon) if (!p.revealed) assert.deepEqual([p.item, p.moves], ['?', []]);
});

const bin = process.env.VGC_ENGINE || path.join(ROOT, 'engine', 'target', 'release', 'engine');
test('the engine answers through the protocol', {skip: !fs.existsSync(bin) && 'engine not built'}, async () => {
  const e = new Engine(bin);
  try {
    for (const r of out) {
      const a = await e.go(r.state, {ms: 100, threads: 2});
      assert.deepEqual(a.errors, []);
      assert.ok(a.move);
      if (a.policy.length) assert.ok(a.value >= 0 && a.value <= 1);
    }
    assert.ok(e.peakMB() > 1);
  } finally { e.close(); }
});
