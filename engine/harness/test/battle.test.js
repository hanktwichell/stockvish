'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const {runBattle} = require('../battle');
const {randomPlayer, heuristicPlayer} = require('../players');
const {loadTeams, validate} = require('../lib/teams');
const {jointChoices} = require('../lib/choices');

const teams = loadTeams(path.join(__dirname, '..', '..', 'teams', 'sample'));

test('sample teams are legal', () => {
  assert.ok(teams.length >= 10);
  for (const t of teams.slice(0, 10)) assert.deepStrictEqual(validate(t.sets), [], t.name);
});

test('random vs random completes with only legal choices', async () => {
  for (let g = 0; g < 5; g++) {
    const res = await runBattle({seed: 100 + g, p1: {name: 'a', team: teams[g].sets, player: randomPlayer()},
      p2: {name: 'b', team: teams[g + 1].sets, player: randomPlayer()}});
    assert.ok(['p1', 'p2', ''].includes(res.winner));
    assert.deepStrictEqual(res.errors, []);
  }
});

test('heuristic vs random completes without rejected choices', async () => {
  const res = await runBattle({seed: 7, p1: {name: 'h', team: teams[3].sets, player: heuristicPlayer()},
    p2: {name: 'r', team: teams[4].sets, player: randomPlayer()}});
  assert.deepStrictEqual(res.errors, []);
});

test('two players of the same name: the winner is the side that won, not always p1', async () => {
  const won = {p1: 0, p2: 0, '': 0};
  for (let g = 0; g < 12; g++) {
    const res = await runBattle({seed: 300 + g, p1: {name: 'same', team: teams[g % 10].sets, player: randomPlayer()},
      p2: {name: 'same', team: teams[(g + 1) % 10].sets, player: randomPlayer()}});
    won[res.winner]++;
  }
  assert.ok(won.p1 > 0 && won.p2 > 0, JSON.stringify(won));
});

test('every enumerated joint choice is accepted by Showdown', async () => {
  // check enumeration against the simulator on the first decisions of a few games
  const {Battle, dex} = require('../lib/sd');
  const {fixGenders} = require('../lib/teams');
  for (let g = 0; g < 3; g++) {
    const b = new Battle({formatid: 'gen9championsvgc2026regmd', seed: `1,2,3,${g + 4}`,
      p1: {name: 'a', team: fixGenders(teams[g].sets, dex)}, p2: {name: 'b', team: fixGenders(teams[g + 5].sets, dex)}});
    b.choose('p1', 'team 1234');
    b.choose('p2', 'team 1234');
    const req = b.p1.activeRequest;
    const all = jointChoices(req);
    assert.ok(all.length > 10);
    for (const c of all) {
      b.p1.clearChoice();
      assert.ok(b.p1.choose(c), `${c}: ${b.p1.choice.error}`);
    }
  }
});

test('Revival Blessing: the slot picks a fainted Pokémon to come back', () => {
  const p = (condition, more = {}) => ({condition, ...more});
  const req = (pokemon, forceSwitch = [true, false]) => ({forceSwitch, side: {pokemon}});
  const user = p('90/150', {reviving: true});
  assert.deepStrictEqual(jointChoices(req([user, p('0 fnt'), p('100/100'), p('0 fnt')])), ['switch 2, pass', 'switch 4, pass']);
  assert.deepStrictEqual(jointChoices(req([user, p('80/80'), p('0 fnt')])), ['switch 3, pass']); // nobody left to switch in
  assert.deepStrictEqual(jointChoices(req([p('90/150'), p('0 fnt'), p('100/100'), p('0 fnt')])), ['switch 3, pass']); // a U-turn
});
