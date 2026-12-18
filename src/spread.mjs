// Stat Point spread optimizer.
//
// Exhaustively searches SP allocations (0–32 per stat, ≤66 total) and natures
// for a set so that it meets every benchmark, then maximises an objective.
//
// Benchmarks:
//   { survive: { attacker, move, field?, opts?, hits?: 1|2, maxRoll?: true } }  – take the hit(s) and live
//   { ko: { defender, move, field?, opts?, minChance?: 0.5 } }                     – OHKO with ≥ chance
//   { outspeed: 123 }  /  { underspeed: 80 }                                       – Speed vs a raw number
import { makePokemon, calcDamage, getSpeed } from './damage.mjs';
import { calcStats, SP_MAX_STAT, SP_MAX_TOTAL } from './stats.mjs';
import { Dex } from './dex.mjs';

const STEP = 1;

export function meets(set, sps, nature, benches) {
	const mon = makePokemon({ ...set, sps, nature, mega: set.mega ?? !!Dex.item(set.item)?.megaStone });
	for (const b of benches) {
		if (b.survive) {
			const { attacker, move, field = {}, opts = {}, hits = 1 } = b.survive;
			const r = calcDamage(attacker, mon, move, field, opts);
			const worst = r.max * hits;
			if (worst >= mon.stats.hp) return false;
		} else if (b.ko) {
			const { defender, move, field = {}, opts = {}, minChance = 0.5 } = b.ko;
			const r = calcDamage(mon, defender, move, field, opts);
			if (r.koChance < minChance) return false;
		} else if (b.twohko) {
			const { defender, move, field = {}, opts = {}, minChance = 0.5 } = b.twohko;
			const r = calcDamage(mon, defender, move, field, opts);
			if (!(r.nHKO.n < 2 || (r.nHKO.n === 2 && r.nHKO.chance >= minChance))) return false;
		} else if (b.outspeed !== undefined) {
			if (getSpeed(mon) <= b.outspeed) return false;
		} else if (b.underspeed !== undefined) {
			if (getSpeed(mon) >= b.underspeed) return false;
		}
	}
	return true;
}

/**
 * @param set       base set (species, item, ability, moves)
 * @param natures   candidate natures
 * @param vary      stats to allocate, e.g. ['hp','def','spa','spe']
 * @param benches   benchmarks (see above)
 * @param objective stat to maximise with leftover points (or function(stats, sps) -> number)
 */
export function optimizeSpread({ set, natures, vary, benches, objective }) {
	const species = Dex.species(set.species);
	const megaSp = (set.mega ?? true) && Dex.megaFor(species.name, set.item);
	const statSpecies = megaSp || species;
	let best = null;
	const rec = (i, left, sps) => {
		if (i === vary.length) {
			for (const nature of natures) {
				const stats = calcStats(statSpecies, sps, nature);
				const score = typeof objective === 'function' ? objective(stats, sps) : stats[objective];
				// tie-break: fewer wasted points, then higher total bulk
				const bulk = stats.hp * (stats.def + stats.spd);
				if (best && (score < best.score || (score === best.score && bulk <= best.bulk))) continue;
				if (!meets(set, { ...sps }, nature, benches)) continue;
				best = { sps: { ...sps }, nature, stats, score, bulk };
			}
			return;
		}
		const stat = vary[i];
		const max = Math.min(SP_MAX_STAT, left);
		for (let v = 0; v <= max; v += STEP) {
			sps[stat] = v;
			rec(i + 1, left - v, sps);
		}
		delete sps[stat];
	};
	rec(0, SP_MAX_TOTAL, {});
	return best;
}
