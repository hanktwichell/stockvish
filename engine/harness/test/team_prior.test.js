'use strict';
// team_prior.js: whole real teams as the prior for a closed team's sets, and what infer.js makes of them.
const test = require('node:test');
const assert = require('node:assert');
const {TeamBook, speciesKey} = require('../team_prior');
const {Belief} = require('../infer');

// Garchomp beside Sylveon: Life Orb, Jolly, physical; beside Torkoal: Choice Scarf, Modest, special
const file = {
  pokemon: ['garchomp', 'sylveon', 'torkoal'], items: ['lifeorb', 'choicescarf', 'leftovers'],
  abilities: ['roughskin', 'pixilate', 'drought'], natures: ['Jolly', 'modest'],
  moves: ['protect', 'earthquake', 'rockslide', 'dragonclaw', 'earthpower', 'dracometeor', 'flamethrower', 'hypervoice', 'eruption'],
  sets: [[0, 0, 0, 0, 0, 1, 2, 3], [0, 1, 0, 1, 4, 5, 6, 2], [1, 2, 1, 1, 0, 7, 7, 7], [2, 2, 2, 1, 0, 8, 6, 4]],
  teams: [[0, 2, 2, 2, 2, 2, 10], [1, 3, 3, 3, 3, 3, 10]],
};
const top = (six, sp = 'Garchomp') => new TeamBook(file).sets(sp, six)[0];

test('teams that share Pokémon count more', () => {
  assert.strictEqual(top(['Garchomp', 'Sylveon']).item, 'lifeorb');
  const other = top(['Garchomp', 'Torkoal']);
  assert.deepStrictEqual([other.item, other.nature], ['choicescarf', 'Modest']);
  assert.strictEqual(new TeamBook(file).sets('Pikachu', ['Pikachu', 'Sylveon']), null);
  const w = new TeamBook(file).sets('Garchomp', ['Garchomp', 'Sylveon']).reduce((a, s) => a + s.w, 0);
  assert.ok(Math.abs(w - 1) < 1e-9);
  assert.strictEqual(speciesKey('Floette'), speciesKey('Floette-Eternal'));
});

test('the belief starts from them, and a revealed move moves the item with it', () => {
  const six = ['Garchomp', 'Sylveon', 'Torkoal'];   // both teams share one: even odds
  const b = new Belief('Garchomp', 'p2', new TeamBook(file).sets('Garchomp', six));
  const item = i => b.marginal(p => p.item).get(i) || 0;
  const before = item('choicescarf');
  assert.ok(before > 0.3 && item('lifeorb') > 0.3, `${before} ${item('lifeorb')}`);
  b.addMove('dracometeor');
  assert.ok(item('choicescarf') > 0.8, `${item('choicescarf')}`);
  const pr = b.moveProbs();
  assert.strictEqual(pr.get('dracometeor'), 1);
  assert.ok(pr.get('earthpower') > 0.8 && (pr.get('dragonclaw') || 0) < 0.2, JSON.stringify([...pr]));
  const total = [...pr.values()].reduce((a, x) => a + x, 0);
  assert.ok(Math.abs(total - 4) < 0.2, `${total}`);
  const sets = b.topSets(4);
  assert.ok(sets[0].moves.length === 4 && sets[0].moves.includes('earthpower') && sets[0].nature === 'modest', JSON.stringify(sets[0]));
  assert.ok(Math.abs(sets.reduce((a, s) => a + s.w, 0) - 1) < 0.01);
});
