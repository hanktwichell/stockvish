import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseTeam } from '../src/team.mjs';
import { Battle } from '../src/battle.mjs';
import { HeuristicAI, SearchAI } from '../src/ai.mjs';
import { wilson, pearson, spearman } from '../src/tournament.mjs';

const team = f => parseTeam(fs.readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'));
const FLOETTE = team('teams/floette-goodstuff.txt');
const ZARD = team('meta/gauntlet/g01-zard-whimsicott.txt');
const mk = (species, moves, extra = {}) => ({ species, item: '', ability: '', nature: 'Hardy', sps: {}, moves, level: 50, ...extra });

// Scripted AI: brings the first four in order; each turn plays `plan[turn-1][slot]`.
class Scripted {
	constructor(plan, mega = null) { this.plan = plan; this.mega = mega; }
	preview() { return { bring: [0, 1, 2, 3], mega: this.mega }; }
	chooseActions(b, si) {
		const side = b.sides[si], p = this.plan[b.turnNum - 1] || [];
		return [0, 1].map(slot => {
			const m = side.active[slot];
			if (!m || !m.alive) return null;
			const a = p[slot] || { move: m.moves[0], target: { side: 1 - si, slot: 0 } };
			return { kind: 'move', mon: m, ...a };
		});
	}
	chooseReplacement(b, si) { return b.bench(b.sides[si])[0] || null; }
}

test('battles are reproducible from a seed', () => {
	const run = () => { const b = new Battle([FLOETTE, ZARD], [new HeuristicAI(), new HeuristicAI()], { seed: 42, log: true }); b.run(); return b.lines.join('\n'); };
	assert.equal(run(), run());
});

test('many games complete without errors under both AIs', () => {
	for (let s = 1; s <= 10; s++) {
		const r = new Battle([FLOETTE, ZARD], [new HeuristicAI(), new SearchAI()], { seed: s }).run();
		assert.ok(r.winner === 0 || r.winner === 1 || r.winner === null);
		assert.ok(r.turns >= 1 && r.turns <= 40);
	}
});

test('clone() is independent of the original', () => {
	const b = new Battle([FLOETTE, ZARD], [new HeuristicAI(), new HeuristicAI()], { seed: 3 });
	b.start();
	const before = JSON.stringify(b.sides.map(s => s.mons.map(m => [m.hp, m.boosts, m.isActive])));
	const c = b.clone(9, b.ais);
	c.turn(); c.turn();
	assert.equal(JSON.stringify(b.sides.map(s => s.mons.map(m => [m.hp, m.boosts, m.isActive]))), before);
	assert.notEqual(JSON.stringify(c.sides.map(s => s.mons.map(m => [m.hp, m.boosts, m.isActive]))), before);
});

test('Fake Out flinches on turn 1 and fails afterwards', () => {
	const A = [mk('Incineroar', ['Fake Out', 'Flare Blitz']), mk('Rillaboom', ['Wood Hammer']), mk('Sneasler', ['Close Combat']), mk('Heatran', ['Heat Wave'])];
	const B = [mk('Garchomp', ['Dragon Claw']), mk('Gholdengo', ['Make It Rain']), mk('Primarina', ['Moonblast']), mk('Kingambit', ['Iron Head'])];
	const fo = { move: 'fakeout', target: { side: 1, slot: 0 } };
	const b = new Battle([A, B], [new Scripted([[fo], [fo]]), new Scripted([])], { seed: 1, log: true });
	b.start(); b.turn(); b.turn();
	const log = b.lines.join('\n');
	assert.match(log, /== Turn 1[\s\S]*Garchomp flinched[\s\S]*== Turn 2/);
	assert.match(log.split('== Turn 2')[1], /Incineroar used Fake Out\n {2}but it failed/);
});

test('Psychic Terrain blocks priority into grounded targets', () => {
	const A = [mk('Incineroar', ['Fake Out']), mk('Rillaboom', ['Wood Hammer']), mk('Sneasler', ['Close Combat']), mk('Heatran', ['Heat Wave'])];
	const B = [mk('Indeedee-F', ['Psychic'], { ability: 'Psychic Surge' }), mk('Gholdengo', ['Make It Rain']), mk('Primarina', ['Moonblast']), mk('Kingambit', ['Iron Head'])];
	const b = new Battle([A, B], [new Scripted([[{ move: 'fakeout', target: { side: 1, slot: 0 } }]]), new Scripted([])], { seed: 1, log: true });
	b.start(); b.turn();
	assert.match(b.lines.join('\n'), /Indeedee-F is protected by Psychic Terrain/);
});

test('only one Mega Evolution per side, and Mega Charizard-Y sets sun', () => {
	const A = [mk('Charizard', ['Heat Wave'], { item: 'Charizardite Y' }), mk('Metagross', ['Iron Head'], { item: 'Metagrossite' }), mk('Sneasler', ['Close Combat']), mk('Heatran', ['Heat Wave'])];
	const B = [mk('Rillaboom', ['Wood Hammer']), mk('Gholdengo', ['Make It Rain']), mk('Primarina', ['Moonblast']), mk('Kingambit', ['Iron Head'])];
	const both = [{ move: 'heatwave', mega: true }, { move: 'ironhead', target: { side: 1, slot: 0 }, mega: true }];
	const b = new Battle([A, B], [new Scripted([both]), new Scripted([])], { seed: 1, log: true });
	b.start(); b.turn();
	const log = b.lines.join('\n');
	assert.equal((log.match(/Mega Evolved/g) || []).length, 1);
	assert.match(log, /sun began/);
});

test('Trick Room reverses move order', () => {
	const A = [mk('Farigiraf', ['Trick Room', 'Psychic'], { ability: 'Armor Tail' }), mk('Camerupt', ['Earth Power']), mk('Sneasler', ['Close Combat']), mk('Heatran', ['Heat Wave'])];
	const B = [mk('Regieleki', ['Thunderbolt']), mk('Gholdengo', ['Make It Rain']), mk('Primarina', ['Moonblast']), mk('Kingambit', ['Iron Head'])];
	const plan = [[{ move: 'trickroom' }, { move: 'earthpower', target: { side: 1, slot: 1 } }], [{ move: 'psychic', target: { side: 1, slot: 0 } }, { move: 'earthpower', target: { side: 1, slot: 1 } }]];
	const b = new Battle([A, B], [new Scripted(plan), new Scripted([])], { seed: 1, log: true });
	b.start(); b.turn(); b.turn();
	const t2 = b.lines.join('\n').split('== Turn 2')[1];
	const order = [...t2.matchAll(/^(\S.*?) used/gm)].map(m => m[1]);
	assert.equal(order[0], 'Camerupt'); // slowest moves first
	assert.equal(order.at(-1), 'Regieleki');
});

test('statistics helpers', () => {
	const [lo, hi] = wilson(50, 100);
	assert.ok(lo > 40 && lo < 41 && hi > 59 && hi < 60);
	assert.ok(Math.abs(pearson([1, 2, 3], [2, 4, 6]) - 1) < 1e-12);
	assert.equal(spearman([1, 2, 3, 4], [10, 30, 20, 40]), 0.8);
});
