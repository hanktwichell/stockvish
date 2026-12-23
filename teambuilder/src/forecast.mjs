// Meta forecasting: predict the archetype mix at the next tournament from recent ones.
//
// Events are JSON files (meta/events/<date>-<slug>.json): { name, date, regulation, kind,
// players, teams: [{ place, record, pokemon: [6 species], megas?: [species] }] }.
//
// 1. Archetypes. Teams are grouped in date order: a team joins the first archetype whose
//    representative shares at least `minShared` of its six Pokémon (and, when both sides list
//    Megas, at least one Mega); otherwise it founds a new archetype. The representative is the
//    archetype's most common exact six.
// 2. Shares and results. For each event: each archetype's share of the teams, and its players'
//    mean game win rate (from "W-L" records; from placement when there is no record).
// 3. Forecast (replicator dynamics). The meta is cyclical: what beats the current field grows.
//      base(a)  = decayed average of past shares (half-life `halfLife` events)
//      fit(a)   = decayed mean win rate of a's players, shrunk toward 50% by `shrink` pseudo-teams
//      trend(a) = share at the last event minus base(a)
//      (alpha is fitted too: added per archetype, a fixed one swallows the forecast as archetypes pile up)
//      pred(a) ∝ (base(a) + alpha) · exp(eta · (fit(a) − mean fit) + mu · trend(a) / (base(a) + alpha))
//    plus a bucket for archetypes not seen yet, of size `newMass`.
//    Optional: `sim` adds the simulated win rate of each archetype against the predicted field
//    (one extra replicator step with the engine's matchup matrix) with weight `simWeight`.
// 4. Backtest. Every event after the first `warmup` is predicted from the ones before it; the
//    score is the mean log-likelihood per team of what actually showed up. Hyperparameters are
//    chosen by grid search on that score and compared with two baselines: "same as last event"
//    and "uniform over seen archetypes".
import fs from 'node:fs';
import path from 'node:path';
import { Dex, toID } from './dex.mjs';

const canon = s => Dex.species(s)?.name ?? s;

export function loadEvents(dir) {
	return fs.readdirSync(dir).filter(f => f.endsWith('.json')).map(f => {
		const e = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
		return { ...e, file: f, teams: (e.teams || []).filter(t => t.pokemon?.length >= 4).map(t => ({ ...t, pokemon: t.pokemon.map(canon), megas: (t.megaForms ?? t.megas)?.map(canon) })) };
	}).sort((a, b) => a.date.localeCompare(b.date) || a.file.localeCompare(b.file));
}

// Game win rate for a team: from its record, else from its placement.
export function teamScore(t, players) {
	const m = /^(\d+)\s*-\s*(\d+)(?:\s*-\s*(\d+))?/.exec(t.record || '');
	if (m) { const w = +m[1], l = +m[2], d = +(m[3] || 0); if (w + l + d) return (w + d / 2) / (w + l + d); }
	if (t.place && players) return 1 - (t.place - 1) / Math.max(1, players - 1);
	return null;
}

const key6 = t => [...t.pokemon].sort().join('/');
const shared = (a, b) => a.filter(x => b.includes(x)).length;

// Group every team of every event into archetypes (stable ids, in date order).
export function assignArchetypes(events, { minShared = 4 } = {}) {
	const arch = [];
	for (const e of events) for (const t of e.teams) {
		let best = null, bestN = -1;
		for (const a of arch) {
			const n = shared(t.pokemon, a.rep);
			const megaOk = !t.megas?.length || !a.megas?.length || t.megas.some(x => a.megas.includes(x));
			if (n >= minShared && megaOk && n > bestN) { best = a; bestN = n; }
		}
		if (!best) {
			best = { id: arch.length, rep: [...t.pokemon], megas: t.megas?.length ? [...t.megas] : null, counts: new Map(), first: e.date };
			arch.push(best);
		}
		const k = key6(t);
		best.counts.set(k, (best.counts.get(k) || 0) + 1);
		// the representative follows the most common exact six
		const [topK] = [...best.counts.entries()].sort((x, y) => y[1] - x[1])[0];
		if (topK !== key6({ pokemon: best.rep })) best.rep = topK.split('/');
		if (!best.megas && t.megas?.length) best.megas = [...t.megas];
		t.arch = best.id;
	}
	for (const a of arch) a.name = archName(a);
	return arch;
}

function archName(a) {
	const megas = (a.megas || []).map(m => /-Mega/.test(m) ? `Mega ${m.replace(/-Mega-?/, ' ').trim()}` : `Mega ${m}`);
	const base = m => m.replace(/-Mega.*$/, '');
	const rest = a.rep.filter(x => !(a.megas || []).map(base).includes(x));
	return [...megas, ...rest].slice(0, 4).join(' / ');
}

// Per-event share and mean score of each archetype.
export function eventStats(events, nArch) {
	return events.map(e => {
		const n = e.teams.length;
		const count = new Array(nArch).fill(0), sum = new Array(nArch).fill(0), scored = new Array(nArch).fill(0);
		for (const t of e.teams) {
			count[t.arch]++;
			const s = teamScore(t, e.players);
			if (s != null) { sum[t.arch] += s; scored[t.arch]++; }
		}
		return { date: e.date, name: e.name, n, count, share: count.map(c => c / n), sum, scored };
	});
}

// Predict the share of every archetype at the next event from `past` event stats.
export function predict(past, nArch, p, simMatrix = null) {
	const { halfLife = 2, eta = 4, mu = 0, alpha = 0.002, shrink = 4, newMass = 0.15, simWeight = 0 } = p;
	const K = past.length;
	const w = past.map((_, i) => Math.pow(0.5, (K - 1 - i) / halfLife));
	const W = w.reduce((a, b) => a + b, 0);
	const base = new Array(nArch).fill(0), fsum = new Array(nArch).fill(0), fn = new Array(nArch).fill(0);
	past.forEach((s, i) => {
		for (let a = 0; a < nArch; a++) {
			base[a] += w[i] * s.share[a] / W;
			fsum[a] += w[i] * s.sum[a];
			fn[a] += w[i] * s.scored[a];
		}
	});
	const seen = base.map((b, a) => b > 0 || fn[a] > 0);
	const fit = base.map((_, a) => (fsum[a] + 0.5 * shrink) / (fn[a] + shrink));
	const last = past[K - 1].share;
	let logits = base.map((b, a) => {
		if (!seen[a]) return -Infinity;
		const bb = b + alpha;
		return Math.log(bb) + eta * (fit[a] - 0.5) + mu * (last[a] - b) / bb;
	});
	let pred = softmax(logits);
	if (simMatrix && simWeight) {
		// one replicator step with the simulator: how each archetype fares against the predicted field
		const f = pred.map((_, a) => simMatrix[a] ? pred.reduce((acc, q, b) => acc + (simMatrix[a][b] ?? 0.5) * q, 0) : 0.5);
		logits = logits.map((l, a) => l + simWeight * (f[a] - 0.5));
		pred = softmax(logits);
	}
	return { pred: pred.map(x => x * (1 - newMass)), newMass, fit, base };
}

function softmax(l) {
	const m = Math.max(...l.filter(Number.isFinite));
	const e = l.map(x => Number.isFinite(x) ? Math.exp(x - m) : 0);
	const s = e.reduce((a, b) => a + b, 0);
	return e.map(x => x / s);
}

// Mean log-likelihood per team of event `actual` under a prediction. Archetypes first seen at
// that event fall in the new-archetype bucket, spread over the teams that founded them.
export function score(pr, actual, firstSeen, date) {
	let ll = 0, n = 0;
	for (let a = 0; a < actual.count.length; a++) {
		const c = actual.count[a];
		if (!c) continue;
		const p = firstSeen[a] >= date ? pr.newMass : pr.pred[a];
		ll += c * Math.log(Math.max(p, 1e-6));
		n += c;
	}
	return ll / n;
}

const baselineLast = (past, nArch, newMass) => {
	const s = past[past.length - 1].share, a = 0.002;
	const seen = past.reduce((acc, x) => acc.map((v, i) => v || x.count[i] > 0), new Array(nArch).fill(false));
	const raw = s.map((v, i) => seen[i] ? v + a : 0), t = raw.reduce((x, y) => x + y, 0);
	return { pred: raw.map(x => x / t * (1 - newMass)), newMass };
};
const baselineUniform = (past, nArch, newMass) => {
	const seen = past.reduce((acc, x) => acc.map((v, i) => v || x.count[i] > 0), new Array(nArch).fill(false));
	const k = seen.filter(Boolean).length;
	return { pred: seen.map(v => v ? (1 - newMass) / k : 0), newMass };
};

export function backtest(stats, arch, p, { warmup = 1, simMatrix = null } = {}) {
	const firstSeen = arch.map(a => a.first);
	const rows = [];
	for (let k = warmup; k < stats.length; k++) {
		const past = stats.slice(0, k), act = stats[k];
		const m = predict(past, arch.length, p, simMatrix);
		rows.push({ date: act.date, name: act.name, model: score(m, act, firstSeen, act.date),
			last: score(baselineLast(past, arch.length, p.newMass ?? 0.15), act, firstSeen, act.date),
			uniform: score(baselineUniform(past, arch.length, p.newMass ?? 0.15), act, firstSeen, act.date) });
	}
	const mean = k => rows.reduce((a, r) => a + r[k], 0) / Math.max(1, rows.length);
	return { rows, model: mean('model'), last: mean('last'), uniform: mean('uniform') };
}

export const GRID = {
	halfLife: [0.5, 1, 2, 4, 8, 16],
	alpha: [0.0001, 0.0003, 0.001, 0.002],
	newMass: [0.02, 0.05, 0.1, 0.2, 0.3],
	eta: [0, 2, 4, 8, 12],
	mu: [0, 0.5, 1],
};

// Coordinate search: memory, smoothing and new-archetype mass together, then the two trend terms, until nothing
// improves. `alpha` is added to every archetype, so its best value falls as archetypes pile up.
export function fit(stats, arch, opts = {}) {
	const tried = new Map();
	const test = p => { const k = JSON.stringify(p); if (!tried.has(k)) tried.set(k, { p, r: backtest(stats, arch, p, opts) }); return tried.get(k); };
	let best = test({ halfLife: 2, alpha: 0.002, newMass: 0.05, eta: 0, mu: 0 });
	const better = p => { const t = test(p); if (t.r.model > best.r.model + 1e-9) best = t; };
	for (let k = 0, before = null; k < 4 && before !== best; k++) {
		before = best;
		const { eta, mu } = best.p;
		for (const halfLife of GRID.halfLife) for (const alpha of GRID.alpha) for (const newMass of GRID.newMass) better({ halfLife, alpha, newMass, eta, mu });
		const { halfLife, alpha, newMass } = best.p;
		for (const e of GRID.eta) for (const m of GRID.mu) better({ halfLife, alpha, newMass, eta: e, mu: m });
	}
	return best;
}

// Match a full-set team (from meta/ or teams/) to an archetype by Pokémon overlap.
export function matchArchetype(arch, species, { minShared = 4 } = {}) {
	let best = null, bestN = -1;
	for (const a of arch) { const n = shared(species.map(canon), a.rep); if (n >= minShared && n > bestN) { best = a; bestN = n; } }
	return best;
}

export { toID };
