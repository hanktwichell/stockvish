// Spread tuner for sets that would otherwise get a template spread (2 / 32 / 32 or
// 32 / 32 / 2). Instead of maxing two stats, it:
//   1. keeps every Speed relation the set has with the meta (including speed ties),
//   2. keeps every OHKO and 2HKO the set's attacks get against the meta (a guaranteed OHKO
//      stays guaranteed),
//   3. moves points from offense into HP/Def/SpD only where they let it survive more
//      meta attacks (each meta set's strongest move against this set, single hit, no
//      field); among spreads that survive equally many, it keeps the most damage
//      output (average roll, capped at a KO, summed over the meta), then the most bulk.
// The nature is kept. `meta` is a list of parsed sets (the threat library + the gauntlet).
// opts.minSpe raises the Speed floor (e.g. Sand Rush targets); opts.benches are extra
// spread.mjs benchmarks every candidate must still meet; opts.prefer 'bulk' (support sets)
// ranks bulk above damage output once survivals are equal.
import { makePokemon, calcDamage, getSpeed } from './damage.mjs';
import { Dex } from './dex.mjs';
import { meets } from './spread.mjs';

const MAX = 32, TOTAL = 66;
const form = set => makePokemon({ ...set, mega: !!Dex.item(set.item)?.megaStone });
const twoHit = r => r.nHKO && (r.nHKO.n < 2 || (r.nHKO.n === 2 && r.nHKO.chance >= 0.5));

export function tuneSpread(set, meta, { minSpe = 0, benches = [], prefer = 'output' } = {}) {
	const seen = new Set();
	const foes = meta.filter(s => { const k = JSON.stringify([s.species, s.item, s.nature, s.sps, s.moves]); return !seen.has(k) && seen.add(k); }).map(form);
	// Fake Out is for its flinch, not its damage, so it never earns offensive points.
	const moves = set.moves.filter(m => { const mv = Dex.move(m); return mv && mv.category !== 'Status' && mv.basePower && mv.name !== 'Fake Out'; });
	const off = new Set(moves.map(m => Dex.move(m).category === 'Physical' ? 'atk' : 'spa'));
	const cur = form(set);

	// 1. Speed floor: stay ahead of the fastest meta set we outspeed, and keep ties.
	const v = getSpeed(cur), speeds = foes.map(getSpeed);
	const needSpe = Math.max(minSpe, speeds.includes(v) ? v : Math.max(0, ...speeds.filter(x => x < v)) + 1);
	// 2. KOs to keep.
	const keep = [];
	for (const d of foes) for (const m of moves) {
		const r = calcDamage(cur, d, m);
		if (r.koChance >= 1) keep.push({ d, m, kind: 'sure' });
		else if (r.koChance >= 0.5) keep.push({ d, m, kind: 'ko' });
		else if (twoHit(r)) keep.push({ d, m, kind: '2hko' });
	}
	// Guaranteed OHKOs stay guaranteed; likely ones (≥ 50%) stay likely; 2HKOs stay 2HKOs.
	const keepsKOs = mon => keep.every(({ d, m, kind }) => { const r = calcDamage(mon, d, m); return kind === 'sure' ? r.koChance >= 1 : kind === 'ko' ? r.koChance >= 0.5 : r.koChance >= 0.5 || twoHit(r); });
	// Each meta set's strongest move against the current set.
	const threats = foes.map(f => {
		let best = null, dmg = -1;
		for (const m of f.moves ?? []) { const r = calcDamage(f, cur, m); if (r.max > dmg) { dmg = r.max; best = m; } }
		return best && dmg > 0 ? { f, m: best } : null;
	}).filter(Boolean);
	const survived = mon => threats.reduce((n, { f, m }) => n + (calcDamage(f, mon, m).max < mon.stats.hp ? 1 : 0), 0);
	const mk = sps => form({ ...set, sps });
	const output = mon => { let t = 0; for (const d of foes) for (const m of moves) { const r = calcDamage(mon, d, m); t += Math.min(1, r.rolls.reduce((a, b) => a + b, 0) / r.rolls.length / d.stats.hp); } return t; };

	// Smallest Speed investment that meets the floor.
	let spe = 0;
	while (spe < MAX && getSpeed(mk({ spe })) < needSpe) spe++;
	// Smallest offense investment (in each offensive stat used) that keeps every KO.
	const offSP = {};
	for (const st of off) {
		let lo = 0;
		while (lo < MAX && !keepsKOs(mk({ spe, [st]: lo, ...Object.fromEntries([...off].filter(x => x !== st).map(x => [x, MAX])) }))) lo++;
		offSP[st] = lo;
	}
	const used = spe + Object.values(offSP).reduce((a, b) => a + b, 0);
	if (used > TOTAL) return null;
	let best = null;
	const R = TOTAL - used;
	const better = (a, b) => !b || a[0] > b[0] || (a[0] === b[0] && (a[1] > b[1] + 1e-9 || (Math.abs(a[1] - b[1]) <= 1e-9 && a[2] > b[2])));
	for (let hp = 0; hp <= Math.min(MAX, R); hp++) for (let def = 0; def <= Math.min(MAX, R - hp); def++)
	for (let spd = 0; spd <= Math.min(MAX, R - hp - def); spd++) {
		// Every point not in HP/Def/SpD goes into offense; skip spreads that would leave points unused.
		const sps = { hp, def, spd, spe, ...offSP };
		let left = R - hp - def - spd;
		for (const st of off) { const add = Math.min(left, MAX - sps[st]); sps[st] += add; left -= add; }
		if (left > 0) continue;
		const mon = mk(sps), surv = survived(mon);
		if (best && surv < best.score[0]) continue;
		if (!keepsKOs(mon) || (benches.length && !meets(set, sps, set.nature, benches))) continue;
		const st = mon.stats, bulk = st.hp * st.def * st.spd, score = prefer === 'bulk' ? [surv, bulk, output(mon)] : [surv, output(mon), bulk];
		if (better(score, best?.score)) best = { sps, score };
	}
	if (!best) return null;
	const clean = sps => Object.fromEntries(['hp', 'atk', 'def', 'spa', 'spd', 'spe'].filter(k => sps[k] > 0).map(k => [k, sps[k]]));
	return {
		sps: clean(best.sps),
		info: { foes: foes.length, needSpe, kos: keep.filter(k => k.kind !== '2hko').length, twohkos: keep.filter(k => k.kind === '2hko').length,
			survivedBefore: survived(cur), survivedAfter: survived(mk(best.sps)), threats: threats.length },
	};
}
