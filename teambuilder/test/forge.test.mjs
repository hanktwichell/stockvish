// The forge's non-Engine parts: candidate generation, legality, combinations and the paired bookkeeping.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as F from '../src/forge.mjs';
import { validateTeam } from '../src/team.mjs';
import { Dex } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const USAGE_FILE = path.join(ROOT, '../engine/data/usage.json');
const hasUsage = fs.existsSync(USAGE_FILE);
const usage = hasUsage ? F.loadUsage(USAGE_FILE) : {};
const pool = F.loadPool(['meta/gauntlet', 'meta/holdout', 'meta/sets-extra.txt', 'teams'].map(p => path.join(ROOT, p)));
const team = () => F.parseTeam(fs.readFileSync(path.join(ROOT, 'teams/floette-goodstuff.txt'), 'utf8'));

test('spread keys round-trip', () => {
	const t = team();
	const k = F.spreadKey(t[0]);
	assert.equal(k, 'Modest:24/0/10/32/0/0');
	const s = F.parseSpread(k);
	assert.deepEqual(s, { nature: 'Modest', sps: { hp: 24, def: 10, spa: 32 } });
});

test('attack style from the damaging moves', () => {
	const t = team();
	assert.equal(F.attackStyle(t.find(s => s.species === 'Garchomp')), 'special');
	assert.equal(F.attackStyle(t.find(s => s.species === 'Rillaboom')), 'physical');
	assert.equal(F.attackStyle({ moves: ['Protect', 'Tailwind'] }), 'support');
});

test('changes apply, and illegal results are refused', () => {
	const t = team();
	const dp = { kind: 'move', who: 'Garchomp', from: 'Draco Meteor', to: 'Dragon Pulse', sig: 'm' };
	const t2 = F.applyChanges(t, [dp]);
	assert.ok(t2.find(s => s.species === 'Garchomp').moves.includes('Dragon Pulse'));
	assert.ok(t.find(s => s.species === 'Garchomp').moves.includes('Draco Meteor'), 'the input team is not modified');
	// Item Clause: Assault Vest is on Rillaboom already
	assert.equal(F.applyChanges(t, [{ kind: 'item', who: 'Incineroar', from: 'Sitrus Berry', to: 'Assault Vest', sig: 'i' }]), null);
	// a change that does not match the team does not apply
	assert.equal(F.applyChanges(t, [{ kind: 'move', who: 'Garchomp', from: 'Surf', to: 'Dragon Pulse', sig: 'x' }]), null);
	// a third Mega Stone is refused
	const third = { kind: 'member', who: 'Basculegion', set: { species: 'Charizard', item: 'Charizardite Y', ability: 'Blaze', nature: 'Timid', sps: { spa: 32, spe: 32 }, moves: ['Heat Wave', 'Protect'] }, sig: 'c' };
	assert.equal(F.applyChanges(t, [third]), null);
	assert.match(F.legal([...t.filter(s => s.species !== "Basculegion"), third.set]).join(), /two Mega Stones/);
	// a spread change sets nature and points
	const sp = F.applyChanges(t, [{ kind: 'spread', who: 'Garchomp', from: F.spreadKey(t[5]), to: 'Modest:2/0/0/32/0/32', sig: 's' }]);
	assert.equal(F.spreadKey(sp[5]), 'Modest:2/0/0/32/0/32');
});

test('team keys ignore order and identify content', () => {
	const t = team();
	assert.equal(F.teamKey(t), F.teamKey([...t].reverse()));
	assert.equal(F.teamHash(t), F.teamHash([...t].reverse()));
	const t2 = F.applyChanges(t, [{ kind: 'move', who: 'Garchomp', from: 'Draco Meteor', to: 'Dragon Pulse' }]);
	assert.notEqual(F.teamHash(t), F.teamHash(t2));
});

test('conflicts and combinations', () => {
	const a = { kind: 'move', who: 'Garchomp', from: 'Draco Meteor', to: 'Dragon Pulse', sig: 'a' };
	const b = { kind: 'move', who: 'Garchomp', from: 'Draco Meteor', to: 'Flamethrower', sig: 'b' };
	const c = { kind: 'move', who: 'Garchomp', from: 'Power Gem', to: 'Flamethrower', sig: 'c' };
	const d = { kind: 'item', who: 'Incineroar', from: 'Sitrus Berry', to: 'Chople Berry', sig: 'd' };
	const e = { kind: 'member', who: 'Incineroar', set: {}, sig: 'e' };
	assert.ok(F.conflicts(a, b), 'same move replaced');
	assert.ok(F.conflicts(b, c), 'same move added');
	assert.ok(!F.conflicts(a, c));
	assert.ok(!F.conflicts(a, d));
	assert.ok(F.conflicts(d, e), 'a replaced member conflicts with any change to it');
	const combos = F.combinations([a, b, c, d], { maxSize: 3, topForTriples: 4 });
	const sigs = combos.map(F.comboSig);
	assert.ok(sigs.includes('a + d') && sigs.includes('a + c') && sigs.includes('a + c + d'));
	assert.ok(!sigs.includes('a + b') && !sigs.includes('b + c'));
	assert.equal(new Set(sigs).size, sigs.length, 'each combination once');
	// triples only from the top changes
	assert.ok(!F.combinations([a, c, d], { topForTriples: 2 }).some(x => x.length === 3));
});

test('pool sets are legal and tagged', () => {
	assert.ok(pool.length > 100);
	for (const s of pool.slice(0, 50)) assert.deepEqual(validateTeam([s]).filter(p => !/Team has/.test(p)), []);
	assert.ok(pool.every(s => s.source));
});

test('neighborhood: legal single changes from usage and real sets', { skip: !hasUsage }, () => {
	const t = team();
	const nb = F.neighborhood(t, usage, pool);
	assert.ok(nb.length >= 30, `${nb.length} changes`);
	assert.equal(new Set(nb.map(c => c.sig)).size, nb.length, 'no duplicate changes');
	for (const ch of nb) {
		const t2 = F.applyChanges(t, [ch]);
		assert.ok(t2, ch.label);
		assert.deepEqual(validateTeam(t2), [], ch.label);
		assert.notEqual(F.teamHash(t2), F.teamHash(t), `${ch.label} changes the team`);
	}
	const labels = nb.map(c => c.label);
	// the changes the manual search found are among them
	assert.ok(labels.includes('Garchomp: Draco Meteor → Dragon Pulse'));
	assert.ok(labels.includes('Incineroar: Sitrus Berry → Chople Berry'));
	// a special attacker is not offered physical attacks, nor a Mega a new item
	const chomp = nb.filter(c => c.kind === 'move' && c.who === 'Garchomp');
	assert.ok(chomp.every(c => Dex.move(c.to).category !== 'Physical'), chomp.map(c => c.to).join());
	assert.ok(!nb.some(c => c.kind === 'item' && (c.who === 'Garchomp' || c.who === 'Floette-Eternal')));
	// members: new species, never one already on the team
	const mem = nb.filter(c => c.kind === 'member');
	assert.ok(mem.length >= 4);
	const have = new Set(t.map(s => Dex.species(s.species).num));
	assert.ok(mem.every(c => !have.has(Dex.species(c.set.species).num)));
	// extra spreads (spreadopt) come in as spread changes
	const nb2 = F.neighborhood(t, usage, pool, { extraSpreads: { Garchomp: ['Timid:10/0/0/32/2/22'] } });
	assert.ok(nb2.some(c => c.kind === 'spread' && c.to === 'Timid:10/0/0/32/2/22'));
});

test('setFor: the most typical pool set, item clash fixed; synthSet from usage alone', { skip: !hasUsage }, () => {
	const s = F.setFor(usage, pool, 'Incineroar', { taken: new Set(['Sitrus Berry']) });
	assert.equal(s.species, 'Incineroar');
	assert.notEqual(s.item, 'Sitrus Berry');
	assert.deepEqual(validateTeam([s]).filter(p => !/Team has/.test(p)), []);
	const m = F.setFor(usage, pool, 'Charizard', { mega: 'Charizard-Mega-Y' });
	assert.equal(m.item, 'Charizardite Y');
	const syn = F.synthSet(usage, 'Dragapult', null, new Set(['Life Orb']));
	assert.equal(syn.moves.length, 4);
	assert.notEqual(syn.item, 'Life Orb');
	assert.deepEqual(validateTeam([syn]).filter(p => !/Team has/.test(p)), []);
});

test('matrix parsing and tallies', () => {
	const m = F.parseMatrix('team\tL1\tL2\nA\t3/4\t1/2\nB\t2.5/4\t2/2\n');
	assert.deepEqual(m.lists, ['L1', 'L2']);
	const t = F.addTally({}, m);
	F.addTally(t, m);
	assert.deepEqual(t.A, { L1: [6, 8], L2: [2, 4] });
	const r = F.rate(t.B);
	assert.equal(r.n, 12);
	assert.ok(Math.abs(r.p - 9 / 12) < 1e-12);
	assert.equal(F.rate(t.B, ['L2']).p, 1);
});

test('paired difference: stratified by list, refuses unpaired cells', () => {
	const a = { L1: [8, 10], L2: [2, 10] };
	const b = { L1: [6, 10], L2: [2, 10] };
	const d = F.pairedDiff(a, b);
	assert.equal(d.n, 20);
	assert.ok(Math.abs(d.diff - 0.1) < 1e-12);
	assert.ok(d.se > 0 && d.se < 0.2);
	assert.equal(F.pairedDiff(b, b).diff, 0);
	assert.throws(() => F.pairedDiff({ L1: [1, 2] }, { L1: [1, 3] }), /unpaired/);
	// more games, smaller se
	const big = F.pairedDiff({ L1: [80, 100] }, { L1: [60, 100] });
	const small = F.pairedDiff({ L1: [8, 10] }, { L1: [6, 10] });
	assert.ok(big.se < small.se);
});

test('successive halving keeps the best third, at least min', () => {
	const scores = [{ id: 'a', diff: 0.01, se: 0.05 }, { id: 'b', diff: 0.05, se: 0.05 }, { id: 'c', diff: -0.02, se: 0.05 }, { id: 'd', diff: 0.05, se: 0.04 }, { id: 'e', diff: 0, se: 0.05 }, { id: 'f', diff: 0.03, se: 0.05 }];
	assert.deepEqual(F.survivors(scores), ['d', 'b']);
	assert.deepEqual(F.survivors(scores, { keep: 0.1, min: 3 }), ['d', 'b', 'f']);
	assert.deepEqual(F.survivors(scores, { keep: 1 }).length, 6);
});
