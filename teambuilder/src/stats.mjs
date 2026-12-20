// Pokémon Champions stat formula (level 50, IVs fixed at max):
//   HP    = base + SP + 75
//   other = floor((base + SP + 20) * nature)
// Stat Points (SP): at most 32 in one stat and 66 in total.
import { NATURES, toID } from './dex.mjs';

export const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const SP_MAX_STAT = 32;
export const SP_MAX_TOTAL = 66;

export function calcStat(base, sp, stat, nature) {
	if (stat === 'hp') return base + sp + 75;
	let v = base + sp + 20;
	const n = NATURES[toID(nature)] || {};
	if (n.plus === stat) v = Math.trunc(Math.trunc(v * 110) / 100);
	else if (n.minus === stat) v = Math.trunc(Math.trunc(v * 90) / 100);
	return v;
}

export function calcStats(species, sps = {}, nature = 'Hardy') {
	const out = {};
	for (const s of STATS) out[s] = calcStat(species.baseStats[s], sps[s] || 0, s, nature);
	return out;
}

// Stage multipliers for atk/def/spa/spd/spe.
export function applyBoost(stat, boost) {
	const b = Math.max(-6, Math.min(6, boost || 0));
	return b >= 0 ? Math.floor(stat * (2 + b) / 2) : Math.floor(stat * 2 / (2 - b));
}
