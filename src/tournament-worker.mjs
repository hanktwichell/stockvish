import { parentPort, workerData } from 'node:worker_threads';
import { Battle } from './battle.mjs';
import { HeuristicAI, SearchAI } from './ai.mjs';
import { prepareMatchup, withPick } from './prep.mjs';

const AI = workerData.ai === 'heuristic' ? HeuristicAI : SearchAI;

parentPort.on('message', job => {
	const wins = [0, 0];
	let ties = 0, turns = 0;
	// Matchup preparation: each team's mixed strategy over bring / lead / Mega choices.
	const mixes = workerData.prep ? prepareMatchup(job.a, job.b, { seed: job.seed }).mixes : [null, null];
	for (let g = 0; g < job.games; g++) {
		const swap = g % 2 === 1;
		const teams = swap ? [job.b, job.a] : [job.a, job.b];
		const picks = swap ? [mixes[1], mixes[0]] : mixes;
		const ais = picks.map(m => withPick(new AI(workerData.aiOptions), m));
		const b = new Battle(teams, ais, { seed: job.seed + g });
		const r = b.run();
		turns += r.turns;
		if (r.winner === 0 || r.winner === 1) wins[(r.winner === 1) !== swap ? 1 : 0]++;
		else ties++;
	}
	parentPort.postMessage({ i: job.i, j: job.j, wins, ties, games: job.games, turns });
});
