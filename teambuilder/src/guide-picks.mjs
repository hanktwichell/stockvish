// What to bring and lead against each opponent, from games that tried all 90 openings (results/leads/leadtest.rs).
// One opening meets one opponent only a few times, so its own record is mostly luck. This is a ridge regression on
// who comes, who leads, which pair leads and which four come, over all opponents and for each opponent, so that openings
// that share Pokemon inform each other.
const TAU = { all: [0.06, 0.06, 0.04, 0.04], one: [0.06, 0.06, 0.03, 0.03] }; // prior sd of the effects: come, lead, pair, four
const pairs = []; for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) pairs.push(`${i}${j}`);
export const parseGames = text => text.trim().split('\n').filter(Boolean).map(l => { const [round, opp, pick, won, ours, theirs] = l.split('\t'); return { round, opp, pick, won: +won, ours, theirs }; });
export const allPicks = () => { const out = []; for (const p of pairs) { const [a, b] = [...p].map(Number), rest = [0, 1, 2, 3, 4, 5].filter(x => x !== a && x !== b); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) out.push(`${a}-${b}-${rest[i]}-${rest[j]}`); } return out; };
export function canon(pick) { const p = pick.split('-').map(Number); return [...p.slice(0, 2).sort(), ...p.slice(2).sort()].join('-'); }
function features(pick) { // 42 of them: 6 come, 6 lead, 15 pairs, 15 fours (by the two that stay home)
	const p = pick.split('-').map(Number), home = [0, 1, 2, 3, 4, 5].filter(x => !p.includes(x)), [a, b] = p.slice(0, 2).sort();
	return [...p.map(i => [i, 0]), [6 + a, 1], [6 + b, 1], [12 + pairs.indexOf(`${a}${b}`), 2], [27 + pairs.indexOf(home.join('')), 3]];
}
export function fit(games) {
	const G = games.filter(g => /^\d/.test(g.pick)), opps = [...new Set(G.map(g => g.opp))].sort(), n = opps.length * 43 + 42;
	const A = Array.from({ length: n }, () => new Float64Array(n)), b = new Float64Array(n), idx = (pick, o) => {
		const f = features(pick);
		return [[42 + o * 43, 1], ...f.map(([i, k]) => [i, TAU.all[k]]), ...f.map(([i, k]) => [43 + o * 43 + i, TAU.one[k]])];
	};
	for (let i = 0; i < n; i++) A[i][i] = i >= 42 && (i - 42) % 43 === 0 ? 1e-6 : 0.25;
	for (const g of G) { const x = idx(g.pick, opps.indexOf(g.opp)); for (const [i, u] of x) { b[i] += u * g.won; for (const [j, v] of x) A[i][j] += u * v; } }
	for (let j = 0; j < n; j++) { // Cholesky, in place
		for (let k = 0; k < j; k++) { const c = A[j][k]; if (c) for (let i = j; i < n; i++) A[i][j] -= A[i][k] * c; }
		const d = Math.sqrt(A[j][j]); for (let i = j; i < n; i++) A[i][j] /= d;
	}
	const y = new Float64Array(n); for (let i = 0; i < n; i++) { let s = b[i]; for (let k = 0; k < i; k++) s -= A[i][k] * y[k]; y[i] = s / A[i][i]; }
	const w = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < n; k++) s -= A[k][i] * w[k]; w[i] = s / A[i][i]; }
	const rate = (pick, opp) => idx(pick, opps.indexOf(opp)).reduce((s, [i, u]) => s + u * w[i], 0);
	return { opps, rate, best: opp => allPicks().map(pick => ({ pick, est: rate(pick, opp) })).sort((a, z) => z.est - a.est) };
}

// From one line of `scripts/guide-picks.mjs --pack`: for each opponent the openings, best first, with an estimate that weighs the
// model of the first pass (its error is about 8 points) with the fresh games of the second.
export function openings(pack) {
	const G = Object.entries(pack.first).flatMap(([opp, P]) => Object.entries(P).flatMap(([pick, [w, n]]) => Array.from({ length: n }, (_, i) => ({ opp, pick, won: i < w ? 1 : 0 }))));
	const m = fit(G), PRIOR = 0.08 ** 2, out = {};
	for (const opp of m.opps) out[opp] = m.best(opp).map(({ pick, est }) => {
		const e = Math.min(0.95, Math.max(0.05, est)), [w, n] = pack.confirm[opp]?.[pick] ?? [0, 0], v = 1 / (1 / PRIOR + n / 0.25);
		return { pick, win: 100 * v * (e / PRIOR + w / 0.25), margin: 100 * Math.sqrt(v), fresh: [w, n] };
	}).sort((a, b) => b.win - a.win);
	return out;
}
// Openings confirmed on fresh games come first: the best of 90 untested estimates is mostly the luckiest one.
export const bestOpenings = (list, need = 1) => { const f = list.filter(x => x.fresh[1] >= need); return f.length ? f : list; };
