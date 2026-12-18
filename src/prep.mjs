// Matchup preparation for team preview (open team sheets).
//
// A single preview pick is predictable, so in a fixed pairing it is often met by the
// one opposing pick that beats it. This decides some matchups almost entirely:
// Floette vs Mega Heatran Trick Room was 7% with fixed picks and 58% with mixed ones.
// Real players see the opposing six and prepare for the matchup, and their choice of
// four and of leads is not predictable.
//
// prepareMatchup(a, b) does that preparation once per pairing:
//   1. Each side lists its plausible picks: the four Pokémon (with Mega and plan) its
//      own preview most often makes under extra noise, each with all six lead pairs.
//   2. Each pair of picks is played out with the fast greedy pilot.
//   3. The zero-sum game over those choices is solved. The result is a mixed strategy
//      for each side, which the battle AI samples from at team preview.
import { Battle, makeRng } from './battle.mjs';
import { HeuristicAI } from './ai.mjs';

// Plausible picks for team `sideIdx`: the `brings` most frequent choices of four (with
// Mega and plan) from the noisy preview, each with every possible pair of leads. Lead
// choice decides many matchups, and the preview's own lead choice barely varies.
function candidates(teams, sideIdx, { brings, samples, noise, seed }) {
	const ai = new HeuristicAI({ previewNoise: noise });
	const seen = new Map();
	for (let s = 0; s < samples; s++) {
		const p = ai.preview({ teams, rng: makeRng(seed + s * 101) }, sideIdx);
		const c = { four: [...p.bring].sort((x, y) => x - y), mega: p.mega ? teams[sideIdx].indexOf(p.mega) : null, plan: p.plan };
		const k = `${c.four.join(',')}|${c.mega ?? '-'}|${c.plan}`;
		const e = seen.get(k);
		if (e) e.n++;
		else seen.set(k, { ...c, n: 1 });
	}
	const out = [];
	for (const c of [...seen.values()].sort((x, y) => y.n - x.n).slice(0, brings)) {
		const f = c.four;
		for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++)
			out.push({ bring: [f[i], f[j], ...f.filter((_, x) => x !== i && x !== j)], mega: c.mega, plan: c.plan });
	}
	return out;
}

// An AI whose team preview returns a fixed choice. `prepared` may also be a mixed
// strategy ([{ bring, mega, plan, w }]), sampled with the battle's RNG.
export function withPick(ai, prepared) {
	ai.prepared = prepared;
	return ai;
}

// Solve a zero-sum matrix game (row player maximises) by multiplicative weights.
export function solveGame(M, iters = 4000) {
	const n = M.length, m = M[0].length;
	let p = Array(n).fill(1), q = Array(m).fill(1);
	const P = Array(n).fill(0), Q = Array(m).fill(0);
	const eta = Math.sqrt(8 * Math.log(Math.max(n, m, 2)) / iters);
	for (let t = 0; t < iters; t++) {
		const sp = p.reduce((a, b) => a + b), sq = q.reduce((a, b) => a + b);
		const pn = p.map(x => x / sp), qn = q.map(x => x / sq);
		for (let i = 0; i < n; i++) P[i] += pn[i];
		for (let j = 0; j < m; j++) Q[j] += qn[j];
		const ra = M.map(row => row.reduce((s, v, j) => s + v * qn[j], 0));
		const rb = qn.map((_, j) => M.reduce((s, row, i) => s + row[j] * pn[i], 0));
		p = p.map((x, i) => x * Math.exp(eta * ra[i]));
		q = q.map((x, j) => x * Math.exp(-eta * rb[j]));
		const mp = Math.max(...p), mq = Math.max(...q);
		p = p.map(x => x / mp); q = q.map(x => x / mq);
	}
	const norm = v => { const s = v.reduce((a, b) => a + b); return v.map(x => x / s); };
	const Pn = norm(P), Qn = norm(Q);
	const value = M.reduce((s, row, i) => s + row.reduce((t, v, j) => t + v * Pn[i] * Qn[j], 0), 0);
	return { p: Pn, q: Qn, value };
}

// Returns { mixes: [mixA, mixB], value } where value is team a's expected win rate.
export function prepareMatchup(a, b, { brings = 4, samples = 60, noise = 18, games = 2, seed = 1 } = {}) {
	const teams = [a, b];
	const C = [0, 1].map(s => candidates(teams, s, { brings, samples, noise, seed: seed + 17 * s }));
	const M = C[0].map(() => C[1].map(() => 0));
	for (let i = 0; i < C[0].length; i++) for (let j = 0; j < C[1].length; j++) {
		let w = 0;
		for (let g = 0; g < games; g++) {
			const swap = g % 2 === 1;
			const ais = [withPick(new HeuristicAI(), C[0][i]), withPick(new HeuristicAI(), C[1][j])];
			const r = new Battle(swap ? [b, a] : [a, b], swap ? [ais[1], ais[0]] : ais, { seed: seed * 7 + g * 131 + 1 }).run();
			const aSide = swap ? 1 : 0;
			w += r.winner === aSide ? 1 : r.winner == null ? 0.5 : 0;
		}
		M[i][j] = w / games;
	}
	const { p, q, value } = solveGame(M);
	const mix = (cs, ws) => cs.map((c, i) => ({ bring: c.bring, mega: c.mega, plan: c.plan, w: ws[i] })).filter(c => c.w > 0.01);
	return { mixes: [mix(C[0], p), mix(C[1], q)], value, candidates: C, matrix: M };
}
