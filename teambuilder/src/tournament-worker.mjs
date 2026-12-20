import { parentPort, workerData } from 'node:worker_threads';
import { Battle } from './battle.mjs';
import { PILOTS } from './ai.mjs';
import { prepareMatchup, withPick } from './prep.mjs';

const pilots = workerData.pilots, S = pilots.length;
const PROTECT = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark']);

// Counts what a pilot does, to show the styles really play differently.
function tally(ai, stats) {
	const choose = ai.chooseActions.bind(ai);
	ai.chooseActions = (b, si) => {
		const acts = choose(b, si);
		for (const a of acts) if (a) {
			stats.acts++;
			if (a.kind === 'switch') stats.switch++;
			else if (PROTECT.has(a.move)) stats.protect++;
		}
		const [x, y] = acts;
		if (x?.target && y?.target && x.kind === 'move' && y.kind === 'move' && x.target.side === y.target.side && x.target.slot === y.target.slot && x.target.side !== b.sides[si].id) stats.focus++;
		if (x && y) stats.turns2++;
		return acts;
	};
	return ai;
}

parentPort.on('message', job => {
	const wins = [0, 0];
	let ties = 0, turns = 0;
	// byPilot[k]: pilot k's record for team a ([w, l, t]) and team b; pair[ka][kb]: team a's record.
	const byPilot = [pilots.map(() => [0, 0, 0]), pilots.map(() => [0, 0, 0])];
	const pair = pilots.map(() => pilots.map(() => [0, 0, 0]));
	const stats = Object.fromEntries(pilots.map(p => [p, { acts: 0, switch: 0, protect: 0, focus: 0, turns2: 0, games: 0, turns: 0 }]));
	// Matchup preparation: each team's mixed strategy over bring / lead / Mega choices.
	const mixes = workerData.prep ? prepareMatchup(job.a, job.b, { ...workerData.prepOptions, seed: job.seed }).mixes : [null, null];
	for (let g = 0; g < job.games; g++) {
		const swap = g % 2 === 1;
		// Every pilot pairing in turn, each played from both sides of the board.
		const c = Math.floor(g / 2), ka = c % S, kb = Math.floor(c / S) % S;
		const teams = swap ? [job.b, job.a] : [job.a, job.b];
		const picks = swap ? [mixes[1], mixes[0]] : mixes;
		const names = swap ? [pilots[kb], pilots[ka]] : [pilots[ka], pilots[kb]];
		const ais = picks.map((m, s) => tally(withPick(PILOTS[names[s]](workerData.aiOptions), m), stats[names[s]]));
		const b = new Battle(teams, ais, { seed: job.seed + g });
		const r = b.run();
		turns += r.turns;
		for (const n of new Set(names)) { stats[n].games++; stats[n].turns += r.turns; }
		const res = r.winner === 0 || r.winner === 1 ? ((r.winner === 1) !== swap ? 1 : 0) : -1; // 0: a won, 1: b won
		if (res === -1) ties++; else wins[res]++;
		const ra = res === 0 ? 0 : res === 1 ? 1 : 2, rb = res === 1 ? 0 : res === 0 ? 1 : 2;
		byPilot[0][ka][ra]++; byPilot[1][kb][rb]++; pair[ka][kb][ra]++;
	}
	parentPort.postMessage({ i: job.i, j: job.j, wins, ties, games: job.games, turns, byPilot, pair, stats });
});
