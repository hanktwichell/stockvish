// Worker for scripts/spread-search.mjs.
//   { type: 'prep', key, a, b, seed }: solve the matchup preparation once, for the current build.
//   { type: 'play', key, a, b, mixes, games, seed }: play `games` games of build `a` against list `b`
//     with that fixed preparation. Every build of a team gets the same picks, battle seeds and
//     pilot pairings, so builds differ only by their spreads (common random numbers).
import { parentPort, workerData } from 'node:worker_threads';
import { Battle } from './battle.mjs';
import { PILOTS } from './ai.mjs';
import { prepareMatchup, withPick } from './prep.mjs';

const pilots = workerData.pilots, S = pilots.length;

parentPort.on('message', job => {
	if (job.type === 'prep') {
		const { mixes } = prepareMatchup(job.a, job.b, { seed: job.seed });
		parentPort.postMessage({ key: job.key, mixes });
		return;
	}
	let score = 0;
	const byPilot = pilots.map(() => [0, 0]);
	for (let g = 0; g < job.games; g++) {
		// Every pilot pairing once per S×S games; sides alternate within and across blocks.
		const ka = g % S, kb = Math.floor(g / S) % S, swap = (g + Math.floor(g / S) + Math.floor(g / (S * S))) % 2 === 1;
		const teams = swap ? [job.b, job.a] : [job.a, job.b];
		const picks = swap ? [job.mixes[1], job.mixes[0]] : job.mixes;
		const names = swap ? [pilots[kb], pilots[ka]] : [pilots[ka], pilots[kb]];
		const ais = picks.map((m, s) => withPick(PILOTS[names[s]](), m));
		const r = new Battle(teams, ais, { seed: job.seed * 1_000_003 + g * 7919 + 1 }).run();
		const aSide = swap ? 1 : 0;
		const w = r.winner === aSide ? 1 : r.winner == null ? 0.5 : 0;
		score += w;
		byPilot[ka][0] += w; byPilot[ka][1]++;
	}
	parentPort.postMessage({ key: job.key, score, games: job.games, byPilot });
});
