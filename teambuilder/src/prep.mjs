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
import { Dex } from './dex.mjs';

// Plausible picks for team `sideIdx`. The noisy preview is sampled once per possible Mega
// (noise varies the four Pokémon but never the Mega choice), and the most frequent
// choices of four are kept, `brings` in all, split across the Megas. Each is then
// paired with every possible pair of leads: lead choice decides many matchups, and the
// preview's own lead choice barely varies.
function candidates(teams, sideIdx, { brings, samples, noise, seed }) {
	const team = teams[sideIdx];
	const megas = team.map((s, i) => i).filter(i => Dex.item(team[i].item)?.megaStone);
	const pools = megas.length ? megas : [null];
	const per = Math.max(1, Math.round(brings / pools.length));
	const fours = [];
	pools.forEach((m, k) => {
		const ai = new HeuristicAI({ previewNoise: noise });
		ai.forceMega = m;
		const seen = new Map();
		for (let s = 0; s < Math.ceil(samples / pools.length); s++) {
			const p = ai.preview({ teams, rng: makeRng(seed + k * 7907 + s * 101) }, sideIdx);
			const c = { four: [...p.bring].sort((x, y) => x - y), mega: p.mega ? team.indexOf(p.mega) : null, plan: p.plan };
			const key = `${c.four.join(',')}|${c.mega ?? '-'}|${c.plan}`;
			const e = seen.get(key);
			if (e) e.n++;
			else seen.set(key, { ...c, n: 1 });
		}
		fours.push(...[...seen.values()].sort((x, y) => y.n - x.n).slice(0, per));
	});
	const out = [];
	for (const c of fours) {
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

// Every legal pick for a team: each choice of four, each pair of leads, each Mega in the
// four. A four with a Trick Room setter in the lead plays the Trick Room plan.
function allPicks(team) {
	const n = team.length, out = [];
	const isMega = i => !!Dex.item(team[i].item)?.megaStone;
	const setter = i => team[i].moves.some(m => m.toLowerCase().replace(/[^a-z]/g, '') === 'trickroom');
	for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = 0; c < n; c++) for (let d = c + 1; d < n; d++) {
		if (c === a || c === b || d === a || d === b) continue;
		const bring = [a, b, c, d], megas = bring.filter(isMega);
		const plan = setter(a) || setter(b) ? 'tr' : 'normal';
		for (const mega of megas.length ? megas : [null]) out.push({ bring, mega, plan });
	}
	return out;
}
const same = (x, y) => x.bring.join() === y.bring.join() && x.mega === y.mega && x.plan === y.plan;

// Returns { mixes: [mixA, mixB], value } where value is team a's expected win rate.
//   1. Candidates from each side's own (noisy) preview, every lead pair (see candidates).
//   2. Matrix of greedy-pilot games between candidates; solve the zero-sum game.
//   3. Best response: each side tries every legal pick against the other side's mix and
//      adds its `add` best to the candidates (picks its own preview would never make,
//      such as a different Mega). Fill in the new matrix entries and solve again.
export function prepareMatchup(a, b, { brings = 4, samples = 60, noise = 18, games = 2, brGames = 2, add = 4, seed = 1 } = {}) {
	const teams = [a, b];
	const rng = makeRng(seed * 13 + 5);
	// Team a's score in `n` games of pick x (team a) against pick y (team b), sides alternating.
	const play = (x, y, n, s0) => {
		let w = 0;
		for (let g = 0; g < n; g++) {
			const swap = g % 2 === 1;
			const ais = [withPick(new HeuristicAI(), x), withPick(new HeuristicAI(), y)];
			const r = new Battle(swap ? [b, a] : [a, b], swap ? [ais[1], ais[0]] : ais, { seed: s0 + g * 131 + 1 }).run();
			const aSide = swap ? 1 : 0;
			w += r.winner === aSide ? 1 : r.winner == null ? 0.5 : 0;
		}
		return w / n;
	};
	const C = [0, 1].map(s => candidates(teams, s, { brings, samples, noise, seed: seed + 17 * s }));
	const M = C[0].map(x => C[1].map(y => play(x, y, games, seed * 7)));
	let sol = solveGame(M);

	if (add > 0) {
		const sample = (cs, ws) => { let r = rng.next(); for (let i = 0; i < cs.length; i++) if ((r -= ws[i]) <= 0) return cs[i]; return cs[cs.length - 1]; };
		const best = (side) => {
			const mine = C[side], theirs = C[1 - side], w = side === 0 ? sol.q : sol.p;
			return allPicks(teams[side]).filter(x => !mine.some(y => same(x, y))).map(x => {
				let v = 0;
				for (let g = 0; g < brGames; g++) {
					const y = sample(theirs, w);
					v += side === 0 ? play(x, y, 2, seed * 11 + g) : 1 - play(y, x, 2, seed * 11 + g);
				}
				return { x, v: v / brGames };
			}).sort((u, v) => v.v - u.v).slice(0, add).map(e => e.x);
		};
		const addA = best(0), addB = best(1);
		for (const y of addB) { C[1].push(y); M.forEach((row, i) => row.push(play(C[0][i], y, games, seed * 7))); }
		for (const x of addA) { C[0].push(x); M.push(C[1].map(y => play(x, y, games, seed * 7))); }
		sol = solveGame(M);
	}
	const { p, q, value } = sol;
	const mix = (cs, ws) => cs.map((c, i) => ({ bring: c.bring, mega: c.mega, plan: c.plan, w: ws[i] })).filter(c => c.w > 0.01);
	return { mixes: [mix(C[0], p), mix(C[1], q)], value, candidates: C, matrix: M };
}
