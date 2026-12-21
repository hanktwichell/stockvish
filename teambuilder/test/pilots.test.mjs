// The Showdown pilots (showdown/pilots.cjs) must always answer with a legal choice.
//
// 1. Offline (always runs): requests rebuilt from real ladder games (ladder/games/*.json + ladder/logs, our
//    side's protocol) at team preview, at every turn and at every forced switch, for each of the six styles.
//    Each answer must be one of the request's legal choices (engine/harness/lib/choices.js), and no answer
//    may come from the random-choice fallback.
// 2. Live (runs when Pokémon Showdown is built, see engine/harness/lib/sd.js): each style plays full local
//    Showdown battles with engine/harness/battle.js; Showdown must accept every choice.
//    PILOT_GAMES (default 2 per style) sets the number.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { ladderTeams, ladderCases } from '../showdown/ladder-cases.mjs';

const require = createRequire(import.meta.url);
const { makePilot, STYLES } = require('../showdown/pilots.cjs');
const C = require('../../engine/harness/lib/choices.js');

test('every pilot answers ladder-game requests with legal choices, without falling back', { timeout: 600_000 }, async () => {
	const cases = [...ladderCases(Number(process.env.PILOT_LADDER_GAMES ?? 12))];
	if (!cases.length) return; // no ladder data in this checkout
	const kinds = { preview: 0, move: 0, force: 0 };
	for (const style of STYLES) {
		const errors = [];
		const pilot = makePilot(style, { log: msg => errors.push(msg) });
		for (const c of cases) {
			const memo = {};
			const choice = await pilot.choose(c.request, { team: c.team, log: () => c.lines, memo, side: c.request.side.id });
			const where = `${style} ${c.g.room} rqid ${c.request.rqid ?? 'preview'}`;
			if (c.request.teamPreview) {
				assert.match(choice, /^team [1-6]{4}$/, where);
				assert.equal(new Set(choice.slice(5)).size, 4, where);
				if (style === STYLES[0]) kinds.preview++;
			} else {
				const legal = C.jointChoices(c.request);
				assert.ok(legal.includes(choice), `${where}: "${choice}" is not legal (${legal.slice(0, 6).join(' | ')} ...)`);
				if (style === STYLES[0]) kinds[c.request.forceSwitch ? 'force' : 'move']++;
			}
		}
		assert.equal(pilot.stats.fallbacks, 0, `${style}: ${pilot.stats.fallbacks} fallbacks, e.g. ${pilot.stats.errors[0]}`);
	}
	assert.ok(kinds.move > 20, `too few move requests (${kinds.move})`);
});

// Opponents may bring cosmetic or alternate formes this simulator does not list (on the ladder:
// Sinistcha-Masterpiece). Rename every opponent species to such a forme: the pilots must still answer
// without falling back.
test('pilots play through opponent formes this simulator does not know', { timeout: 300_000 }, async () => {
	const cases = [...ladderCases(3)].filter(c => !c.request.teamPreview);
	if (!cases.length) return;
	for (const style of STYLES) {
		const pilot = makePilot(style);
		for (const c of cases) {
			const opp = c.request.side.id === 'p1' ? 'p2' : 'p1';
			const lines = c.lines.map(l => {
				const p = l.split('|');
				if (p[1] === 'poke' && p[2] === opp) p[3] = p[3].replace(/^([^,]+)/, '$1-Masterpiece');
				else if (['switch', 'drag', 'replace', 'detailschange'].includes(p[1]) && p[2]?.startsWith(opp)) p[3] = p[3].replace(/^([^,]+)/, '$1-Masterpiece');
				return p.join('|');
			});
			const choice = await pilot.choose(c.request, { team: c.team, log: () => lines, memo: {}, side: c.request.side.id });
			assert.ok(C.jointChoices(c.request).includes(choice), `${style}: "${choice}" is not legal`);
		}
		assert.equal(pilot.stats.fallbacks, 0, `${style}: ${pilot.stats.fallbacks} fallbacks, e.g. ${pilot.stats.errors[0]}`);
	}
});

// Opponents' Megas: every Mega's base form must be a Pokémon this simulator knows, or the opponent's
// set cannot be built (Mega Floette's listed base is Floette, not in the format; its stone's user is
// Floette-Eternal). Then the two ladder games where this broke cautious and minimax.
test('every Mega resolves to a known base Pokémon', async () => {
	const { baseOf, guessSet } = await import('../showdown/bridge.mjs');
	const { Dex } = await import('../src/dex.mjs');
	const bad = Dex.allSpecies().filter(sp => sp.isMega).map(sp => sp.name).filter(n => !Dex.species(guessSet(baseOf(n)).species));
	assert.deepEqual(bad, []);
});
test('pilots play the ladder games with an opponent Mega Floette without falling back', { timeout: 300_000 }, async () => {
	const cases = [...ladderCases(10, { rooms: ['2732105913', '2732114745'] })];
	if (!cases.length) return; // those games are not in this checkout
	for (const style of STYLES) {
		const pilot = makePilot(style);
		for (const c of cases) {
			const choice = await pilot.choose(c.request, { team: c.team, log: () => c.lines, memo: {}, side: c.request.side.id });
			if (!c.request.teamPreview) assert.ok(C.jointChoices(c.request).includes(choice), `${style}: "${choice}" is not legal`);
		}
		assert.equal(pilot.stats.fallbacks, 0, `${style}: ${pilot.stats.fallbacks} fallbacks, e.g. ${pilot.stats.errors[0]}`);
	}
});

// Live Showdown battles, when Showdown is built.
let sd = null;
try { sd = require('../../engine/harness/lib/sd.js'); } catch { sd = null; }
test('each pilot plays local Showdown battles with no rejected choices', { skip: sd ? false : 'Pokémon Showdown is not built here (engine/harness/lib/sd.js)', timeout: 1_800_000 }, async () => {
	const { runBattle } = require('../../engine/harness/battle.js');
	const teams = ladderTeams();
	const names = Object.keys(teams);
	assert.ok(names.length >= 2, 'needs teams/showdown-teams.txt');
	const toSD = sets => sets.map(s => ({ name: '', species: s.species, item: s.item, ability: s.ability, nature: s.nature, moves: s.moves, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...s.sps }, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 }, level: 50, gender: '' }));
	const games = Number(process.env.PILOT_GAMES ?? 2);
	for (const style of STYLES) {
		for (let k = 0; k < games; k++) {
			const a = names[(k * 2) % names.length], b = names[(k * 2 + 1) % names.length];
			const pilot = makePilot(style), opp = makePilot(STYLES[(STYLES.indexOf(style) + 1 + k) % STYLES.length]);
			const r = await runBattle({ seed: 1000 + k, p1: { name: 'p1', team: toSD(teams[a]), player: pilot }, p2: { name: 'p2', team: toSD(teams[b]), player: opp }, keepLog: false });
			assert.equal(r.errors.length, 0, `${style} game ${k}: ${JSON.stringify(r.errors.slice(0, 3))}`);
			assert.equal(pilot.stats.fallbacks + opp.stats.fallbacks, 0, `${style} game ${k}: ${pilot.stats.errors[0] ?? opp.stats.errors[0]}`);
		}
	}
});
