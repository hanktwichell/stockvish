import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseTeam } from '../src/team.mjs';
import { Battle } from '../src/battle.mjs';
import { HeuristicAI, SearchAI } from '../src/ai.mjs';
import { wilson, pearson, spearman } from '../src/tournament.mjs';
import { Dex } from '../src/dex.mjs';
import { prepareMatchup, solveGame, withPick } from '../src/prep.mjs';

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

test('Brick Break shatters Aurora Veil before it hits', () => {
	const A = [mk('Sneasler', ['Brick Break']), mk('Rillaboom', ['Wood Hammer']), mk('Incineroar', ['Flare Blitz']), mk('Heatran', ['Heat Wave'])];
	const B = [mk('Garchomp', ['Dragon Claw']), mk('Gholdengo', ['Make It Rain']), mk('Primarina', ['Moonblast']), mk('Kingambit', ['Iron Head'])];
	const b = new Battle([A, B], [new Scripted([[{ move: 'brickbreak', target: { side: 1, slot: 0 } }]]), new Scripted([])], { seed: 1, log: true });
	b.start();
	b.sides[1].cond.auroraVeil = 4;
	b.turn();
	assert.equal(b.sides[1].cond.auroraVeil, 0);
	assert.match(b.lines.join('\n'), /Sneasler shattered the screens/);
	// A Ghost-type target is immune, so the screens stay.
	const C = [mk('Gengar', ['Shadow Ball']), ...B.slice(1)];
	const c = new Battle([A, C], [new Scripted([[{ move: 'brickbreak', target: { side: 1, slot: 0 } }]]), new Scripted([])], { seed: 1 });
	c.start();
	c.sides[1].cond.auroraVeil = 4;
	c.turn();
	assert.ok(c.sides[1].cond.auroraVeil > 0);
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

// ------------------------------------------------------------------------------
// Trick Room piloting
const CAMERUPT = team('meta/gauntlet/g05-camerupt-tr.txt');
const GARDEVOIR = team('teams/gardevoir-trickroom.txt');
const SALAMENCE = team('meta/gauntlet/g11-salamence-basculegion.txt');
const started = (a, b, seed = 1) => { const bt = new Battle([a, b], [new HeuristicAI({ epsilon: 0 }), new HeuristicAI({ epsilon: 0 })], { seed }); bt.start(); return bt; };
const actsOf = pair => pair.acts.filter(Boolean).map(a => a.move);

test('team preview picks a Trick Room plan for a slow team and leads the setter', () => {
	const b = started(CAMERUPT, SALAMENCE);
	assert.equal(b.sides[0].plan, 'tr');
	assert.ok(b.sides[0].active.some(m => m.moves.includes('trickroom')));
	assert.equal(b.sides[1].plan, 'normal');
	assert.equal(started(FLOETTE, ZARD).sides[0].plan, 'normal'); // no setter, no plan
});

test('a Trick Room side sets the room on turn 1, and never twice in one turn', () => {
	let set = 0, n = 0;
	for (let seed = 1; seed <= 20; seed++) {
		const b = started(GARDEVOIR, SALAMENCE, seed);
		if (b.sides[0].plan !== 'tr') continue;
		n++;
		const best = new HeuristicAI({ epsilon: 0 }).rankPairs(b, 0)[0];
		const moves = actsOf(best);
		assert.ok(moves.filter(m => m === 'trickroom').length <= 1);
		if (moves.includes('trickroom')) set++;
	}
	assert.ok(n > 0 && set === n, `set Trick Room in ${set} of ${n} Trick Room-plan games`);
});

test('a side never cancels its own Trick Room', () => {
	const b = started(CAMERUPT, SALAMENCE);
	b.field.trickRoom = 4; b.field.trickRoomBy = 0;
	const pairs = new HeuristicAI({ epsilon: 0 }).rankPairs(b, 0);
	assert.ok(pairs.every(p => !actsOf(p).includes('trickroom')));
});

test('the opponent focuses an unset Trick Room setter', () => {
	const b = started(SALAMENCE, CAMERUPT);
	const setter = b.sides[1].active.find(m => m.moves.includes('trickroom'));
	assert.ok(setter, 'Camerupt team leads its setter');
	const ai = new HeuristicAI({ epsilon: 0 });
	const options = b.sides[0].active.flatMap(m => m.moves.filter(x => Dex.move(x).category !== 'Status' && x !== 'fakeout')
		.map(x => [m, x]));
	const scores = () => options.map(([m, x]) => ai.attackValue(b, m, Dex.move(x), x, setter, ai.context(b, b.sides[0]), false)?.score ?? 0);
	const before = scores();
	b.field.trickRoom = 4; b.field.trickRoomBy = 1;
	const after = scores();
	const i = before.findIndex(v => v > 0);
	assert.ok(i >= 0, 'some attack damages the setter');
	const down = before[i], up = after[i];
	assert.ok(down > up * 1.2, `attack on the setter: ${down.toFixed(0)} before the room vs ${up.toFixed(0)} after`);
});

test('solveGame finds the mixed equilibrium of rock-paper-scissors', () => {
	const { p, q, value } = solveGame([[0.5, 0, 1], [1, 0.5, 0], [0, 1, 0.5]]);
	assert.ok(Math.abs(value - 0.5) < 0.01);
	for (const x of [...p, ...q]) assert.ok(Math.abs(x - 1 / 3) < 0.03);
});

test('matchup preparation gives each side a valid mixed strategy that preview follows', () => {
	const G10 = team('meta/gauntlet/g10-heatran-mega-tr.txt');
	const { mixes, value } = prepareMatchup(FLOETTE, G10, { brings: 1, samples: 20, games: 1, brGames: 1, add: 1, seed: 3 });
	assert.ok(value >= 0 && value <= 1);
	mixes.forEach((mix, s) => {
		const sets = [FLOETTE, G10][s];
		assert.ok(Math.abs(mix.reduce((a, c) => a + c.w, 0) - 1) < 0.05);
		for (const c of mix) {
			assert.equal(new Set(c.bring).size, 4);
			assert.ok(c.bring.every(i => i >= 0 && i < sets.length));
			assert.ok(c.mega == null || c.bring.includes(c.mega));
		}
	});
	const pick = mixes[0][0];
	const b = new Battle([FLOETTE, G10], [withPick(new HeuristicAI(), pick), new HeuristicAI()], { seed: 1 });
	b.start();
	assert.deepEqual(b.sides[0].mons.map(m => m.set), pick.bring.map(i => FLOETTE[i]));
	assert.equal(b.sides[0].plannedMega, pick.mega == null ? null : FLOETTE[pick.mega]);
});

test('Perish Song KOs everything on the field at the end of the third turn after it', () => {
	const A = [mk('Primarina', ['Perish Song']), mk('Incineroar', ['Helping Hand']), mk('Sneasler', ['Helping Hand']), mk('Heatran', ['Helping Hand'])];
	const B = [mk('Garchomp', ['Helping Hand']), mk('Gholdengo', ['Helping Hand']), mk('Kingambit', ['Helping Hand']), mk('Whimsicott', ['Helping Hand'])];
	const b = new Battle([A, B], [new Scripted([]), new Scripted([])], { seed: 1, log: true });
	b.start();
	const first = b.allActive().slice();
	for (let t = 0; t < 3; t++) b.turn();
	assert.ok(first.every(m => m.alive && m.volatiles.perish === 1));
	b.turn();
	assert.ok(first.every(m => !m.alive));
	assert.match(b.lines.join('\n'), /Perish Song[\s\S]*but it failed/); // the second use finds no one without a count
});

test('Feint lifts Protect; Quick Guard blocks Fake Out', () => {
	const T = { side: 1, slot: 0 };
	const A = [mk('Sneasler', ['Feint']), mk('Incineroar', ['Fake Out']), mk('Heatran', ['Helping Hand']), mk('Garchomp', ['Helping Hand'])];
	const B = [mk('Kingambit', ['Protect']), mk('Whimsicott', ['Quick Guard']), mk('Gholdengo', ['Helping Hand']), mk('Farigiraf', ['Helping Hand'])];
	const b = new Battle([A, B], [new Scripted([[{ move: 'feint', target: T }, { move: 'fakeout', target: { side: 1, slot: 1 } }]]), new Scripted([])], { seed: 1, log: true });
	b.start();
	b.turn();
	const log = b.lines.join('\n');
	assert.match(log, /fell for the feint/);
	assert.ok(b.sides[1].active[0].hp < b.sides[1].active[0].maxhp);
	assert.match(log, /Quick Guard protected Whimsicott/);
	assert.equal(b.sides[1].active[1].hp, b.sides[1].active[1].maxhp);
});

test('Hyper Beam makes the user skip its next turn', () => {
	const A = [mk('Sylveon', ['Hyper Beam']), mk('Incineroar', ['Helping Hand']), mk('Heatran', ['Helping Hand']), mk('Garchomp', ['Helping Hand'])];
	const B = [mk('Kingambit', ['Helping Hand']), mk('Gholdengo', ['Helping Hand']), mk('Farigiraf', ['Helping Hand']), mk('Whimsicott', ['Helping Hand'])];
	const b = new Battle([A, B], [new Scripted([]), new Scripted([])], { seed: 3, log: true });
	b.start();
	b.turn();
	const hits = () => (b.lines.join('\n').match(/Sylveon used Hyper Beam/g) || []).length;
	assert.equal(hits(), 1);
	b.turn();
	assert.equal(hits(), 1);
	assert.match(b.lines.join('\n'), /Sylveon must recharge/);
});

test('Yawn puts the target to sleep at the end of the next turn; Beat Up hits once per healthy party member', () => {
	const A = [mk('Sylveon', ['Yawn']), mk('Farigiraf', ['Beat Up']), mk('Heatran', ['Helping Hand']), mk('Garchomp', ['Helping Hand'])];
	const B = [mk('Kingambit', ['Helping Hand']), mk('Gholdengo', ['Helping Hand']), mk('Incineroar', ['Helping Hand']), mk('Whimsicott', ['Helping Hand'])];
	const yawn = { move: 'yawn', target: { side: 1, slot: 0 } }, beat = { move: 'beatup', target: { side: 1, slot: 1 } };
	const b = new Battle([A, B], [new Scripted([[yawn, beat], [{ move: 'yawn', target: { side: 1, slot: 1 } }, beat]]), new Scripted([])], { seed: 1, log: true });
	b.start();
	b.turn();
	const k = b.sides[1].active[0];
	assert.equal(k.status, null);
	assert.equal(k.volatiles.yawn, 1);
	b.turn();
	assert.equal(k.status, 'slp');
	assert.match(b.lines.join('\n'), /Gholdengo took/);
});

test('Clangorous Soul costs a third of max HP and raises every stat', () => {
	const A = [mk('Kommo-o', ['Clangorous Soul']), mk('Incineroar', ['Helping Hand']), mk('Heatran', ['Helping Hand']), mk('Garchomp', ['Helping Hand'])];
	const B = [mk('Kingambit', ['Helping Hand']), mk('Gholdengo', ['Helping Hand']), mk('Farigiraf', ['Helping Hand']), mk('Whimsicott', ['Helping Hand'])];
	const b = new Battle([A, B], [new Scripted([]), new Scripted([])], { seed: 1, log: true });
	b.start();
	const k = b.sides[0].active[0];
	b.turn();
	assert.equal(k.hp, k.maxhp - Math.floor(k.maxhp / 3));
	assert.deepEqual([k.boosts.atk, k.boosts.def, k.boosts.spa, k.boosts.spd, k.boosts.spe], [1, 1, 1, 1, 1]);
});
