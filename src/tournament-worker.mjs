import { parentPort, workerData } from 'node:worker_threads';
import { Battle } from './battle.mjs';
import { HeuristicAI, SearchAI } from './ai.mjs';

const AI = workerData.ai === 'heuristic' ? HeuristicAI : SearchAI;

parentPort.on('message', job => {
	const wins = [0, 0];
	let ties = 0, turns = 0;
	for (let g = 0; g < job.games; g++) {
		const swap = g % 2 === 1;
		const teams = swap ? [job.b, job.a] : [job.a, job.b];
		const b = new Battle(teams, [new AI(workerData.aiOptions), new AI(workerData.aiOptions)], { seed: job.seed + g });
		const r = b.run();
		turns += r.turns;
		if (r.winner === 0 || r.winner === 1) wins[(r.winner === 1) !== swap ? 1 : 0]++;
		else ties++;
	}
	parentPort.postMessage({ i: job.i, j: job.j, wins, ties, games: job.games, turns });
});
