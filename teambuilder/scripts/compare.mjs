#!/usr/bin/env node
// Compare candidate teams against sets of lists, with the pilot pool and normal preparation.
//
//   node scripts/compare.mjs --candidates dir-or-files --against gauntlet,holdout [--games 72]
//                            [--seeds 21,22,23] [--out results/x]
//
// --candidates: a directory of .txt teams, or comma-separated .txt files.
// --against: list sets, each a directory under meta/ (gauntlet, holdout, holdout-official, ...).
// Prints and writes (with --out, <out>.json and <out>.md) each candidate's win rate against
// every set and overall, and per list.
import fs from 'node:fs';
import path from 'node:path';
import { loadTeamFile, playPairs, wilson } from '../src/tournament.mjs';
import { validateTeam } from '../src/team.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const GAMES = +(args.games ?? 72), SEEDS = (args.seeds ?? '21,22,23').split(',').map(Number);
const txt = d => fs.readdirSync(d).filter(f => f.endsWith('.txt')).sort().map(f => path.join(d, f));
const candFiles = fs.existsSync(args.candidates) && fs.statSync(args.candidates).isDirectory() ? txt(args.candidates) : args.candidates.split(',');
const cands = candFiles.map(f => ({ id: path.basename(f, '.txt'), ...loadTeamFile(f) }));
for (const c of cands) { const e = validateTeam(c.sets); if (e.length) throw new Error(`${c.id}: ${e.join('; ')}`); }
const sets = (args.against ?? 'gauntlet').split(',');
const opps = sets.flatMap(s => txt(path.join(ROOT, 'meta', s)).map(f => ({ id: path.basename(f, '.txt'), set: s, ...loadTeamFile(f) })));
const teams = [...cands, ...opps], C = cands.length;
const pairs = [];
for (let i = 0; i < C; i++) for (let j = C; j < teams.length; j++) pairs.push([i, j]);
const acc = new Map();
const t0 = Date.now();
for (const seed of SEEDS) {
	for (const r of (await playPairs(teams, pairs, GAMES, { seed, ai: 'pool' })).values()) {
		const k = `${r.i}|${r.j}`, a = acc.get(k) ?? { w: 0, n: 0 };
		a.w += r.wins[0] + r.ties / 2; a.n += r.games; acc.set(k, a);
	}
	console.error(`  seed ${seed} done (${((Date.now() - t0) / 60000).toFixed(0)} min)`);
}
const rows = cands.map((c, i) => {
	const per = {}, bySet = {};
	let W = 0, N = 0;
	for (let j = C; j < teams.length; j++) {
		const a = acc.get(`${i}|${j}`), s = teams[j].set;
		per[teams[j].id] = +(100 * a.w / a.n).toFixed(1);
		bySet[s] ??= { w: 0, n: 0 }; bySet[s].w += a.w; bySet[s].n += a.n; W += a.w; N += a.n;
	}
	const [lo, hi] = wilson(W, N);
	return { id: c.id, all: +(100 * W / N).toFixed(1), lo: +lo.toFixed(1), hi: +hi.toFixed(1), sets: Object.fromEntries(Object.entries(bySet).map(([s, v]) => [s, +(100 * v.w / v.n).toFixed(1)])), per };
}).sort((a, b) => b.all - a.all);
const md = [`Candidates against ${sets.join(' + ')} (${opps.length} lists), ${GAMES} games per pairing on each of seeds ${SEEDS.join(', ')}, pilot pool.`, '',
	`| Candidate | All | 95% CI | ${sets.join(' | ')} |`, `|---|---|---|${sets.map(() => '---').join('|')}|`,
	...rows.map(r => `| ${r.id} | ${r.all} | ${r.lo}–${r.hi} | ${sets.map(s => r.sets[s]).join(' | ')} |`), '',
	'Per list:', '', `| Candidate | ${opps.map(o => o.id.split('-')[0]).join(' | ')} |`, `|---|${opps.map(() => '---').join('|')}|`,
	...rows.map(r => `| ${r.id} | ${opps.map(o => Math.round(r.per[o.id])).join(' | ')} |`), ''];
console.log(md.join('\n'));
if (args.out) {
	fs.mkdirSync(path.dirname(path.join(ROOT, args.out)), { recursive: true });
	fs.writeFileSync(path.join(ROOT, args.out + '.json'), JSON.stringify({ games: GAMES, seeds: SEEDS, against: sets, candidates: candFiles, rows }, null, 1) + '\n');
	fs.writeFileSync(path.join(ROOT, args.out + '.md'), md.join('\n'));
}
