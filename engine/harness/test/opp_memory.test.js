'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {OppMemory, sixKey, weighted} = require('../opp_memory');

const SIX = ['Gardevoir', 'Talonflame', 'Basculegion', 'Pikachu', 'Regidrago', 'Indeedee-F'];
const US = ['Rillaboom', 'Sneasler', 'Garchomp', 'Incineroar', 'Dragapult', 'Floette-Eternal'];
const facts = (a, b) => ({preview: SIX, leads: [a, b], brought: [a, b, 'pikachu', 'regidrago'], sets: {}});
const ours = preview => ({leads: ['rillaboom', 'sneasler'], brought: ['rillaboom', 'sneasler'], preview});

test('the memory keeps the latest games, and weighs them by age and by our team', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'oppmem-')), 'mem.json');
  const m = new OppMemory(file);
  for (let i = 0; i < 6; i++) m.record('someone', facts('basculegion', 'pikachu'), ours(['Tyranitar', ...US.slice(1)]), true);
  for (let i = 0; i < 2; i++) m.record('someone', facts('talonflame', 'gardevoir'), ours(US), false);
  const e = new OppMemory(file).lookup('someone', SIX);
  assert.equal(e.n, 8);
  assert.equal(e.recent.length, 8);
  // every game the same: the entry's own counts
  const flat = weighted(e, sixKey(US), {decay: 1, same: 1});
  assert.equal(flat.n, 8);
  assert.deepEqual(flat.leads, e.leads);
  assert.deepEqual(flat.brought, e.brought);
  // by age and team, the lead of the last two games against this team wins over the six before
  const w = weighted(e, sixKey(US));
  assert.ok(w.leads['gardevoir+talonflame'] > w.leads['basculegion+pikachu']);
  assert.ok(Math.abs(w.leads['gardevoir+talonflame'] - 4 * 1.9) < 1e-9);
  assert.ok(Math.abs(w.n - Object.values(w.leads).reduce((a, b) => a + b, 0)) < 1e-9);
});

test('an entry from before the latest games were kept still counts, as older games', () => {
  const old = {n: 10, w: 5, sets: {}, brought: {gardevoir: 10, talonflame: 4}, leads: {'gardevoir+talonflame': 4, 'gardevoir+pikachu': 6}, ours: []};
  const flat = weighted(old, '', {decay: 1, same: 4});
  assert.deepEqual([flat.n, flat.leads, flat.brought], [10, old.leads, old.brought]);
  const w = weighted(old, '', {decay: 0.9, same: 4});
  assert.ok(w.n < 10 && w.n > 6);
  assert.ok(Math.abs(w.leads['gardevoir+pikachu'] / w.n - 0.6) < 1e-9);
  // a new game on top: it counts in full, the old ones a little less
  const e = {...old, n: 11, leads: {...old.leads, 'basculegion+pikachu': 1}, recent: [{l: 'basculegion+pikachu', b: ['basculegion', 'pikachu'], us: ''}]};
  const x = weighted(e, 'none');
  assert.equal(x.leads['basculegion+pikachu'], 1);
  assert.ok(Math.abs(x.leads['gardevoir+pikachu'] - 0.9 * w.leads['gardevoir+pikachu']) < 1e-9);
});
