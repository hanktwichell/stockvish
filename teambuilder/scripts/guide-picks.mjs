#!/usr/bin/env node
// The best openings for each opponent from a first pass of scripts/guide-games.sh (src/guide-picks.mjs).
//   node scripts/guide-picks.mjs GAMES.tsv [--best 4 --opponent ID]     with --opponent: only the picks, comma-separated
//   node scripts/guide-picks.mjs --pack DIR/out TEAM...                 a line of JSON per team: all its games, summed
//   node scripts/guide-picks.mjs --compact DIR/out TEAM...              the same in under 3 KB a team, for messages (scripts/guide-unpack.mjs reads it)
import crypto from 'node:crypto';
import fs from 'node:fs';
import { parseGames, fit, canon, compact, canonical } from '../src/guide-picks.mjs';
const [f, ...r] = process.argv.slice(2), opt = (k, d) => { const i = r.indexOf(k); return i < 0 ? d : r[i + 1]; };
const read = x => (fs.existsSync(x) ? parseGames(fs.readFileSync(x, 'utf8')) : []);
if (f === '--pack' || f === '--compact') for (const t of r.slice(1)) {
	const sum = (G, key) => { const o = {}; for (const g of G) { const c = ((o[g.opp] ??= {})[key(g)] ??= [0, 0]); c[0] += g.won; c[1]++; } return o; };
	const second = read(`${r[0]}/${t}.confirm.tsv`), own = {};
	for (const g of second.filter(g => g.pick === 'auto')) { const c = ((own[g.opp] ??= {})[g.ours] ??= [0, 0]); c[0] += g.won; c[1]++; }
	const pack = { team: t, first: sum(read(`${r[0]}/${t}.tsv`), g => canon(g.pick)), confirm: sum(second, g => (g.pick === 'auto' ? 'auto' : canon(g.pick))), own };
	if (f === '--pack') { console.log(JSON.stringify(pack)); continue; }
	delete pack.own;
	console.log(JSON.stringify({ sha: crypto.createHash('sha256').update(canonical(pack)).digest('hex').slice(0, 12), ...compact(pack) }));
} else {
	const m = fit(read(f)), n = +opt('--best', 4), one = opt('--opponent');
	if (one) console.log(m.best(one).slice(0, n).map(x => x.pick).join(','));
	else for (const o of m.opps) console.log(o, m.best(o).slice(0, n).map(x => `${x.pick} ${(100 * x.est).toFixed(0)}%`).join('  '));
}
