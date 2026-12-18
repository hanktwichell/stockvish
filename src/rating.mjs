// Strength-of-schedule tools for tournament results.
//
// - bradleyTerry: fits a rating to every team from all pairwise results, so beating a
//   strong team counts for more than beating a weak one.
// - performanceRating: the rating that explains one team's results against opponents
//   whose ratings are fixed (used per pilot style).
// - metaWeights: how typical each list is of the current meta (mean tournament usage of
//   its six Pokémon, from meta/threats.txt).
import fs from 'node:fs';
import { toID } from './dex.mjs';

const sigma = x => 1 / (1 + Math.exp(-x));

/**
 * @param n      number of teams
 * @param games  [{ i, j, w, n }]: team i scored w (ties count half) in n games against j
 * @returns      log-strength ratings (natural log odds scale), mean 0 over `center` (default all)
 */
export function bradleyTerry(n, games, { iters = 2000, center } = {}) {
	// One virtual draw against a rating-0 opponent keeps ratings finite for lopsided records.
	const W = new Array(n).fill(0.5);
	for (const g of games) { W[g.i] += g.w; W[g.j] += g.n - g.w; }
	let p = new Array(n).fill(1);
	for (let it = 0; it < iters; it++) {
		const next = p.map((pi, i) => {
			let den = 1 / (pi + 1); // the virtual opponent
			for (const g of games) {
				if (g.i === i) den += g.n / (pi + p[g.j]);
				else if (g.j === i) den += g.n / (pi + p[g.i]);
			}
			return W[i] / den;
		});
		const gm = Math.exp(next.reduce((a, x) => a + Math.log(x), 0) / n);
		p = next.map(x => x / gm);
	}
	const r = p.map(Math.log);
	const c = center ?? r.map((_, i) => i);
	const mean = c.reduce((a, i) => a + r[i], 0) / c.length;
	return r.map(x => x - mean);
}

/** Rating r with Σ n·σ(r − r_opp) = Σ w over the given results [{ opp, w, n }]. */
export function performanceRating(results) {
	const W = results.reduce((a, x) => a + x.w, 0) + 0.5, N = results.reduce((a, x) => a + x.n, 0) + 1;
	let lo = -10, hi = 10;
	for (let k = 0; k < 60; k++) {
		const mid = (lo + hi) / 2;
		const e = results.reduce((a, x) => a + x.n * sigma(mid - x.opp), 0) + sigma(mid);
		if (e < W) lo = mid; else hi = mid;
	}
	return (lo + hi) / 2;
}

/** Expected win rate (%) of rating r against an opponent of rating 0 (the average list). */
export const vsAverage = r => 100 * sigma(r);

/** Mean usage share (%) of each team's six Pokémon in tournament teams (meta/threats.txt). */
export function metaWeights(threatsFile, teams) {
	const usage = {};
	for (const block of fs.readFileSync(threatsFile, 'utf8').split(/\n\s*\n/)) {
		const u = block.match(/# usage: ([\d.]+)/), first = block.split('\n').find(l => l && !l.startsWith('#'));
		if (u && first) usage[toID(first.split('@')[0].replace(/\(.*\)/, ''))] = +u[1];
	}
	// Pokémon outside the top 25 are on at most ~5% of teams.
	const FLOOR = 3;
	return teams.map(sets => sets.reduce((a, s) => a + (usage[toID(s.species)] ?? FLOOR), 0) / sets.length);
}

/**
 * Everything the report and the web page show about opponent strength, from a pool
 * tournament (results/tournament-pool.json, which must include pilotMatrix). Ablation
 * copies are left out. Returns per team:
 *   bt          strength-adjusted rating as a win rate vs the average gauntlet list (all games
 *               between real teams, Bradley-Terry);
 *   vsTop, vsBottom  win rate vs the strongest / weakest half of the gauntlet (by rating, self excluded);
 *   weighted    win rate vs the gauntlet weighted by how common each list's Pokémon are;
 *   pilots[p]   { all, top, rank, perf }: win rate vs the gauntlet and vs its strongest half when
 *               style p pilots the team, its rank among all teams on the top-half number, and its
 *               performance rating (vs average list, strength-adjusted, opponents' pilots pooled);
 *   opps        per gauntlet opponent: { id, strength, wr, pilots: [wr per style] }.
 */
export function analyze(R, { threatsFile, loadSets }) {
	const keep = R.teams.map((_, i) => i).filter(i => !R.teams[i].id.endsWith('-naive'));
	const k = new Map(keep.map((i, x) => [i, x]));
	const games = [];
	for (const i of keep) for (const j of keep) if (i < j && R.matrix[i][j]) {
		const [w, l, t] = R.matrix[i][j];
		games.push({ i: k.get(i), j: k.get(j), w: w + t / 2, n: w + l + t });
	}
	const G = keep.filter(i => R.teams[i].group === 'gauntlet');
	const r = bradleyTerry(keep.length, games, { center: G.map(i => k.get(i)) });
	const rating = i => r[k.get(i)];
	const weight = Object.fromEntries(metaWeights(threatsFile, G.map(i => loadSets(R.teams[i].file))).map((w, x) => [G[x], w]));
	const byStrength = [...G].sort((a, b) => rating(b) - rating(a));
	const P = R.pilotNames;
	const rec = c => c ? { w: c[0] + c[2] / 2, n: c[0] + c[1] + c[2] } : { w: 0, n: 0 };
	const rate = (cells) => { const s = cells.reduce((a, c) => ({ w: a.w + c.w, n: a.n + c.n }), { w: 0, n: 0 }); return s.n ? 100 * s.w / s.n : null; };
	const out = keep.map(i => {
		const opps = byStrength.filter(j => j !== i);
		const half = Math.ceil(opps.length / 2), top = opps.slice(0, half), bottom = opps.slice(half);
		const pooled = j => rec(R.matrix[i][j]);
		const piloted = (j, p) => rec(R.pilotMatrix[i][j]?.[p]);
		let ww = 0, wn = 0;
		for (const j of opps) { const c = pooled(j); if (c.n) { ww += weight[j] * c.w / c.n; wn += weight[j]; } }
		return {
			id: R.teams[i].id, group: R.teams[i].group,
			bt: vsAverage(rating(i)),
			all: rate(opps.map(pooled)), vsTop: rate(top.map(pooled)), vsBottom: rate(bottom.map(pooled)),
			weighted: 100 * ww / wn,
			top: top.map(j => R.teams[j].id),
			pilots: Object.fromEntries(P.map((p, x) => [p, {
				all: rate(opps.map(j => piloted(j, x))), top: rate(top.map(j => piloted(j, x))),
				perf: vsAverage(performanceRating(opps.map(j => ({ opp: rating(j), ...piloted(j, x) })).filter(c => c.n))),
			}])),
			opps: opps.map(j => ({ id: R.teams[j].id, strength: vsAverage(rating(j)), weight: weight[j], wr: rate([pooled(j)]), pilots: P.map((_, x) => rate([piloted(j, x)])) })),
		};
	});
	for (const p of P) [...out].sort((a, b) => b.pilots[p].top - a.pilots[p].top).forEach((t, x) => t.pilots[p].rank = x + 1);
	[...out].sort((a, b) => b.bt - a.bt).forEach((t, x) => t.btRank = x + 1);
	return { teams: out, gauntletByStrength: byStrength.map(j => ({ id: R.teams[j].id, strength: vsAverage(rating(j)), weight: weight[j] })), pilots: P };
}
