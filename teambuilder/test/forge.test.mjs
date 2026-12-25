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

test('members from real lists close to the team', () => {
	const t = team();
	const ms = F.listMembers(t, pool.filter(s => s.source !== 'sets-extra.txt'), 8);
	assert.ok(ms.length > 0);
	const have = new Set(t.map(F.baseName));
	for (const c of ms) {
		assert.ok(have.has(c.who));
		assert.ok(!have.has(F.baseName(c.set)), `${c.label} is new`);
		assert.ok(c.prior > 0 && c.prior <= 1);
		assert.ok(F.applyChanges(t, [c]), c.label);
	}
	assert.equal(new Set(ms.map(c => c.sig)).size, ms.length);
});

test('trimming keeps every kind and the likeliest of each', () => {
	const cs = [...Array(20)].map((_, i) => ({ kind: i % 2 ? 'move' : 'member', sig: `s${i}`, prior: i % 2 ? 1 - i / 100 : i / 1000 }));
	const k = F.trimByPrior(cs, 10);
	assert.equal(k.length, 10);
	assert.equal(k.filter(c => c.kind === 'move').length, 5);
	assert.ok(k.some(c => c.sig === 's1') && k.some(c => c.sig === 's18') && !k.some(c => c.sig === 's0'));
	assert.equal(F.trimByPrior(cs, 50).length, 20);
});

test('the race starts with as many candidates as every rung can afford', () => {
	assert.equal(F.entrantsFor(1e9, [72, 144], 1 / 3, 60), 60);
	const n = F.entrantsFor(5000, [72, 144], 1 / 3, 60);
	const cost = m => (m + 1) * 72 + (Math.ceil(m / 3) + 1) * 144;
	assert.ok(cost(n) <= 5000 && cost(n + 1) > 5000);
});

test('slack keeps near misses, up to the cap', () => {
	const sc = [10, 9, 8, 7.9, 7.5, 2, 1, 0, 0, 0, 0, 0].map((d, i) => ({ id: `t${i}`, diff: d, se: 1 }));
	assert.equal(F.survivors(sc, { keep: 0.25 }).length, 3);
	assert.deepEqual(F.survivors(sc, { keep: 0.25, slack: 0.5 }), ['t0', 't1', 't2', 't3', 't4']);
	assert.equal(F.survivors(sc, { keep: 0.25, slack: 20 }).length, 6);
});

test('mean of two paired differences', () => {
	const m = F.meanDiff([{ diff: 0.06, se: 0.03 }, { diff: 0.02, se: 0.04 }]);
	assert.ok(Math.abs(m.diff - 0.04) < 1e-12 && Math.abs(m.se - 0.025) < 1e-12);
});

test('weighByRecords moves member swaps by the records and leaves other changes alone', () => {
	const cs = [{ kind: 'member', from: 'Dragalge', to: 'Garchomp-Mega-Z', prior: 0.2, sig: 'a' }, { kind: 'member', from: 'Garchomp', to: 'Basculegion-F', prior: 0.2, sig: 'b' }, { kind: 'item', from: 'x', to: 'y', prior: 0.2, sig: 'c' }];
	const w = F.weighByRecords(cs, { Garchomp: { rating: -0.1 }, Basculegion: { rating: 0.2 } }, 5);
	assert.ok(Math.abs(w[0].prior - 0.2 * Math.exp(-0.5)) < 1e-12);
	assert.ok(Math.abs(w[1].prior - 0.2 * Math.exp(1.5)) < 1e-12);
	assert.equal(w[2].prior, 0.2);
	assert.equal(cs[0].prior, 0.2);
});

test('held-out lists veto a team that is clearly worse on one set or worse on average', () => {
	const d = (diff, se) => ({ n: 240, diff, se });
	assert.equal(F.heldOutAgree([d(0.006, 0.033), d(0.01, 0.033), d(-0.092, 0.044)]).ok, false); // the Dec 22 Sneasler team
	assert.equal(F.heldOutAgree([d(0.03, 0.033), d(-0.02, 0.033)]).ok, true);
	assert.equal(F.heldOutAgree([d(0.01, 0.033), d(-0.02, 0.033)]).ok, false);
	assert.equal(F.heldOutAgree([]).ok, true);
});

const LISTS = new URL('../../app/src/data/lists/gen9championsvgc2026regmd.json', import.meta.url).pathname;
test('published sets: new members get the most used set with a free item, and members get whole-set changes', { skip: !hasUsage || !fs.existsSync(LISTS) }, () => {
	const listSets = F.loadListSets(LISTS), t0 = team();
	assert.equal(F.setFor(usage, pool, 'Rillaboom', { listSets }).item, 'Assault Vest');
	assert.notEqual(F.setFor(usage, pool, 'Rillaboom', { taken: new Set(['Assault Vest']), listSets }).item, 'Assault Vest');
	assert.equal(F.setFor(usage, pool, 'Charizard', { mega: 'Charizard-Mega-Y', listSets }).item, 'Charizardite Y');
	const base = F.neighborhood(t0, usage, pool).filter(c => c.kind === 'set');
	assert.equal(base.length, 0);
	const sets = F.neighborhood(t0, usage, pool, { listSets }).filter(c => c.kind === 'set');
	assert.ok(sets.length > 3);
	for (const c of sets) {
		const t = F.applyChanges(t0, [c]);
		assert.ok(t && F.teamHash(t) !== F.teamHash(t0));
		assert.ok(F.conflicts(c, { kind: 'item', who: c.who }) && !F.conflicts(c, { kind: 'item', who: 'Nobody' }));
	}
});

test('allot: every list gets its share of the games in pairs, and exactly its share over many seeds', () => {
	const w = [0.4, 0.3, 0.2, 0.07, 0.03], tot = w.map(() => 0);
	for (let seed = 0; seed < 2000; seed++) {
		const n = F.allot(w, 24, seed);
		assert.equal(n.reduce((a, x) => a + x, 0), 24);
		n.forEach((x, i) => { assert.ok(x % 2 === 0 && Math.abs(x / 2 - w[i] * 12) < 1 + 1e-9); tot[i] += x; });
	}
	w.forEach((x, i) => assert.ok(Math.abs(tot[i] / 2000 / 24 - x) < 0.003, `${i}: ${tot[i] / 2000 / 24}`));
	assert.deepEqual(F.allot(w, 24, 7), F.allot(w, 24, 7));
});

test('Focus Sash attackers do not get a half-bulky spread meant for another item', { skip: !hasUsage }, () => {
	const own = { species: 'Basculegion', item: 'Focus Sash', ability: 'Adaptability', nature: 'Adamant', moves: ['Aqua Jet', 'Liquidation', 'Last Respects', 'Protect'], level: 50 };
	const [set] = F.listedTeam(usage, [own]), [scarf] = F.listedTeam(usage, [{ ...own, item: 'Choice Scarf' }]);
	assert.equal(F.spreadKey(set), 'Adamant:2/32/0/0/0/32');
	assert.equal(F.spreadKey(scarf), 'Adamant:15/32/3/0/2/14');
	// no Speed at all is left alone (Trick Room), and so is a supporter
	assert.ok(!F.sashMisfit(own, 'Adamant:32/32/0/0/2/0'));
	assert.ok(!F.sashMisfit({ ...own, item: 'Focus Sash' }, 'Modest:31/0/1/5/18/11'));
	// the search offers the suited spread to a member with the other one
	const t = F.parseTeam(fs.readFileSync(path.join(ROOT, 'results/forge/team-a/best.txt'), 'utf8'));
	assert.ok(F.neighborhood(t, usage, pool).some(c => c.kind === 'spread' && c.to === 'Adamant:2/32/0/0/0/32'));
});
