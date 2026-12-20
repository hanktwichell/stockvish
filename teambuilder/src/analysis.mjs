// Team-vs-meta matchup analysis built on the damage calculator.
import fs from 'node:fs';
import { Dex, toID } from './dex.mjs';
import { makePokemon, calcDamage, getSpeed } from './damage.mjs';
import { parseTeam } from './team.mjs';

export const loadSets = file => parseTeam(fs.readFileSync(file, 'utf8'));

// Battle form: Mega Stone holders are analyzed as their Mega.
export function battleForm(set) {
	const it = Dex.item(set.item);
	return makePokemon({ ...set, mega: !!it?.megaStone });
}

const WEATHER_ABILITIES = { drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'snow', megasol: null };
const TERRAIN_ABILITIES = { grassysurge: 'grassy', electricsurge: 'electric', psychicsurge: 'psychic', mistysurge: 'misty' };
// Moves we do not score as "attacks" in a static matchup (need setup/conditions).
const SKIP_MOVES = new Set(['fakeout', 'firstimpression', 'finalgambit', 'explosion', 'selfdestruct', 'mistyexplosion']);
const TWO_TURN = new Set(['solarbeam', 'solarblade', 'electroshot', 'meteorbeam', 'skyattack', 'skullbash']);

// Field an attacker naturally plays in: its own (or its base form's) weather/terrain.
export function naturalField(att, def) {
	const field = {};
	const w = WEATHER_ABILITIES[att.ability] ?? WEATHER_ABILITIES[def.ability];
	if (w) field.weather = w;
	const t = TERRAIN_ABILITIES[att.ability] ?? TERRAIN_ABILITIES[def.ability];
	if (t) field.terrain = t;
	return field;
}

/** Best damaging move of att vs def; returns calc result + expected % (accuracy-weighted). */
export function bestHit(att, def, fieldOverride) {
	let best = null;
	for (const m of att.moves) {
		const mv = Dex.move(m);
		if (!mv || mv.category === 'Status' || SKIP_MOVES.has(toID(m))) continue;
		const field = fieldOverride ?? naturalField(att, def);
		const id = toID(m);
		// Charge moves only count when they fire in one turn.
		if (TWO_TURN.has(id)) {
			const instant = (['solarbeam', 'solarblade'].includes(id) && (field.weather === 'sun' || att.ability === 'megasol')) ||
				(id === 'electroshot' && field.weather === 'rain');
			if (!instant) continue;
		}
		const r = calcDamage(att, def, m, field);
		const acc = (att.ability === 'noguard' || mv.accuracy === true) ? 1 :
			(id === 'blizzard' && field.weather === 'snow') ? 1 :
			(['hurricane', 'thunder'].includes(id) && field.weather === 'rain') ? 1 : mv.accuracy / 100;
		const avgPct = (r.minPct + r.maxPct) / 2;
		const score = Math.min(avgPct, 100) * acc + (r.koChance * 20 * acc);
		if (!best || score > best.score) best = { ...r, acc, avgPct, score };
	}
	return best;
}

/** Full matrix of team vs threats. */
export function analyzeTeam(team, threats) {
	const members = team.map(battleForm);
	const foes = threats.map(battleForm);
	const totalUsage = threats.reduce((a, t) => a + (t.usage || 1), 0);
	const rows = [];
	let score = 0;
	for (const [i, foe] of foes.entries()) {
		const w = (threats[i].usage || 1) / totalUsage;
		const offense = members.map(m => ({ m, hit: bestHit(m, foe) }));
		const defense = members.map(m => ({ m, hit: bestHit(foe, m) }));
		const foeSpe = getSpeed(foe);
		const faster = members.filter(m => getSpeed(m) > foeSpe).length;
		const bestO = offense.reduce((a, b) => (b.hit?.score ?? -1) > (a.hit?.score ?? -1) ? b : a);
		const worstD = defense.reduce((a, b) => (b.hit?.score ?? -1) > (a.hit?.score ?? -1) ? b : a);
		const foeSash = foe.item === 'focussash';
		const ohkoers = offense.filter(o => o.hit && o.hit.koChance >= 0.5 && o.hit.acc >= 0.85 && (!foeSash || o.hit.hits > 1)).length;
		const twoHKOers = offense.filter(o => o.hit && o.hit.nHKO?.n <= 2 && o.hit.nHKO.chance >= 0.5).length;
		// Focus Sash (at full HP) survives any single non-multi-hit OHKO.
		const sashed = d => d.m.item === 'focussash' && (d.hit.hits || 1) === 1;
		const ohkoedBy = defense.filter(d => d.hit && d.hit.koChance >= 0.5 && d.hit.acc >= 0.85 && !sashed(d)).length;
		const walls = defense.filter(d => !d.hit || d.hit.maxPct < 35).length;
		// Per-threat score in [0, 1]-ish: offensive pressure + defensive solidity + speed
		const s = 0.35 * Math.min(1, ohkoers / 2) + 0.2 * Math.min(1, twoHKOers / 4) +
			0.3 * (1 - ohkoedBy / members.length) + 0.1 * Math.min(1, walls / 2) + 0.05 * (faster / members.length);
		score += w * s;
		rows.push({ foe, usage: threats[i].usage, bestO, worstD, ohkoers, twoHKOers, ohkoedBy, walls, faster, s });
	}
	return { members, rows, score: +(100 * score).toFixed(1) };
}

const pct = h => h ? (h.effectiveness === 0 ? 'immune' : `${h.minPct}-${h.maxPct}%`) : '—';

export function formatReport(title, team, threats) {
	const { members, rows, score } = analyzeTeam(team, threats);
	const out = [];
	out.push(`## ${title}`, '');
	out.push(`Matchup score vs top-${threats.length} meta (usage-weighted, 0–100): **${score}**`, '');
	out.push('| Member | Types | HP/Atk/Def/SpA/SpD/Spe | Item | Ability |');
	out.push('|---|---|---|---|---|');
	for (const m of members) {
		const s = m.stats;
		out.push(`| ${m.species.name} | ${m.types.join('/')} | ${s.hp}/${s.atk}/${s.def}/${s.spa}/${s.spd}/${s.spe} | ${Dex.item(m.item)?.name || '—'} | ${Dex.ability(m.ability)?.name || m.ability} |`);
	}
	out.push('', '| Threat | Use% | Our best hit | OHKOs / 2HKOs | Their best hit on us | We get OHKO\'d | Faster |');
	out.push('|---|---|---|---|---|---|---|');
	for (const r of rows) {
		const o = r.bestO.hit, d = r.worstD.hit;
		out.push(`| ${r.foe.species.name} | ${r.usage ?? ''} | ${r.bestO.m.species.name} ${o?.move ?? ''} ${pct(o)} | ${r.ohkoers} / ${r.twoHKOers} | ${d?.move ?? ''} → ${r.worstD.m.species.name} ${pct(d)} | ${r.ohkoedBy} | ${r.faster}/${members.length} |`);
	}
	return { text: out.join('\n'), score };
}
