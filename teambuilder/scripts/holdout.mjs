#!/usr/bin/env node
// Holdout test: how do our teams do against real lists they were never tuned against?
//
//   node scripts/holdout.mjs [--set holdout] [--games 72] [--seeds 1,2,3] [--only team-id,...]
//
// Every team in teams/*.txt (ours) and meta/gauntlet/*.txt (the lists we tuned against, as a
// baseline) plays every list in meta/holdout/*.txt under the six-pilot pool, with normal
// matchup preparation. If our teams were overfit to the gauntlet, they would lose their edge
// over the gauntlet lists here.
// Results: results/<set>.json and results/<set>.md.
import fs from 'node:fs';
import path from 'node:path';
import { loadTeamFile, playPairs, wilson } from '../src/tournament.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const SET = args.set ?? 'holdout', GAMES = +(args.games ?? 72), SEEDS = (args.seeds ?? '1,2,3').split(',').map(Number);
const dir = d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.txt')).sort().map(f => ({ id: f.replace('.txt', ''), ...loadTeamFile(path.join(ROOT, d, f)), name: (fs.readFileSync(path.join(ROOT, d, f), 'utf8').match(/^#\s*(.+)/) ?? [])[1] }));
const ours = dir('teams').map(t => ({ ...t, ours: true }));
const gauntlet = dir('meta/gauntlet');
const holdout = dir(`meta/${SET}`);
if (!holdout.length) throw new Error(`no lists in meta/${SET}/`);
const teams = [...ours, ...gauntlet, ...holdout];
const H0 = ours.length + gauntlet.length;
// --only a,b: replay just these rows (e.g. a rebuilt team) and merge them into the existing
// results/<set>.json, which must have been made with the same games, seeds and lists.
const ONLY = args.only ? new Set(args.only.split(',')) : null;
const prev = ONLY ? JSON.parse(fs.readFileSync(path.join(ROOT, `results/${SET}.json`), 'utf8')) : null;
if (prev && (prev.games !== GAMES || prev.seeds.join() !== SEEDS.join() || prev.holdout.map(h => h.id).join() !== holdout.map(h => h.id).join()))
	throw new Error(`--only: results/${SET}.json was made with other games, seeds or lists`);
const rowIdx = [...Array(H0).keys()].filter(i => !ONLY || ONLY.has(teams[i].id));
if (ONLY && rowIdx.length !== ONLY.size) throw new Error(`--only: unknown team in ${args.only}`);
const pairs = [];
for (const i of rowIdx) for (let j = H0; j < teams.length; j++) pairs.push([i, j]);
const acc = new Map();
const t0 = Date.now();
for (const seed of SEEDS) {
	const res = await playPairs(teams, pairs, GAMES, { seed, ai: 'pool' });
	for (const r of res.values()) {
		const k = `${r.i}|${r.j}`, a = acc.get(k) ?? { w: 0, n: 0 };
		a.w += r.wins[0] + r.ties / 2; a.n += r.games; acc.set(k, a);
	}
	console.error(`  seed ${seed} done (${((Date.now() - t0) / 60000).toFixed(0)} min)`);
}
const rows = rowIdx.map(i => {
	const t = teams[i];
	let w = 0, n = 0; const per = {};
	for (let j = H0; j < teams.length; j++) { const a = acc.get(`${i}|${j}`); w += a.w; n += a.n; per[teams[j].id] = +(100 * a.w / a.n).toFixed(1); }
	const [lo, hi] = wilson(w, n);
	return { id: t.id, ours: !!t.ours, wr: +(100 * w / n).toFixed(1), lo: +lo.toFixed(1), hi: +hi.toFixed(1), games: n, per };
});
if (prev) rows.push(...prev.rows.filter(r => !ONLY.has(r.id) && teams.slice(0, H0).some(t => t.id === r.id)));
rows.sort((a, b) => b.wr - a.wr);
const out = { set: SET, games: GAMES, seeds: SEEDS, holdout: holdout.map(h => ({ id: h.id, name: h.name ?? h.id })), rows };
fs.writeFileSync(path.join(ROOT, `results/${SET}.json`), JSON.stringify(out, null, 1) + '\n');
const ho = holdout.map(h => h.id.split('-')[0]);
const md = ['# Holdout test: lists our teams were never tuned against', '',
	`Every team plays each of the ${holdout.length} holdout lists (meta/${SET}/) ${GAMES} games per seed on seeds ${SEEDS.join(', ')}, pilot pool, normal preparation. ★ = ours; the rest are the 17 gauntlet lists, as a baseline.`, '',
	`| # | Team | vs holdout | 95% CI | ${ho.join(' | ')} |`, `|---|---|---|---|${ho.map(() => '---').join('|')}|`,
	...rows.map((r, k) => `| ${k + 1} | ${r.ours ? `★ **${r.id}**` : r.id} | ${r.wr} | ${r.lo}–${r.hi} | ${holdout.map(h => r.per[h.id]).join(' | ')} |`), '',
	'Holdout lists:', '', ...holdout.map(h => `- **${h.id}**: ${h.name ?? ''}`), ''];
fs.writeFileSync(path.join(ROOT, `results/${SET}.md`), md.join('\n'));
console.log(md.slice(4, 4 + 2 + rows.length).join('\n'));
