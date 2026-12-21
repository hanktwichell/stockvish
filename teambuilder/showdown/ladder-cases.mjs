// Showdown-shaped requests rebuilt from real ladder games, for testing showdown/pilots.cjs offline (no
// Pokémon Showdown needed): ladder/games/*.json says which of our teams played and what it brought,
// ladder/logs/*.log is our side's protocol. Yields team preview, move and forced-switch requests with the
// log up to that point. Approximate: PP, disabled moves and our stats are not in the logs.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { parseTeam } from '../src/team.mjs';
import { Dex, toID } from '../src/dex.mjs';

const require = createRequire(import.meta.url);
const REPO = path.resolve(import.meta.dirname, '..', '..');
const C = require('../../engine/harness/lib/choices.js');

// Our teams by display name, from the ladder's rotation file.
export function ladderTeams() {
	const f = path.join(REPO, 'teams/showdown-teams.txt');
	if (!fs.existsSync(f)) return {};
	const out = {};
	for (const block of fs.readFileSync(f, 'utf8').split(/^===\s*/m).slice(1)) {
		const name = /^\[[^\]]*\]\s*(.*?)\s*===/.exec(block)?.[1]?.replace(/^Stockvish\//, '');
		if (name) out[name] = parseTeam(block.replace(/^.*===\s*\n/, ''));
	}
	return out;
}

const speciesOf = d => String(d).split(',')[0].trim();

// A Showdown-shaped request for our side at line i of the log (move request, or forced switch).
function synthRequest(lines, i, me, sets, brought, kind) {
	const state = new Map(); // nick -> {species, hp, max, status, fainted}
	const active = [null, null];
	let megaUsed = false;
	for (const raw of lines.slice(0, i)) {
		const p = raw.split('|');
		const id = /^(p[12])([ab])?: (.*)$/.exec(p[2] ?? '');
		if (!id || id[1] !== me) continue;
		const nick = id[3];
		const s = state.get(nick) ?? { species: nick, hp: 0, max: 0, status: null, fainted: false };
		const cond = c => { const [hp, st] = String(c).split(' '); const [a, b] = hp.split('/').map(Number); s.hp = a || 0; if (b) s.max = b; s.fainted = hp === '0' || st === 'fnt'; if (st && st !== 'fnt') s.status = st; };
		if (['switch', 'drag'].includes(p[1])) { s.species = speciesOf(p[3]); cond(p[4]); active['ab'.indexOf(id[2])] = nick; }
		else if (p[1] === 'detailschange') s.species = speciesOf(p[3]);
		else if (p[1] === '-mega') megaUsed = true;
		else if (['-damage', '-heal', '-sethp'].includes(p[1])) cond(p[3]);
		else if (p[1] === 'faint') { s.fainted = true; s.hp = 0; }
		else if (p[1] === '-status') s.status = p[3];
		else if (p[1] === '-curestatus') s.status = null;
		state.set(nick, s);
	}
	// side.pokemon: the actives first, then the rest of the brought Pokémon.
	const setFor = sp => sets.find(s => toID(s.species) === toID(sp) || toID(Dex.megaFor(s.species, s.item)?.name) === toID(sp) || toID(Dex.species(sp)?.baseSpecies) === toID(s.species));
	const order = [...active.filter(Boolean)];
	for (const sp of brought) {
		const nick = [...state.keys()].find(n => setFor(state.get(n).species) === setFor(sp)) ?? sp;
		if (!order.includes(nick)) order.push(nick);
	}
	const pokemon = order.map((nick, k) => {
		const st = state.get(nick) ?? { species: nick, hp: 0, max: 0, status: null, fainted: false };
		const set = setFor(st.species) ?? sets[0];
		const max = st.max || 150;
		const hp = st.max ? st.hp : max;
		return {
			ident: `${me}: ${nick}`, details: `${st.species}, L50`,
			condition: st.fainted ? '0 fnt' : `${hp}/${max}${st.status ? ' ' + st.status : ''}`,
			active: k < 2 && active.includes(nick), stats: {}, moves: set.moves.map(toID),
			baseAbility: toID(set.ability), item: toID(set.item), ability: toID(set.ability),
		};
	});
	const side = { name: 'us', id: me, pokemon };
	if (kind === 'force') {
		const forceSwitch = [0, 1].map(k => !!pokemon[k] && pokemon[k].active && /fnt/.test(pokemon[k].condition));
		return { forceSwitch, side, rqid: i };
	}
	const act = pokemon.slice(0, 2).map(pk => {
		if (!pk.active || /fnt/.test(pk.condition)) return null;
		const set = setFor(speciesOf(pk.details)) ?? sets[0];
		const canMega = !megaUsed && !!Dex.megaFor(set.species, set.item) && !Dex.species(speciesOf(pk.details))?.isMega;
		return {
			moves: set.moves.map(m => ({ move: Dex.move(m)?.name ?? m, id: toID(m), pp: 8, maxpp: 8, target: Dex.move(m)?.target ?? 'normal', disabled: false })),
			...(canMega ? { canMegaEvo: true } : {}),
		};
	});
	if (!act[0] && !act[1]) return null;
	const active2 = act.map(a => a ?? { moves: [{ move: 'Struggle', id: 'struggle', pp: 1, maxpp: 1, target: 'randomNormal', disabled: false }] });
	return { active: active2, side, rqid: i };
}

export function* ladderCases(limit, { rooms } = {}) {
	const teams = ladderTeams();
	const gamesDir = path.join(REPO, 'ladder/games');
	if (!fs.existsSync(gamesDir)) return;
	let n = 0;
	const files = fs.readdirSync(gamesDir).filter(f => f.endsWith('.json') && (!rooms || rooms.some(r => f.includes(r)))).sort();
	// spread across teams: every k-th game
	const step = Math.max(1, Math.floor(files.length / limit));
	for (let fi = 0; fi < files.length && n < limit; fi += step) {
		const g = JSON.parse(fs.readFileSync(path.join(gamesDir, files[fi]), 'utf8'));
		const name = g.us?.team?.replace(/^Recommended /, 'Team ');
		const sets = teams[name] ?? teams[g.us?.team];
		const logFile = path.join(REPO, 'ladder/logs', g.room + '.log');
		if (!sets || !fs.existsSync(logFile)) continue;
		const lines = fs.readFileSync(logFile, 'utf8').split('\n');
		const me = g.us.side;
		const brought = g.us.brought ?? [];
		// Skip games played with an earlier build of the team (a Pokémon no longer in the file).
		const has = sp => sets.some(s => toID(s.species) === toID(sp) || toID(Dex.megaFor(s.species, s.item)?.name) === toID(sp));
		if (!(g.us.preview ?? brought).every(has)) continue;
		// team preview
		const pv = lines.findIndex(l => l.startsWith('|teampreview'));
		if (pv >= 0) yield { g, lines: lines.slice(0, pv + 1), request: { teamPreview: true, maxChosenTeamSize: 4, side: { id: me, name: 'us', pokemon: sets.map(s => ({ ident: `${me}: ${s.species}`, details: `${s.species}, L50`, condition: '100/100', active: false, moves: s.moves.map(toID), item: toID(s.item), ability: toID(s.ability), baseAbility: toID(s.ability), stats: {} })) } }, team: sets };
		let fainted = false;
		for (let i = 0; i < lines.length; i++) {
			const l = lines[i];
			if (l.startsWith(`|faint|${me}`)) fainted = true;
			if (l.startsWith('|upkeep') && fainted) {
				const r = synthRequest(lines, i + 1, me, sets, brought, 'force');
				if (r && r.forceSwitch.some(Boolean) && C.benchIndices(r).length) yield { g, lines: lines.slice(0, i + 1), request: r, team: sets };
				fainted = false;
			}
			if (l.startsWith('|turn|')) {
				const r = synthRequest(lines, i + 1, me, sets, brought, 'move');
				if (r) yield { g, lines: lines.slice(0, i + 1), request: r, team: sets };
			}
		}
		n++;
	}
}

