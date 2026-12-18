#!/usr/bin/env node
// Round-robin tournament: our teams (teams/*.txt) and the gauntlet of real
// tournament teams (meta/gauntlet/*.txt) all play each other.
//   node scripts/tournament.mjs [--games 200] [--seed 1] [--ai search|heuristic] [--out results/tournament.json] [--teams dir,...] [--prep 1|0]
// Every team is scored by its win rate against the gauntlet teams only (excluding
// itself), so all teams face the same opposition.
import fs from 'node:fs';
import path from 'node:path';
import { loadTeamFile, playPairs, wilson, pearson, spearman } from '../src/tournament.mjs';

const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? [...a, [x.slice(2), all[i + 1]]] : a), []));
const GAMES = +(args.games ?? 200), SEED = +(args.seed ?? 1);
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
const res = await playPairs(teams, pairs, GAMES, { seed: SEED, ai: args.ai ?? 'search', prep: args.prep !== '0' });
const secs = (Date.now() - t0) / 1000;

const matrix = teams.map(() => teams.map(() => null));
for (const r of res.values()) {
	matrix[r.i][r.j] = { w: r.wins[0], l: r.wins[1], t: r.ties };
	matrix[r.j][r.i] = { w: r.wins[1], l: r.wins[0], t: r.ties };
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
	return { id: t.id, group: t.group, realWR: t.realWR, simWR: +(100 * w / n).toFixed(2), ci: [+lo.toFixed(1), +hi.toFixed(1)], games: n, vs, worst };
});
const val = summary.filter(s => s.group === 'gauntlet' && s.realWR != null);
const validation = {
	n: val.length,
	pearson: +pearson(val.map(s => s.realWR), val.map(s => s.simWR)).toFixed(3),
	spearman: +spearman(val.map(s => s.realWR), val.map(s => s.simWR)).toFixed(3),
};
const out = { generated: new Date().toISOString(), gamesPerPair: GAMES, seed: SEED, ai: args.ai ?? 'search', prep: args.prep !== '0', seconds: secs, totalGames: [...res.values()].reduce((a, r) => a + r.games, 0), teams: teams.map(t => ({ id: t.id, group: t.group, file: path.relative(ROOT, t.file) })), summary, validation, matrix: matrix.map(r => r.map(c => c && [c.w, c.l, c.t])) };
const outFile = path.resolve(ROOT, args.out ?? 'results/tournament.json');
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(out, null, 1));

console.log(`${out.totalGames} games in ${secs.toFixed(0)}s\n`);
for (const s of [...summary].sort((a, b) => b.simWR - a.simWR))
	console.log(`${s.group === 'ours' ? '*' : ' '} ${s.id.padEnd(30)} sim ${s.simWR.toFixed(1).padStart(5)}% [${s.ci[0]}–${s.ci[1]}]${s.realWR != null ? `  real ${s.realWR}%` : ''}   worst: ${s.worst.map(([k, v]) => `${k.slice(0, 3)} ${v}`).join(', ')}`);
console.log(`\nValidation (gauntlet sim WR vs real WR, n=${validation.n}): Pearson r=${validation.pearson}, Spearman ρ=${validation.spearman}`);
