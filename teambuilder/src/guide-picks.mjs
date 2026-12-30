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
// model of the first pass with the fresh games of the second. Measured on 304 confirmed openings of four teams, the model misses by
// 16 points beyond luck and is 3 too high for the openings it picks.
export function openings(pack) {
	const G = Object.entries(pack.first).flatMap(([opp, P]) => Object.entries(P).flatMap(([pick, [w, n]]) => Array.from({ length: n }, (_, i) => ({ opp, pick, won: i < w ? 1 : 0 }))));
	const m = fit(G), PRIOR = 0.16 ** 2, HIGH = 0.03, LUCK = 0.2, out = {};
	for (const opp of m.opps) out[opp] = m.best(opp).map(({ pick, est }) => {
		const e = Math.min(0.95, Math.max(0.05, est - HIGH)), [w, n] = pack.confirm[opp]?.[pick] ?? [0, 0], v = 1 / (1 / PRIOR + n / LUCK);
		return { pick, win: 100 * v * (e / PRIOR + w / LUCK), margin: 100 * Math.sqrt(v), fresh: [w, n] };
	}).sort((a, b) => b.win - a.win);
	return out;
}
// Openings confirmed on fresh games come first: the best of 90 untested estimates is mostly the luckiest one.
export const bestOpenings = (list, need = 1) => { const f = list.filter(x => x.fresh[1] >= need); return f.length ? f : list; };

// A pack short enough to send in a message, and back (scripts/guide-picks.mjs --compact, scripts/guide-unpack.mjs). The first pass is
// one hexadecimal number per opponent: the wins of the 90 openings in sorted order, as digits in base n + 1 (n games each). The hash,
// made by the caller from canonical(), finds typing mistakes.
const KEYS = [];
for (let a = 0; a < 6; a++) for (let b = a + 1; b < 6; b++) for (let c = 0; c < 6; c++) for (let d = c + 1; d < 6; d++) if (new Set([a, b, c, d]).size === 4) KEYS.push(`${a}-${b}-${c}-${d}`);
const map = (o, f) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, f(v)]));
export const canonical = o => Array.isArray(o) ? JSON.stringify(o) : o && typeof o === 'object' ? '{' + Object.keys(o).sort().map(k => JSON.stringify(k) + ':' + canonical(o[k])).join() + '}' : JSON.stringify(o);
export function compact(pack) {
	const n = Object.values(Object.values(pack.first)[0])[0][1];
	const first = map(pack.first, P => '0x' + KEYS.reduce((a, k) => { if (P[k]?.[1] !== n) throw Error(`${pack.team}: opening ${k} doesn't have ${n} games`); return a * BigInt(n + 1) + BigInt(P[k][0]); }, 0n).toString(16));
	return { team: pack.team, n, first, confirm: map(pack.confirm, P => Object.entries(P).map(([k, [w, g]]) => `${k.replace(/-/g, '')}:${w}/${g}`).join(' ')) };
}
export function expand(c) {
	const pairs = (s, f) => Object.fromEntries(s.split(' ').map(e => { const [k, v] = e.split(':'); return [f(k), v.split('/').map(Number)]; })), n = c.n ?? 1, B = BigInt(n + 1);
	const d = { team: c.team, first: map(c.first, h => { let x = BigInt(h.startsWith('0x') ? h : '0x' + h); const w = []; for (const _ of KEYS) { w.push(Number(x % B)); x /= B; } w.reverse(); return Object.fromEntries(KEYS.map((k, i) => [k, [w[i], n]])); }),
		confirm: map(c.confirm, s => pairs(s, k => k === 'auto' ? k : k.split('').join('-'))) };
	if (c.own) d.own = map(c.own, s => pairs(s, k => k.split('').map(i => c.mons[i]).join('/')));
	return d;
}
