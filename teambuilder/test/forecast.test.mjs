import test from 'node:test';
import assert from 'node:assert/strict';
import { assignArchetypes, eventStats, fit, teamScore } from '../src/forecast.mjs';

test('teamScore reads W-L records and falls back to placement', () => {
	assert.equal(teamScore({ record: '10-2' }), 10 / 12);
	assert.equal(teamScore({ place: 1 }, 100), 1);
	assert.equal(teamScore({ place: 100 }, 100), 0);
});

test('archetypes group teams sharing 4+ Pokémon; the forecast learns a rock-paper-scissors cycle', () => {
	const A = [['Charizard', 'Venusaur', 'Farigiraf', 'Incineroar', 'Sylveon', 'Garchomp'], ['Tyranitar', 'Excadrill', 'Sneasler', 'Milotic', 'Sinistcha', 'Salamence'], ['Pelipper', 'Basculegion', 'Archaludon', 'Grimmsnarl', 'Metagross', 'Garchomp']];
	const M = [[0.5, 0.7, 0.3], [0.3, 0.5, 0.7], [0.7, 0.3, 0.5]];
	let s = [0.6, 0.25, 0.15], seed = 7;
	const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
	const events = [];
	for (let k = 0; k < 10; k++) {
		const f = s.map((_, a) => s.reduce((acc, q, b) => acc + q * M[a][b], 0));
		const teams = [];
		for (let i = 0; i < 200; i++) {
			let r = rnd(), a = 0;
			while (r > s[a] && a < 2) { r -= s[a]; a++; }
			const w = Math.round(9 * Math.min(0.95, Math.max(0.05, f[a] + (rnd() - 0.5) * 0.3)));
			const p = [...A[a]]; if (i % 5 === 0) p[5] = 'Rillaboom'; // variants still group together
			teams.push({ pokemon: p, record: `${w}-${9 - w}` });
		}
		events.push({ name: 'e' + k, date: `2026-11-${10 + k}`, teams });
		const z = s.map((x, a) => x * Math.exp(6 * (f[a] - 0.5))), t = z.reduce((p, q) => p + q);
		s = z.map(x => x / t);
	}
	const arch = assignArchetypes(events);
	assert.equal(arch.length, 3);
	const b = fit(eventStats(events, arch.length), arch);
	assert.ok(b.p.eta > 0);
	assert.ok(b.r.model > b.r.last + 0.03, `model ${b.r.model} vs last ${b.r.last}`);
});
