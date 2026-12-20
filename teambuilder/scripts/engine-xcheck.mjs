#!/usr/bin/env node
// Cross-check against the Engine simulator (engine/, matches Showdown): our teams' win rates
// against the 17 gauntlet lists in both simulators, and how well each simulator's rating of
// the lists matches their real tournament win rates.
//   node scripts/engine-xcheck.mjs [--matrix results/engine/rr_search20_matrix.tsv]
// Writes results/engine-xcheck.json and .md.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const MATRIX = path.resolve(ROOT, args.matrix ?? 'results/engine/rr_search20_matrix.tsv');
// Rows of the matrix whose team has changed since the Engine ran it.
const STALE = {
	'tyranitar-sand': 'earlier build (Staraptor / Dragapult), replaced Dec 20',
	'raichu-salamence-offense': 'earlier build (Gholdengo / Grassy Seed Sneasler), back to its source list Dec 20',
	'salamence-kingambit-arcanine': 'earlier build (Gholdengo / Dragon Pulse), Raichu back Dec 20',
};

const L = fs.readFileSync(MATRIX, 'utf8').trim().split('\n').map(l => l.split('\t'));
const lists = L[0].slice(1);
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/tournament-pool.json'), 'utf8'));
const S = Object.fromEntries(R.summary.map(s => [s.id, s]));
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
const pearson = (x, y) => { const mx = mean(x), my = mean(y); return x.reduce((s, v, i) => s + (v - mx) * (y[i] - my), 0) / Math.sqrt(x.reduce((s, v) => s + (v - mx) ** 2, 0) * y.reduce((s, v) => s + (v - my) ** 2, 0)); };
const ranks = a => { const r = []; [...a].map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]).forEach(([, i], k) => { r[i] = k; }); return r; };

const teams = L.slice(1).map(row => {
	const id = row[0], cells = row.slice(1).map(c => c.split('/').map(Number));
	const w = cells.reduce((a, c) => a + c[0], 0), n = cells.reduce((a, c) => a + c[1], 0), p = w / n;
	const js = S[id] && !STALE[id] ? mean(lists.map(l => S[id].vs[l])) : null;
	return { id, engine: +(100 * p).toFixed(1), sd: +(100 * Math.sqrt(p * (1 - p) / n)).toFixed(1), games: n, js: js == null ? null : +js.toFixed(1), stale: STALE[id] ?? null, ours: !!S[id],
		per: Object.fromEntries(lists.map((l, i) => [l, { engine: +(100 * cells[i][0] / cells[i][1]).toFixed(0), games: cells[i][1], js: S[id] && !STALE[id] ? +S[id].vs[l].toFixed(0) : null }])) };
}).sort((a, b) => b.engine - a.engine);

// List strength: 100 minus our teams' average win rate against it (teams rated in both sims).
const both = teams.filter(t => t.js != null);
const listRows = lists.map(l => ({ id: l, real: S[l]?.realWR ?? null, engine: +(100 - mean(both.map(t => t.per[l].engine))).toFixed(1), js: +(100 - mean(both.map(t => t.per[l].js))).toFixed(1) }));
const withReal = listRows.filter(r => r.real != null);
const corr = k => ({ pearson: +pearson(withReal.map(r => r[k]), withReal.map(r => r.real)).toFixed(2), spearman: +pearson(ranks(withReal.map(r => r[k])), ranks(withReal.map(r => r.real))).toFixed(2) });
const cells = both.flatMap(t => lists.map(l => [t.per[l].engine, t.per[l].js]));
const out = {
	source: path.relative(ROOT, MATRIX), teams, lists: listRows,
	reality: { n: withReal.length, engine: corr('engine'), js: corr('js') },
	agreement: { cells: cells.length, pearson: +pearson(cells.map(c => c[0]), cells.map(c => c[1])).toFixed(2), meanAbsDiff: +mean(cells.map(c => Math.abs(c[0] - c[1]))).toFixed(1) },
};
fs.writeFileSync(path.join(ROOT, 'results/engine-xcheck.json'), JSON.stringify(out, null, 1) + '\n');
const md = ['# Cross-check with the Engine simulator', '',
	`Engine: \`${out.source}\` (search player on both sides, closed sheets). This simulator: the main tournament (\`results/tournament-pool.json\`), the same 17 gauntlet lists.`, '',
	'| Team | Engine | ± | This simulator |', '|---|---|---|---|',
	...teams.map(t => `| ${t.ours ? `**${t.id}**` : t.id}${t.stale ? ` (${t.stale})` : ''} | ${t.engine} | ${t.sd} | ${t.js ?? '—'} |`), '',
	`Agreement per team and list (${out.agreement.cells} cells): Pearson ${out.agreement.pearson}, mean absolute difference ${out.agreement.meanAbsDiff} points.`, '',
	`**Which matches real results?** Each list's strength (100 − our teams' average win rate against it) against its real tournament win rate (${out.reality.n} lists): Engine Pearson ${out.reality.engine.pearson} / Spearman ${out.reality.engine.spearman}; this simulator ${out.reality.js.pearson} / ${out.reality.js.spearman}.`, '',
	'| List | Real win rate | Engine strength | This simulator strength |', '|---|---|---|---|',
	...listRows.map(r => `| ${r.id} | ${r.real ?? '—'} | ${r.engine} | ${r.js} |`), ''];
fs.writeFileSync(path.join(ROOT, 'results/engine-xcheck.md'), md.join('\n'));
console.log(md.slice(4, 6 + teams.length + 4).join('\n'));
