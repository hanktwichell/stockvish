// Tournament helpers: play many simulated games between teams (in parallel
// worker threads) and summarize win rates with Wilson confidence intervals.
import os from 'node:os';
import fs from 'node:fs';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { parseTeam } from './team.mjs';
import { PILOTS, POOL } from './ai.mjs';

export function loadTeamFile(file) {
	const text = fs.readFileSync(file, 'utf8');
	const wr = text.match(/Real tournament win rate: ([\d.]+)%/);
	return { id: path.basename(file, '.txt'), file, sets: parseTeam(text), realWR: wr ? +wr[1] : null };
}

// Wilson score interval (95%) for k successes in n trials, as percentages.
export function wilson(k, n, z = 1.96) {
	if (!n) return [0, 100];
	const p = k / n, d = 1 + z * z / n;
	const c = (p + z * z / (2 * n)) / d, h = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d;
	return [100 * (c - h), 100 * (c + h)];
}

export function pearson(x, y) {
	const n = x.length, mx = x.reduce((a, b) => a + b) / n, my = y.reduce((a, b) => a + b) / n;
	let sxy = 0, sxx = 0, syy = 0;
	for (let i = 0; i < n; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2; }
	return sxy / Math.sqrt(sxx * syy);
}
const ranks = a => { const s = a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]); const r = []; s.forEach(([, i], k) => { r[i] = k + 1; }); return r; };
export const spearman = (x, y) => pearson(ranks(x), ranks(y));

/**
 * Play `games` games for each [i, j] pair (indices into `teams`), sides alternating.
 * Returns Map "i,j" -> { wins: [wi, wj], ties, games, turns, byPilot, pair, stats }:
 * byPilot[0|1][k] is team i / team j's [w, l, t] when piloted by pilots[k]; pair[ka][kb] is
 * team i's record with pilot ka against pilot kb; stats counts what each pilot did.
 * Both sides draw from the same pilots (see below).
 * With `prep` (default), each pairing is prepared first (src/prep.mjs; `prepOptions` are passed
 * to prepareMatchup, e.g. { games: 1, brGames: 1 } for a cheaper screen): team preview then
 * samples from each team's mixed strategy instead of making one predictable pick.
 */
export async function playPairs(teams, pairs, games, { seed = 1, workers = os.cpus().length, ai = 'search', pilots, aiOptions = {}, prep = true, prepOptions = {} } = {}) {
	// `pilots`: names from PILOTS (ai.mjs); every pilot pairing gets an equal share of each
	// pairing's games. The older `ai` option is one pilot: 'search' (lookahead) or 'heuristic' (greedy).
	pilots ??= ai === 'pool' ? POOL : [ai === 'heuristic' ? 'greedy' : ai === 'search' ? 'lookahead' : ai];
	for (const p of pilots) if (!PILOTS[p]) throw new Error(`unknown pilot ${p} (have: ${POOL.join(', ')})`);
	const jobs = pairs.map(([i, j], k) => ({ k, i, j, a: teams[i].sets, b: teams[j].sets, games, seed: seed * 1_000_003 + k * 7919 }));
	const results = new Map();
	const queue = [...jobs];
	const url = new URL('./tournament-worker.mjs', import.meta.url);
	await Promise.all(Array.from({ length: Math.min(workers, jobs.length) }, () => new Promise((resolve, reject) => {
		const w = new Worker(url, { workerData: { pilots, aiOptions, prep, prepOptions } });
		const next = () => {
			const job = queue.shift();
			if (!job) { w.terminate(); resolve(); return; }
			w.postMessage(job);
		};
		w.on('message', r => { results.set(`${r.i},${r.j}`, r); next(); });
		w.on('error', reject);
		next();
	})));
	return results;
}
