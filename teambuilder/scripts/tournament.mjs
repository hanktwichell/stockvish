#!/usr/bin/env node
// Round-robin tournament: our teams (teams/*.txt) and the gauntlet of real
// tournament teams (meta/gauntlet/*.txt) all play each other.
//   node scripts/tournament.mjs [--games 216] [--seed 1] [--pilots pool|greedy,lookahead,...] [--out results/tournament.json] [--teams dir,...] [--prep 1|0]
// --pilots pool (default) uses every play style in PILOTS (src/ai.mjs): each pilot pairing gets
// an equal share of every pairing's games, so each team is rated across all of them.
// Every team is scored by its win rate against the gauntlet teams only (excluding
// itself), so all teams face the same opposition.
import fs from 'node:fs';
import path from 'node:path';
import { loadTeamFile, playPairs, wilson, pearson, spearman } from '../src/tournament.mjs';
import { POOL } from '../src/ai.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const GAMES = +(args.games ?? 216), SEED = +(args.seed ?? 1);
const PILOT_ARG = args.pilots ?? (args.ai ? { search: 'lookahead', heuristic: 'greedy' }[args.ai] ?? args.ai : 'pool');
const PILOTS = PILOT_ARG === 'pool' ? POOL : PILOT_ARG.split(',');
const ROOT = path.resolve(import.meta.dirname, '..');
const dirs = (args.teams ?? 'teams').split(',');
const list = d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.txt')).sort().map(f => path.join(ROOT, d, f));

const ours = dirs.flatMap(list).map(loadTeamFile).map(t => ({ ...t, group: 'ours' }));
const gauntlet = list('meta/gauntlet').map(loadTeamFile).map(t => ({ ...t, group: 'gauntlet' }));
const teams = [...ours, ...gauntlet];
const pairs = [];
for (let i = 0; i < teams.length; i++) for (let j = i + 1; j < teams.length; j++) {
	if (teams[i].group === 'ours' && teams[j].group === 'ours' && !args['ours-vs-ours']) continue;
	pairs.push([i, j]);
}
const t0 = Date.now();
const res = await playPairs(teams, pairs, GAMES, { seed: SEED, pilots: PILOTS, prep: args.prep !== '0' });
const secs = (Date.now() - t0) / 1000;

const matrix = teams.map(() => teams.map(() => null));
// byPilot[team][k]: [w, n] against the gauntlet when piloted by PILOTS[k].
const byPilot = teams.map(() => PILOTS.map(() => [0, 0]));
const pilotPair = PILOTS.map(() => PILOTS.map(() => [0, 0])); // [w, n] of pilot a vs pilot b, all games
const pilotStats = Object.fromEntries(PILOTS.map(p => [p, { acts: 0, switch: 0, protect: 0, focus: 0, turns2: 0, games: 0, turns: 0 }]));
const isG = i => teams[i].group === 'gauntlet';
// pilotMatrix[i][j][k]: team i's [w, l, t] against team j when team i is piloted by PILOTS[k].
const pilotMatrix = teams.map(() => teams.map(() => null));
for (const r of res.values()) {
	matrix[r.i][r.j] = { w: r.wins[0], l: r.wins[1], t: r.ties };
	matrix[r.j][r.i] = { w: r.wins[1], l: r.wins[0], t: r.ties };
	pilotMatrix[r.i][r.j] = r.byPilot[0];
	pilotMatrix[r.j][r.i] = r.byPilot[1];
	PILOTS.forEach((_, k) => {
		for (const [side, me, foe] of [[0, r.i, r.j], [1, r.j, r.i]]) if (isG(foe)) {
			const [w, l, t] = r.byPilot[side][k]; byPilot[me][k][0] += w + t / 2; byPilot[me][k][1] += w + l + t;
		}
		PILOTS.forEach((_, k2) => {
			const [w, l, t] = r.pair[k][k2];
			pilotPair[k][k2][0] += w + t / 2; pilotPair[k][k2][1] += w + l + t;
			pilotPair[k2][k][0] += l + t / 2; pilotPair[k2][k][1] += w + l + t;
		});
	});
	for (const [p, st] of Object.entries(r.stats)) for (const key in st) pilotStats[p][key] += st[key];
}
const summary = teams.map((t, i) => {
	let w = 0, n = 0;
	const vs = {};
	gauntlet.forEach(g => {
		const j = teams.indexOf(g);
		const m = matrix[i][j];
		if (!m) return;
		w += m.w + m.t / 2; n += m.w + m.l + m.t;
		vs[g.id] = +(100 * (m.w + m.t / 2) / (m.w + m.l + m.t)).toFixed(1);
	});
	const [lo, hi] = wilson(w, n);
	const worst = Object.entries(vs).sort((a, b) => a[1] - b[1]).slice(0, 3);
	const pilots = Object.fromEntries(PILOTS.map((p, k) => [p, byPilot[i][k][1] ? +(100 * byPilot[i][k][0] / byPilot[i][k][1]).toFixed(1) : null]));
	return { id: t.id, group: t.group, realWR: t.realWR, simWR: +(100 * w / n).toFixed(2), ci: [+lo.toFixed(1), +hi.toFixed(1)], games: n, vs, worst, pilots };
});
const val = summary.filter(s => s.group === 'gauntlet' && s.realWR != null);
const validation = {
	n: val.length,
	pearson: +pearson(val.map(s => s.realWR), val.map(s => s.simWR)).toFixed(3),
	spearman: +spearman(val.map(s => s.realWR), val.map(s => s.simWR)).toFixed(3),
};
// Pilot strength: each pilot's win rate against each other pilot, over every game played.
const pilots = PILOTS.map((p, k) => {
	const st = pilotStats[p], all = pilotPair[k].reduce((a, x) => [a[0] + x[0], a[1] + x[1]], [0, 0]);
	return { name: p, wr: +(100 * all[0] / all[1]).toFixed(1), vs: Object.fromEntries(PILOTS.map((q, k2) => [q, +(100 * pilotPair[k][k2][0] / pilotPair[k][k2][1]).toFixed(1)])),
		protect: +(100 * st.protect / st.acts).toFixed(1), switch: +(100 * st.switch / st.acts).toFixed(1), focus: +(100 * st.focus / st.turns2).toFixed(1), turns: +(st.turns / st.games).toFixed(1) };
});
const out = { generated: new Date().toISOString(), gamesPerPair: GAMES, seed: SEED, ai: PILOT_ARG, pilotNames: PILOTS, pilots, prep: args.prep !== '0', seconds: secs, totalGames: [...res.values()].reduce((a, r) => a + r.games, 0), teams: teams.map(t => ({ id: t.id, group: t.group, file: path.relative(ROOT, t.file) })), summary, validation, matrix: matrix.map(r => r.map(c => c && [c.w, c.l, c.t])), pilotMatrix };
const outFile = path.resolve(ROOT, args.out ?? 'results/tournament.json');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));

console.log(`${out.totalGames} games in ${secs.toFixed(0)}s\n`);
for (const s of [...summary].sort((a, b) => b.simWR - a.simWR))
	console.log(`${s.group === 'ours' ? '*' : ' '} ${s.id.padEnd(30)} sim ${s.simWR.toFixed(1).padStart(5)}% [${s.ci[0]}–${s.ci[1]}]${s.realWR != null ? `  real ${s.realWR}%` : ''}   worst: ${s.worst.map(([k, v]) => `${k.slice(0, 3)} ${v}`).join(', ')}`);
if (PILOTS.length > 1) {
	console.log('\nPilots (win rate vs all pilots; Protect / switch share of actions; double-targeting share of turns; turns per game):');
	for (const p of pilots) console.log(`  ${p.name.padEnd(11)} ${p.wr.toFixed(1).padStart(5)}%  Protect ${p.protect}%  switch ${p.switch}%  focus ${p.focus}%  ${p.turns} turns`);
}
console.log(`\nValidation (gauntlet sim WR vs real WR, n=${validation.n}): Pearson r=${validation.pearson}, Spearman ρ=${validation.spearman}`);
