// Showdown paste-format import/export plus Reg M-D legality checks.
// In Champions, Showdown stores Stat Points on the `EVs:` line, so we read and
// write SP there (and also accept `SPs:`).
import { Dex, toID } from './dex.mjs';
import { STATS, SP_MAX_STAT, SP_MAX_TOTAL } from './stats.mjs';

const STAT_NAMES = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };
const STAT_LOOKUP = Object.fromEntries(Object.entries(STAT_NAMES).map(([k, v]) => [v.toLowerCase(), k]));

export function parseTeam(text) {
	const sets = [];
	for (const block of text.split(/\n\s*\n/)) {
		const raw = block.split('\n').map(l => l.trim());
		const lines = raw.filter(l => l && !l.startsWith('#') && !l.startsWith('==='));
		if (!lines.length) continue;
		const set = { moves: [], sps: {}, nature: 'Hardy' };
		const usage = raw.find(l => /^#\s*usage:/i.test(l));
		if (usage) set.usage = Number(usage.split(':')[1]);
		const role = raw.find(l => /^#\s*role:/i.test(l));
		if (role) set.role = role.split(':').slice(1).join(':').trim();
		let [head, item] = lines[0].split(' @ ');
		head = head.replace(/\s*\((M|F)\)\s*$/, '');
		const nick = /^(.*?)\s*\(([^)]+)\)$/.exec(head);
		set.species = nick ? nick[2] : head.trim();
		if (nick) set.name = nick[1];
		set.item = item?.trim() || '';
		for (const line of lines.slice(1)) {
			if (line.startsWith('Ability:')) set.ability = line.slice(8).trim();
			else if (/^(EVs|SPs):/.test(line)) {
				for (const part of line.split(':')[1].split('/')) {
					const [n, stat] = part.trim().split(/\s+/);
					set.sps[STAT_LOOKUP[stat.toLowerCase()]] = Number(n);
				}
			} else if (/ Nature$/.test(line)) set.nature = line.replace(/ Nature$/, '').trim();
			else if (line.startsWith('- ')) set.moves.push(line.slice(2).trim());
			else if (line.startsWith('Level:')) set.level = Number(line.slice(6));
		}
		sets.push(set);
	}
	return sets;
}

export function exportSet(set) {
	const lines = [`${set.name ? `${set.name} (${set.species})` : set.species}${set.item ? ` @ ${set.item}` : ''}`];
	lines.push(`Ability: ${set.ability}`);
	lines.push('Level: 50');
	const sp = STATS.filter(s => set.sps[s]).map(s => `${set.sps[s]} ${STAT_NAMES[s]}`);
	if (sp.length) lines.push(`EVs: ${sp.join(' / ')}`);
	lines.push(`${set.nature} Nature`);
	for (const m of set.moves) lines.push(`- ${m}`);
	return lines.join('\n');
}

export const exportTeam = sets => sets.map(exportSet).join('\n\n') + '\n';

export function validateTeam(sets) {
	const problems = [];
	if (sets.length !== 6) problems.push(`Team has ${sets.length} Pokémon (need 6).`);
	const nums = new Map(), items = new Map();
	let megas = 0;
	for (const set of sets) {
		const sp = Dex.species(set.species);
		const label = set.name || set.species;
		if (!sp) { problems.push(`${label}: species not legal in Reg M-D.`); continue; }
		if (sp.isMega || sp.battleOnly) problems.push(`${label}: list the base form, not ${sp.name}.`);
		if (nums.has(sp.num)) problems.push(`${label}: Species Clause (duplicate of ${nums.get(sp.num)}).`);
		nums.set(sp.num, label);
		if (set.item) {
			const it = Dex.item(set.item);
			if (!it) problems.push(`${label}: item ${set.item} not legal.`);
			else {
				if (items.has(it.name)) problems.push(`${label}: Item Clause (${it.name} also on ${items.get(it.name)}).`);
				items.set(it.name, label);
				if (it.megaStone) {
					if (!it.megaStone[sp.name]) problems.push(`${label}: ${it.name} is not its Mega Stone.`);
					megas++;
				}
			}
		}
		const abilities = Object.values(sp.abilities).map(toID);
		if (!abilities.includes(toID(set.ability))) problems.push(`${label}: ability ${set.ability} not available (${Object.values(sp.abilities).join(', ')}).`);
		if (set.moves.length < 1 || set.moves.length > 4) problems.push(`${label}: ${set.moves.length} moves.`);
		const seen = new Set();
		for (const m of set.moves) {
			const mv = Dex.move(m);
			if (!mv) problems.push(`${label}: move ${m} not legal in Champions.`);
			else if (!Dex.canLearn(sp, m)) problems.push(`${label}: can't learn ${mv.name}.`);
			if (seen.has(toID(m))) problems.push(`${label}: duplicate move ${m}.`);
			seen.add(toID(m));
		}
		let total = 0;
		for (const s of STATS) {
			const v = set.sps[s] || 0;
			if (v < 0 || v > SP_MAX_STAT) problems.push(`${label}: ${v} SP in ${s} (max ${SP_MAX_STAT}).`);
			total += v;
		}
		if (total > SP_MAX_TOTAL) problems.push(`${label}: ${total} total SP (max ${SP_MAX_TOTAL}).`);
	}
	return problems;
}
