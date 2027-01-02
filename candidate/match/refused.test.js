'use strict';
// node --test refused.test.js   with ENGINE=an engine folder (harness/) and SHOWDOWN_DIR: what refused.js writes down when a player answers wrongly once, twice or three times in a row in turn 2.
const test = require('node:test'), assert = require('assert'), path = require('path'), at = f => require(path.join(path.resolve(process.env.ENGINE), 'harness', f));
const {runBattle} = at('battle.js'), {loadTeams} = at('lib/teams'), {randomChoice} = at('lib/choices'), {refusals, standIn} = require('./refused'), teams = loadTeams(path.join(__dirname, 'warm.txt'));
for (const wrong of [0, 1, 2, 3]) test(`${wrong} wrong answers`, async () => {
  const told = [0, 0]; let left = wrong, turn = 0;
  const player = z => ({choose: async (q, c) => { if (c.error) told[z]++; if (!z && q.active && !q.forceSwitch && !c.error) turn++; return !z && turn === 2 && left > 0 && q.active ? (left--, 'move 9, move 9') : randomChoice(q, c.rng); }});
  const res = await runBattle({seed: 'refused' + wrong, p1: {name: 'us', team: teams[0].sets, player: player(0)}, p2: {name: 'them', team: teams[1].sets, player: player(1)}}), r = refusals(res, {p1: 'us', p2: 'them'});
  assert.strictEqual(r.length, wrong); assert.ok(r.every(x => x.who === 'us' && x.turn === 2 && x.choice === 'move 9, move 9' && x.why), JSON.stringify(r));
  assert.deepStrictEqual(standIn(r, 'us', told[0]), wrong === 3 ? [['referee', 1]] : []); assert.deepStrictEqual(standIn(r, 'them', told[1]), []);
});
