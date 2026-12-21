// Showdown bridge for this simulator's pilots (src/ai.mjs PILOTS): turns a Pokémon Showdown request plus
// the battle protocol seen so far into this simulator's Battle state, asks the pilot for its actions, and
// writes them as a Showdown choice string that is checked against the request's legal options.
// Used by showdown/pilots.cjs (the CommonJS entry point for the ladder client and engine/harness).
//
// What it knows: our side exactly (request: HP, status, item, stats, moves, PP) plus what the protocol
// shows (boosts, field, side conditions, who moved what). The opponent's sets are guessed: each Pokémon's
// most common ability, item, moves and spread on the ladder (engine/data/usage.json), with every revealed
// move, item and ability taking priority. Closed team sheets only.
import { createRequire } from 'node:module';
import { Battle, Mon } from '../src/battle.mjs';
import { PILOTS } from '../src/ai.mjs';
import { Dex, toID } from '../src/dex.mjs';
import { parseTeam } from '../src/team.mjs';

const require = createRequire(import.meta.url);
const C = require('../../engine/harness/lib/choices.js');
const USAGE = (() => {
	try {
		const u = require('../../engine/data/usage.json').species;
		return Object.fromEntries(Object.entries(u).map(([k, v]) => [toID(k), v]));
	} catch { return {}; }
})();

const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
const PROTECT = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark']);
const WEATHER = { sunnyday: 'sun', desolateland: 'sun', raindance: 'rain', primordialsea: 'rain', sandstorm: 'sand', snowscape: 'snow', snow: 'snow', hail: 'snow' };
const TERRAIN = { grassyterrain: 'grassy', electricterrain: 'electric', psychicterrain: 'psychic', mistyterrain: 'misty' };
const SIDE_COND = { tailwind: ['tailwind', 4], auroraveil: ['auroraVeil', 5], reflect: ['reflect', 5], lightscreen: ['lightScreen', 5] };

// ---------------------------------------------------------------------------------------------------------
// Protocol
// Cosmetic and alternate formes this simulator does not list (Sinistcha-Masterpiece, Polteageist-Antique,
// Vivillon-Fancy, Maushold-Four, the team preview's Urshifu-*) play as the base species: drop trailing
// "-Forme" parts until the name is one the simulator knows.
const KNOWN = new Map();
export function knownSpecies(name) {
	name = String(name).trim();
	if (!KNOWN.has(name)) {
		let n = name.replace(/-\*$/, '');
		while (!Dex.species(n) && n.includes('-')) n = n.slice(0, n.lastIndexOf('-'));
		KNOWN.set(name, Dex.species(n) ? n : name);
	}
	return KNOWN.get(name);
}
const speciesOf = details => knownSpecies(String(details).split(',')[0]);
const parseIdent = s => { const m = /^(p[12])([ab])?: ?(.*)$/.exec(String(s).trim()); return m ? { side: m[1], slot: m[2] ? 'ab'.indexOf(m[2]) : -1, nick: m[3] } : null; };
function parseCond(s) {
	const [hpPart, status] = String(s ?? '').trim().split(/\s+/);
	if (hpPart === '0' || status === 'fnt') return { hp: 0, max: 100, status: null, fainted: true };
	const [hp, max] = hpPart.split('/').map(Number);
	return { hp: hp || 0, max: max || 100, status: status && status !== 'fnt' ? status : null, fainted: false };
}
const effectId = s => toID(String(s ?? '').replace(/^(move|ability|item):\s*/, ''));

/** Reads the protocol lines one side's client has seen into a summary of the battle so far. */
export function parseLog(lines) {
	const S = {
		turn: 0, preview: { p1: [], p2: [] }, teamsize: { p1: 4, p2: 4 },
		mons: { p1: new Map(), p2: new Map() }, active: { p1: [null, null], p2: [null, null] },
		weather: null, weatherEnd: 0, terrain: null, terrainEnd: 0, trEnd: 0,
		side: { p1: { conds: {}, mega: false }, p2: { conds: {}, mega: false } },
	};
	// Last turn an effect set now is still up: set before turn 1 it covers turns 1..dur, set during turn T it
	// covers T..T+dur-1.
	const until = dur => (S.turn === 0 ? dur : S.turn + dur - 1);
	const mon = (side, nick, species) => {
		let m = S.mons[side].get(nick);
		if (!m) {
			m = { nick, species: species ?? nick, base: null, hp: 100, max: 100, status: null, fainted: false, boosts: {},
				moves: new Set(), item: null, itemGone: false, ability: null, mega: false, entered: 0, lastMove: null,
				protectStreak: 0, vol: {} };
			S.mons[side].set(nick, m);
		}
		if (species) m.species = species;
		return m;
	};
	const byIdent = s => { const id = parseIdent(s); return id ? mon(id.side, id.nick) : null; };
	const reveal = (parts, target) => {
		// "[from] ability: X|[of] p2a: Y" and "[from] item: X" reveal the source's ability or item.
		const from = parts.find(p => p.startsWith('[from] '));
		if (!from) return;
		const of = parts.find(p => p.startsWith('[of] '));
		const who = of ? byIdent(of.slice(5)) : target;
		if (!who) return;
		const f = from.slice(7);
		if (f.startsWith('ability: ')) who.ability = f.slice(9);
		else if (f.startsWith('item: ')) who.item = f.slice(6);
	};
	for (const raw of lines) {
		if (typeof raw !== 'string' || raw[0] !== '|') continue;
		const p = raw.split('|');
		const cmd = p[1];
		switch (cmd) {
		case 'turn': S.turn = Number(p[2]) || S.turn; break;
		case 'poke': S.preview[p[2]]?.push(speciesOf(p[3])); break;
		case 'teamsize': S.teamsize[p[2]] = Number(p[3]) || 4; break;
		case 'switch': case 'drag': case 'replace': {
			const id = parseIdent(p[2]);
			if (!id) break;
			const prev = S.active[id.side][id.slot];
			if (prev && prev !== id.nick) {
				const o = S.mons[id.side].get(prev);
				if (o) { o.boosts = {}; o.vol = {}; o.protectStreak = 0; o.lastMove = null; }
			}
			const m = mon(id.side, id.nick, speciesOf(p[3]));
			const c = parseCond(p[4]);
			Object.assign(m, { hp: c.hp, max: c.max, status: c.status, fainted: c.fainted });
			if (/-Mega/.test(m.species)) m.mega = true;
			if (cmd !== 'replace') { m.entered = S.turn; m.boosts = {}; m.vol = {}; m.protectStreak = 0; m.lastMove = null; }
			S.active[id.side][id.slot] = id.nick;
			break;
		}
		case 'detailschange': case '-formechange': {
			const m = byIdent(p[2]);
			if (m) { m.species = speciesOf(p[3]); if (/-Mega/.test(m.species)) m.mega = true; }
			break;
		}
		case '-mega': {
			const id = parseIdent(p[2]);
			if (!id) break;
			const m = mon(id.side, id.nick);
			m.mega = true; S.side[id.side].mega = true;
			if (p[4]) m.item = p[4];
			break;
		}
		case '-damage': case '-heal': case '-sethp': {
			const m = byIdent(p[2]);
			if (!m) break;
			const c = parseCond(p[3]);
			Object.assign(m, { hp: c.hp, max: c.max, fainted: c.fainted });
			if (c.status) m.status = c.status;
			reveal(p, m);
			break;
		}
		case 'faint': { const m = byIdent(p[2]); if (m) { m.fainted = true; m.hp = 0; } break; }
		case '-status': { const m = byIdent(p[2]); if (m) { m.status = p[3]; reveal(p, m); } break; }
		case '-curestatus': { const m = byIdent(p[2]); if (m) m.status = null; break; }
		case '-cureteam': { const id = parseIdent(p[2]); if (id) for (const m of S.mons[id.side].values()) m.status = null; break; }
		case '-boost': case '-unboost': {
			const m = byIdent(p[2]);
			if (!m) break;
			const n = (Number(p[4]) || 0) * (cmd === '-unboost' ? -1 : 1);
			m.boosts[p[3]] = Math.max(-6, Math.min(6, (m.boosts[p[3]] ?? 0) + n));
			break;
		}
		case '-setboost': { const m = byIdent(p[2]); if (m) m.boosts[p[3]] = Number(p[4]) || 0; break; }
		case '-clearboost': { const m = byIdent(p[2]); if (m) m.boosts = {}; break; }
		case '-clearnegativeboost': { const m = byIdent(p[2]); if (m) for (const k of Object.keys(m.boosts)) if (m.boosts[k] < 0) m.boosts[k] = 0; break; }
		case '-clearallboost': for (const side of ['p1', 'p2']) for (const m of S.mons[side].values()) m.boosts = {}; break;
		case 'move': {
			const m = byIdent(p[2]);
			if (!m) break;
			const id = toID(p[3]);
			if (!p.some(x => x.startsWith('[from]'))) m.moves.add(id);
			if (PROTECT.has(id)) m.protectStreak++; else m.protectStreak = 0;
			m.lastMove = id;
			break;
		}
		case '-item': { const m = byIdent(p[2]); if (m) { m.item = p[3]; m.itemGone = false; } break; }
		case '-enditem': { const m = byIdent(p[2]); if (m) { m.item = p[3]; m.itemGone = true; } break; }
		case '-ability': { const m = byIdent(p[2]); if (m) m.ability = p[3]; reveal(p, m); break; }
		case '-weather': {
			const w = toID(p[2]);
			if (w === 'none' || !w) { S.weather = null; break; }
			if (p.includes('[upkeep]')) { S.weather = WEATHER[w] ?? S.weather; break; }
			S.weather = WEATHER[w] ?? null; S.weatherEnd = until(5);
			reveal(p, null);
			break;
		}
		case '-fieldstart': {
			const e = effectId(p[2]);
			if (e === 'trickroom') S.trEnd = until(5);
			else if (TERRAIN[e]) { S.terrain = TERRAIN[e]; S.terrainEnd = until(5); }
			reveal(p, null);
			break;
		}
		case '-fieldend': {
			const e = effectId(p[2]);
			if (e === 'trickroom') S.trEnd = 0;
			else if (TERRAIN[e] && S.terrain === TERRAIN[e]) S.terrain = null;
			break;
		}
		case '-sidestart': case '-sideend': {
			const side = String(p[2]).slice(0, 2);
			const sc = SIDE_COND[effectId(p[3])];
			if (!sc || !S.side[side]) break;
			if (cmd === '-sidestart') S.side[side].conds[sc[0]] = until(sc[1]);
			else delete S.side[side].conds[sc[0]];
			break;
		}
		case '-start': case '-end': {
			const m = byIdent(p[2]);
			if (!m) break;
			const e = effectId(p[3]);
			if (cmd === '-end') { delete m.vol[e]; break; }
			if (e === 'substitute') m.vol.substitute = true;
			else if (e === 'taunt') m.vol.taunt = 3;
			else if (e === 'encore') m.vol.encore = { move: m.lastMove, turns: 3 };
			else if (/^perish\d$/.test(e)) m.vol.perish = Number(e.slice(6));
			reveal(p, m);
			break;
		}
		default: break;
		}
	}
	return S;
}

// ---------------------------------------------------------------------------------------------------------
// Sets
/** Our team as this simulator's sets: from Showdown PokemonSets (evs are Stat Points in Champions) or a paste. */
export function ourSets(team) {
	if (typeof team === 'string') return parseTeam(team);
	return (team ?? []).map(s => ({
		name: s.name || undefined, species: s.species, item: s.item || '', ability: s.ability || '',
		nature: s.nature || 'Hardy', moves: (s.moves ?? []).map(m => (typeof m === 'string' ? m : m.name ?? m.id)),
		sps: Object.fromEntries(STATS.map(k => [k, Number(s.sps?.[k] ?? s.evs?.[k] ?? 0)])),
	}));
}

const MEGA_STONE = (() => {
	const out = {};
	for (const sp of Dex.allSpecies()) if (sp.isMega && sp.requiredItem) out[toID(sp.name)] = sp.requiredItem;
	return out;
})();
// A Mega's base form is the Pokémon its stone belongs to: Mega Floette comes from Floette-Eternal, which
// differs from its listed baseSpecies (Floette, not in this format).
export const baseOf = name => {
	const sp = Dex.species(name);
	if (!sp?.isMega) return sp?.name ?? name;
	const user = Object.keys(Dex.item(sp.requiredItem)?.megaStone ?? {}).find(u => Dex.species(u));
	return user ?? sp.baseSpecies;
};

/** A guessed set for an opponent's Pokémon: ladder usage, overridden by what the battle revealed. */
export function guessSet(species, seen = {}) {
	const sp = Dex.species(species) ?? Dex.species(baseOf(species));
	const name = sp?.name ?? species;
	const u = USAGE[toID(name)] ?? USAGE[toID(baseOf(name))];
	const set = { species: name, item: '', ability: '', nature: 'Hardy', moves: [], sps: {} };
	if (u) {
		set.ability = u.abilities?.[0]?.[0] ?? '';
		set.item = u.items?.[0]?.[0] ?? '';
		const [nature, spread] = String(u.spreads?.[0]?.[0] ?? 'Hardy:2/0/0/0/0/0').split(':');
		set.nature = nature;
		spread.split('/').forEach((v, i) => { set.sps[STATS[i]] = Number(v) || 0; });
	}
	if (!set.ability && sp) set.ability = Object.values(sp.abilities)[0];
	if (seen.ability) set.ability = toID(seen.ability);
	if (seen.item && !seen.itemGone) set.item = toID(seen.item);
	if (seen.megaSpecies && MEGA_STONE[toID(seen.megaSpecies)]) set.item = toID(MEGA_STONE[toID(seen.megaSpecies)]);
	const moves = [...(seen.moves ?? [])].filter(m => Dex.move(m));
	for (const [m] of u?.moves ?? []) {
		if (moves.length >= 4) break;
		if (!moves.includes(m) && Dex.move(m)) moves.push(m);
	}
	if (moves.length < 4 && sp) {
		// No usage data: the strongest same-type attacks it can learn, then Protect.
		const learn = Dex.learnset(sp).map(id => Dex.move(id)).filter(mv => mv && mv.category !== 'Status' && sp.types.includes(mv.type) && !mv.self?.volatileStatus);
		learn.sort((a, b) => (b.basePower ?? 0) - (a.basePower ?? 0));
		for (const mv of learn) { if (moves.length >= 3) break; if (!moves.includes(toID(mv.name))) moves.push(toID(mv.name)); }
		if (moves.length < 4 && Dex.canLearn(sp, 'protect') && !moves.includes('protect')) moves.push('protect');
	}
	set.moves = moves.length ? moves.slice(0, 4) : ['tackle'];
	return set;
}

// ---------------------------------------------------------------------------------------------------------
// State
function matchSet(sets, nick, species, used) {
	const free = sets.filter(s => !used.has(s));
	return free.find(s => s.name && s.name === nick)
		?? free.find(s => toID(s.species) === toID(species))
		?? free.find(s => toID(Dex.megaFor(s.species, s.item)?.name) === toID(species))
		?? free.find(s => toID(baseOf(s.species)) === toID(baseOf(species)))
		?? null;
}

const remaining = (end, turn) => (end ? Math.max(0, end - turn + 1) : 0);

/** This simulator's Battle for the current decision, with our side as side 0. */
export function buildBattle(request, lines, team, memo, ais) {
	const S = parseLog(lines);
	const me = request.side.id, opp = me === 'p1' ? 'p2' : 'p1';
	const turn = S.turn;
	const mine = ourSets(team);
	// Our Pokémon, in request order (the actives first).
	const used = new Set();
	const reqMons = request.side.pokemon;
	const ourBrought = reqMons.map(p => {
		const nick = parseIdent(p.ident)?.nick ?? speciesOf(p.details);
		const s = matchSet(mine, nick, speciesOf(p.details), used);
		if (s) used.add(s);
		return { p, nick, set: s ?? guessSet(speciesOf(p.details)) };
	});
	const ourFull = [...ourBrought.map(x => x.set), ...mine.filter(s => !used.has(s))];
	// Opponent: everything revealed, then unrevealed preview Pokémon (most used first) up to its team size.
	const seen = [...S.mons[opp].values()];
	const seenBases = new Set(seen.map(m => toID(baseOf(m.species))));
	const unrevealed = S.preview[opp].filter(sp => !seenBases.has(toID(baseOf(sp))))
		.sort((a, b) => (USAGE[toID(b)]?.usage ?? 0) - (USAGE[toID(a)]?.usage ?? 0));
	const oppEntries = [
		...seen.map(m => ({ m, set: guessSet(m.mega ? baseOf(m.species) : m.species, { ...m, megaSpecies: m.mega ? m.species : null }) })),
		...unrevealed.slice(0, Math.max(0, (S.teamsize[opp] || 4) - seen.length)).map(sp => ({ m: null, set: guessSet(sp) })),
	];
	const oppFull = [...oppEntries.map(e => e.set), ...unrevealed.slice(Math.max(0, (S.teamsize[opp] || 4) - seen.length)).map(sp => guessSet(sp))];

	const battle = new Battle([ourFull, oppFull.length ? oppFull : [guessSet('Incineroar')]], ais, { seed: (Math.random() * 2 ** 31) >>> 0 });
	battle.turnNum = turn;
	const [us, them] = battle.sides;

	const applyLog = (m, L) => {
		if (!L) return;
		for (const [k, v] of Object.entries(L.boosts)) if (k in m.boosts) m.boosts[k] = v;
		m.activeTurns = Math.max(1, turn - L.entered);
		m.lastMove = L.lastMove;
		m.protectCount = L.protectStreak;
		if (L.vol.substitute) m.volatiles.substitute = Math.floor(m.maxhp / 4);
		if (L.vol.taunt) m.volatiles.taunt = L.vol.taunt;
		if (L.vol.encore?.move) m.volatiles.encore = { ...L.vol.encore };
		if (L.vol.perish) m.volatiles.perish = L.vol.perish;
		if (L.lastMove && Dex.item(m.item)?.isChoice) m.volatiles.choiceLock = L.lastMove;
	};
	const toMega = (m, speciesName, ability) => {
		const sp = Dex.species(speciesName);
		if (!sp) return;
		const hp = m.maxhp;
		m.setForm(sp, ability || Object.values(sp.abilities)[0]);
		m.maxhp = hp; m.stats.hp = hp;
	};

	// Our side: the request is exact for HP, status, item and stats.
	us.mons = ourBrought.map((x, k) => {
		const m = new Mon(x.set, us, k);
		const c = parseCond(x.p.condition);
		const sp = speciesOf(x.p.details);
		if (Dex.species(sp)?.isMega) { toMega(m, sp, x.p.ability || x.p.baseAbility); us.megaUsed = true; }
		if (c.max > 1) { m.maxhp = c.max; m.stats.hp = c.max; }
		m.hp = c.fainted ? 0 : c.hp;
		m.fainted = c.fainted;
		m.status = c.status;
		m.item = toID(x.p.item ?? m.item);
		if (x.p.stats) for (const k of ['atk', 'def', 'spa', 'spd', 'spe']) if (x.p.stats[k]) m.stats[k] = x.p.stats[k];
		applyLog(m, S.mons[me].get(x.nick));
		return m;
	});
	if (S.side[me].mega) us.megaUsed = true;
	const nActive = (request.active ?? request.forceSwitch ?? [0, 0]).length;
	for (let slot = 0; slot < nActive; slot++) {
		const m = us.mons[slot];
		// A forced-switch slot keeps its fainted Pokémon here; the switch handling clears it.
		if (m && reqMons[slot]?.active) { m.isActive = true; m.slot = slot; us.active[slot] = m; }
	}

	// Their side.
	them.mons = oppEntries.map((e, k) => {
		const m = new Mon(e.set, them, k);
		const L = e.m;
		if (L) {
			if (L.mega) { toMega(m, L.species, L.ability); them.megaUsed = true; }
			m.hp = L.fainted ? 0 : Math.max(1, Math.round(m.maxhp * L.hp / (L.max || 100)));
			m.fainted = L.fainted;
			m.status = L.status;
			if (L.itemGone) m.item = '';
			applyLog(m, L);
		}
		return m;
	});
	if (S.side[opp].mega) them.megaUsed = true;
	S.active[opp].forEach((nick, slot) => {
		if (!nick) return;
		const k = oppEntries.findIndex(e => e.m?.nick === nick);
		const m = them.mons[k];
		if (m && m.alive) { m.isActive = true; m.slot = slot; them.active[slot] = m; }
	});

	// Field and side conditions.
	battle.field.weather = S.weather;
	battle.field.weatherTurns = S.weather ? Math.max(1, remaining(S.weatherEnd, turn) || 5) : 0;
	battle.field.terrain = S.terrain;
	battle.field.terrainTurns = S.terrain ? Math.max(1, remaining(S.terrainEnd, turn) || 5) : 0;
	battle.field.trickRoom = remaining(S.trEnd, turn);
	for (const [side, id] of [[us, me], [them, opp]]) {
		for (const [k, end] of Object.entries(S.side[id].conds)) side.cond[k] = Math.max(1, remaining(end, turn));
	}
	// The game plan chosen at team preview.
	us.plan = memo.plan ?? 'normal';
	us.plannedMega = memo.megaSpecies ? us.mons.find(m => toID(m.set.species) === toID(memo.megaSpecies))?.set ?? null : null;
	return { battle, S, me, opp };
}

// ---------------------------------------------------------------------------------------------------------
// Choices
/** How often the pilot's own action had to be replaced by the closest legal one (for tests and logs). */
export const counters = { slots: 0, fixed: 0, noAction: 0 };
function legalize(request, slot, wanted, opts) {
	const legal = C.slotOptions(request, slot, opts);
	if (!wanted) return { opt: legal[0], fixed: true };
	const exact = legal.find(o => o.choice === wanted);
	if (exact) return { opt: exact, fixed: false };
	// Closest legal option: same move (any target, then without Mega), else same switch, else the first move.
	const m = /^move (\d+)(?: (-?\d))?( mega)?/.exec(wanted);
	if (m) {
		const idx = Number(m[1]) - 1, t = m[2] == null ? null : Number(m[2]);
		const same = legal.filter(o => o.kind === 'move' && o.moveIndex === idx);
		const pick = same.find(o => o.target === t && !!o.mega === !!m[3]) ?? same.find(o => o.target === t) ?? same.find(o => (o.target ?? 1) > 0) ?? same[0];
		if (pick) return { opt: pick, fixed: true };
	}
	return { opt: legal.find(o => o.kind === 'move') ?? legal[0], fixed: true };
}

function actChoice(act, slot, request, battle) {
	if (!act) return null;
	const side = battle.sides[0];
	if (act.kind === 'switch') {
		const k = side.mons.indexOf(act.to);
		return k >= 0 ? `switch ${k + 1}` : null;
	}
	const moves = request.active?.[slot]?.moves ?? [];
	const i = moves.findIndex(mv => toID(mv.id ?? mv.move) === act.move || toID(mv.move) === act.move);
	if (i < 0) return null;
	let s = `move ${i + 1}`;
	const tt = moves[i].target;
	if (C.NEEDS_TARGET.has(tt)) {
		let t = act.target;
		if (!t) {
			// Our simulator leaves the target out where it does not matter to it (Helping Hand, Expanding
			// Force in Psychic Terrain); Showdown still needs one.
			const ally = side.active[1 - slot];
			const foes = battle.sides[1].active.filter(m => m && m.alive);
			if (tt === 'adjacentAlly' || (tt === 'adjacentAllyOrSelf' && ally?.alive)) t = { side: 0, slot: 1 - slot };
			else if (tt === 'adjacentAllyOrSelf') t = { side: 0, slot };
			else if (foes.length) { const f = foes.reduce((a, b) => (b.hp / b.maxhp < a.hp / a.maxhp ? b : a)); t = { side: 1, slot: f.slot }; }
		}
		if (t) s += ' ' + (t.side === 0 ? -(t.slot + 1) : t.slot + 1);
	}
	if (act.mega && request.active[slot].canMegaEvo) s += ' mega';
	return s;
}

/** The pilot's choice for a request. memo persists across one game's requests. */
export function choose(style, request, ctx, memo) {
	if (request.wait) return null;
	const make = PILOTS[style];
	if (!make) throw new Error(`unknown pilot style ${style}`);
	const ai = make({});
	const base = PILOTS.greedy({ epsilon: 0 });
	const lines = typeof ctx.log === 'function' ? ctx.log() : Array.isArray(ctx.battle) ? ctx.battle : String(ctx.battle ?? ctx.log ?? '').split('\n');
	const team = ctx.team ?? memo.team;
	if (!team) throw new Error('no team in ctx');

	if (request.teamPreview) {
		const S = parseLog(lines);
		const opp = request.side.id === 'p1' ? 'p2' : 'p1';
		const mine = ourSets(team);
		const used = new Set();
		const ordered = request.side.pokemon.map(p => {
			const s = matchSet(mine, parseIdent(p.ident)?.nick, speciesOf(p.details), used);
			if (s) used.add(s);
			return s ?? guessSet(speciesOf(p.details));
		});
		const theirs = S.preview[opp].map(sp => guessSet(sp));
		const battle = new Battle([ordered, theirs.length ? theirs : [guessSet('Incineroar')]], [ai, base], { seed: (Math.random() * 2 ** 31) >>> 0 });
		const pick = ai.preview(battle, 0);
		const size = request.maxChosenTeamSize || Math.min(4, ordered.length);
		const bring = [...new Set(pick.bring)].filter(i => i >= 0 && i < ordered.length).slice(0, size);
		for (let i = 0; bring.length < size && i < ordered.length; i++) if (!bring.includes(i)) bring.push(i);
		memo.plan = pick.plan ?? 'normal';
		memo.megaSpecies = pick.mega?.species ?? null;
		return 'team ' + bring.map(i => i + 1).join('');
	}

	const ais = [ai, base];
	const { battle, S, opp } = buildBattle(request, lines, team, memo, ais);
	const foeAlive = [0, 1].map(slot => { const n = S.active[opp][slot]; const L = n && S.mons[opp].get(n); return !!L && !L.fainted; });
	const opts = { foeAlive };

	if (request.forceSwitch) {
		const side = battle.sides[0];
		const picks = [], taken = new Set();
		const need = Math.min(C.benchIndices(request).length, request.forceSwitch.filter(Boolean).length);
		let done = 0;
		request.forceSwitch.forEach((forced, slot) => {
			if (!forced) { picks.push('pass'); return; }
			if (done >= need) { picks.push('pass'); return; }
			const cur = side.active[slot];
			const pivot = cur && cur.alive ? cur : null;
			if (cur && !cur.alive) { cur.isActive = false; side.active[slot] = null; }
			let pick = null;
			try { pick = ai.chooseReplacement(battle, 0, slot, pivot ? { pivot } : {}); } catch { pick = null; }
			let k = pick ? side.mons.indexOf(pick) : -1;
			const bench = C.benchIndices(request).filter(i => !taken.has(i));
			if (!bench.includes(k)) k = bench[0];
			if (k == null) { picks.push('pass'); return; }
			taken.add(k); done++;
			const m = side.mons[k];
			if (m) { m.isActive = true; m.slot = slot; side.active[slot] = m; }
			picks.push(`switch ${k + 1}`);
		});
		return picks.join(', ');
	}

	const acts = ai.chooseActions(battle, 0) ?? [null, null];
	const n = request.active.length;
	const slots = [];
	for (let slot = 0; slot < n; slot++) {
		const mon = battle.sides[0].active[slot];
		const act = acts.find(a => a && a.mon === mon) ?? null;
		const want = actChoice(act, slot, request, battle);
		const r = legalize(request, slot, want, opts);
		if (request.active[slot] && mon?.alive) { counters.slots++; if (!act) counters.noAction++; else if (r.fixed) counters.fixed++; }
		slots.push(r.opt);
	}
	if (slots.length === 2 && !C.jointOk(request, slots)) {
		// One Mega and distinct switch targets: change the second slot.
		const legal = C.slotOptions(request, 1, opts);
		slots[1] = legal.find(o => C.combinable(slots[0], o) && o.kind === slots[1].kind && o.moveIndex === slots[1].moveIndex && o.target === slots[1].target)
			?? legal.find(o => C.combinable(slots[0], o) && o.kind === 'move') ?? legal.find(o => C.combinable(slots[0], o)) ?? slots[1];
	}
	return slots.map(o => o.choice).join(', ');
}
