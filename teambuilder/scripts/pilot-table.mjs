// Per team × pilot win rates from a tournament run (results/tournament-pool.json): each of our teams' score
// when played by each of the six pilots, against the gauntlet lists (opponents use the whole pilot pool).
// Usage: node scripts/pilot-table.mjs [--in results/tournament-pool.json] [--out results/pilot-by-team]
import fs from 'node:fs';
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const inFile = arg('--in', 'results/tournament-pool.json'), out = arg('--out', 'results/pilot-by-team');
const T = JSON.parse(fs.readFileSync(inFile, 'utf8'));
const P = T.pilotNames, teams = T.teams;
const gauntlet = teams.map((t, j) => t.group !== 'ours' ? j : -1).filter(j => j >= 0);
const nameOf = t => { try { return fs.readFileSync(t.file, 'utf8').split('\n')[0].replace(/^#\s*/, ''); } catch { return t.id; } };
const rows = [];
teams.forEach((t, i) => {
	if (t.group !== 'ours' || /-naive$/.test(t.id)) return;
	const cells = P.map((_, p) => { let w = 0, l = 0, d = 0; for (const j of gauntlet) { const c = T.pilotMatrix[i][j]?.[p]; if (c) { w += c[0]; l += c[1]; d += c[2]; } } const n = w + l + d; return { w, l, d, n, wr: n ? 100 * (w + d / 2) / n : null }; });
	const best = cells.reduce((b, c, p) => c.wr > cells[b].wr ? p : b, 0);
	rows.push({ id: t.id, name: nameOf(t), overall: T.summary.find(s => s.id === t.id)?.simWR, best: P[best], cells: Object.fromEntries(P.map((p, k) => [p, cells[k]])) });
});
rows.sort((a, b) => b.overall - a.overall);
const se = c => c.n ? 100 * Math.sqrt((c.wr / 100) * (1 - c.wr / 100) / c.n) : 0;
let md = `# Team × pilot, this simulator (${inFile}, generated ${T.generated})\n\n`;
md += `Each cell: our team played by that pilot against the ${gauntlet.length} gauntlet lists (${gauntlet.map(j => teams[j].id.split('-')[0]).join(', ')}), opponents played by the whole pool; win rate %, ties count half, games in brackets. About ±${se({ wr: 50, n: rows[0] ? rows[0].cells[P[0]].n : 1 }).toFixed(1)} points (1 s.e.) per cell.\n\n`;
md += `| Team | id | all pilots | ${P.join(' | ')} | best |\n|---|---|---|${P.map(() => '---').join('|')}|---|\n`;
for (const r of rows) md += `| ${r.name} | \`${r.id}\` | ${r.overall?.toFixed(1)} | ${P.map(p => `${r.cells[p].wr.toFixed(1)} (${r.cells[p].n})`).join(' | ')} | ${r.best} |\n`;
fs.writeFileSync(out + '.md', md);
fs.writeFileSync(out + '.json', JSON.stringify({ source: inFile, generated: T.generated, pilots: P, gauntlet: gauntlet.map(j => teams[j].id), rows }, null, 1) + '\n');
console.log(md);
