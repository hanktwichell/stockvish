import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { Dex } from '../src/dex.mjs';
import { calcStat } from '../src/stats.mjs';
import { makePokemon, calcDamage, getSpeed } from '../src/damage.mjs';
import { parseTeam, validateTeam, exportTeam } from '../src/team.mjs';
import { optimizeSpread } from '../src/spread.mjs';
import { tuneSpread } from '../src/tune.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

test('Champions stat formula (level 50, SP)', () => {
	assert.equal(calcStat(100, 32, 'hp', 'Adamant'), 207); // base + SP + 75
	assert.equal(calcStat(125, 32, 'atk', 'Adamant'), 194); // floor((125+32+20)*1.1)
	assert.equal(calcStat(60, 0, 'spe', 'Brave'), 72); // floor(80*0.9)
});

test('Champions balance patch data is present', () => {
	assert.equal(Dex.move('Rock Slide').accuracy, 95);
	assert.equal(Dex.move('Rock Slide').secondary.chance, 20);
	assert.equal(Dex.move('Screech').accuracy, 100);
	assert.ok(Dex.species('Heatran-Mega'));
	assert.ok(Dex.item('Choice Specs'));
	assert.equal(Dex.item('Safety Goggles'), null);
});

test('damage matches hand calculation (grassy Wood Hammer)', () => {
	// Hand calc: BP 120 -> 156 (terrain 5325/4096); base floor(floor(22*156*194/94)/50)+2 = 143
	// rolls: 85% -> 121 -> STAB 181 -> x2 = 362 ; 100% -> 143 -> 214 -> 428
	const r = makePokemon({ species: 'Rillaboom', ability: 'Grassy Surge', nature: 'Adamant', sps: { atk: 32 } });
	const p = makePokemon({ species: 'Primarina', ability: 'Liquid Voice', nature: 'Modest' });
	const d = calcDamage(r, p, 'Wood Hammer', { terrain: 'grassy' });
	assert.equal(d.min, 362);
	assert.equal(d.max, 428);
});

test('spread, immunity and ability interactions', () => {
	const tran = makePokemon({ species: 'Heatran', ability: 'Flash Fire', nature: 'Modest', sps: { spa: 32 } });
	const gar = makePokemon({ species: 'Garchomp', item: 'Garchompite Z', mega: true, nature: 'Timid' });
	assert.equal(gar.ability, 'levitate');
	assert.equal(calcDamage(tran, gar, 'Earth Power').effectiveness, 0);
	const single = calcDamage(tran, gar, 'Heat Wave', {}, { spreadHit: false });
	const spread = calcDamage(tran, gar, 'Heat Wave');
	assert.ok(spread.max < single.max);
	// Flash Fire absorbs Fire
	assert.equal(calcDamage(tran, tran, 'Heat Wave').effectiveness, 0);
	// Liquid Voice turns Hyper Voice Water
	const prim = makePokemon({ species: 'Primarina', ability: 'Liquid Voice', nature: 'Modest' });
	assert.equal(calcDamage(prim, tran, 'Hyper Voice').type, 'Water');
});

test('Mega form uses Mega stats/ability; Unburden/Scarf speed', () => {
	const raichu = makePokemon({ species: 'Raichu', item: 'Raichunite Y', mega: true, nature: 'Timid', sps: { spe: 32 } });
	assert.equal(raichu.species.name, 'Raichu-Mega-Y');
	assert.equal(raichu.ability, 'noguard');
	assert.equal(getSpeed(raichu), 200);
	const sneas = makePokemon({ species: 'Sneasler', ability: 'Unburden', nature: 'Jolly', sps: { spe: 32 }, abilityOn: true });
	assert.equal(getSpeed(sneas), 378);
});

test('validator enforces Reg M-D rules', () => {
	const team = parseTeam(fs.readFileSync(path.join(ROOT, 'teams/floette-goodstuff.txt'), 'utf8'));
	assert.deepEqual(validateTeam(team), []);
	const broken = structuredClone(team);
	broken[1].item = broken[0].item; // Item Clause
	broken[1].moves[3] = 'Knock Off'; // Incineroar cannot learn Knock Off in Champions
	broken[3].sps = { atk: 32, spe: 32, hp: 4 }; // 68 SP
	const problems = validateTeam(broken).join('\n');
	assert.match(problems, /Item Clause/);
	assert.match(problems, /68 total SP/);
	assert.match(problems, /can't learn Knock Off/);
	// round-trip
	assert.deepEqual(parseTeam(exportTeam(team)).map(s => s.species), team.map(s => s.species));
});

test('spread optimizer meets benchmarks', () => {
	const sneasler = makePokemon({ species: 'Sneasler', item: 'White Herb', ability: 'Unburden', nature: 'Jolly', sps: { hp: 2, atk: 32, spe: 32 } });
	const r = optimizeSpread({
		set: { species: 'Floette-Eternal', item: 'Floettite', ability: 'Flower Veil', moves: [] },
		natures: ['Modest'], vary: ['hp', 'def', 'spa'], objective: 'spa',
		benches: [{ survive: { attacker: sneasler, move: 'Dire Claw' } }],
	});
	assert.ok(r);
	const total = Object.values(r.sps).reduce((a, b) => a + b, 0);
	assert.ok(total <= 66);
	const floette = makePokemon({ species: 'Floette-Eternal', item: 'Floettite', mega: true, nature: r.nature, sps: r.sps });
	assert.ok(calcDamage(sneasler, floette, 'Dire Claw').max < floette.stats.hp);
});

test('spread tuner keeps speed relations and KOs, and never loses survivals', () => {
	const meta = parseTeam(fs.readFileSync(new URL('../meta/threats.txt', import.meta.url), 'utf8'));
	const set = { species: 'Gholdengo', item: 'Choice Specs', ability: 'Good as Gold', nature: 'Modest', level: 50,
		sps: { hp: 32, spa: 32, spd: 2 }, moves: ['Make It Rain', 'Shadow Ball', 'Power Gem', 'Trick'] };
	const r = tuneSpread(set, meta);
	assert.ok(r);
	assert.ok(Object.values(r.sps).reduce((a, b) => a + b, 0) <= 66 && Object.values(r.sps).every(v => v <= 32));
	assert.ok(r.info.survivedAfter >= r.info.survivedBefore);
	const before = makePokemon(set), after = makePokemon({ ...set, sps: r.sps });
	for (const foe of meta.map(s => makePokemon({ ...s, mega: !!Dex.item(s.item)?.megaStone }))) {
		const v = getSpeed(before), w = getSpeed(foe), u = getSpeed(after);
		assert.equal(Math.sign(u - w), Math.sign(v - w), `speed relation vs ${foe.species.name}`);
		for (const m of set.moves.slice(0, 3)) if (calcDamage(before, foe, m).koChance >= 0.5) assert.ok(calcDamage(after, foe, m).koChance >= 0.5, `${m} KO on ${foe.species.name}`);
	}
});

test('all shipped teams are legal', () => {
	for (const f of fs.readdirSync(path.join(ROOT, 'teams')).filter(f => f.endsWith('.txt'))) {
		const problems = validateTeam(parseTeam(fs.readFileSync(path.join(ROOT, 'teams', f), 'utf8')));
		assert.deepEqual(problems, [], f);
	}
});
