#!/usr/bin/env node
// Per-team ladder record against real players (ladder/games.json, written by ladder/record.js),
// beside each team's ratings here and in the Engine, for the improvement cycle: which teams to
// rebuild or replace.
//   node scripts/ladder-teams.mjs [--games ../ladder/games.json] [--since 2026-12-20T17:00]
// Writes results/ladder-teams.json and .md.
import fs from 'node:fs';
import path from 'node:path';
import { wilson } from '../src/tournament.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const FILE = path.resolve(ROOT, args.games ?? '../ladder/games.json');
const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const games = (Array.isArray(raw) ? raw : raw.games).filter(g => !args.since || g.date >= args.since);
const by = new Map();
for (const g of games) {
	// Group by teamId (the team's file id, or engine/recommended/<x>) when the game has one, else by display name.
	const t = g.teamId ?? g.team ?? '(unknown)', e = by.get(t) ?? { team: g.team ?? t, teamId: g.teamId ?? null, w: 0, l: 0, t: 0, vs: new Map(), rating: [] };
	if (g.result === 'win') e.w++; else if (g.result === 'loss') e.l++; else e.t++;
	const a = g.archetype ?? '(unknown)', v = e.vs.get(a) ?? [0, 0];
	v[g.result === 'win' ? 0 : 1]++; e.vs.set(a, v);
	if (g.oppRating) e.rating.push(g.oppRating);
	by.set(t, e);
}
// Our ratings, matched by teamId, else by team name (the rotation file names teams by their first '#' line).
const ours = fs.readdirSync(path.join(ROOT, 'teams')).filter(f => f.endsWith('.txt')).map(f => ({ id: f.replace('.txt', ''), name: (fs.readFileSync(path.join(ROOT, 'teams', f), 'utf8').match(/^#\s*(.+)/) ?? [])[1] ?? '' }));
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/tournament-pool.json'), 'utf8'));
const X = fs.existsSync(path.join(ROOT, 'results/engine-xcheck.json')) ? JSON.parse(fs.readFileSync(path.join(ROOT, 'results/engine-xcheck.json'), 'utf8')) : null;
const norm = s => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const match = t => ours.find(o => norm(t) === norm(o.id) || norm(t) === norm(o.name) || norm(t).includes(norm(o.id)) || (o.name && norm(t).includes(norm(o.name))));
const rows = [...by.values()].map(e => {
	const n = e.w + e.l + e.t, [lo, hi] = wilson(e.w + e.t / 2, n), o = (e.teamId && ours.find(x => x.id === e.teamId)) || match(e.team);
	const worst = [...e.vs.entries()].filter(([, v]) => v[0] + v[1] >= 3).map(([a, v]) => ({ archetype: a, w: v[0], l: v[1] })).sort((x, y) => x.w / (x.w + x.l) - y.w / (y.w + y.l)).slice(0, 3);
	return { team: e.team, id: o?.id ?? e.teamId ?? null, games: n, w: e.w, l: e.l, wr: +(100 * (e.w + e.t / 2) / n).toFixed(1), lo: +lo.toFixed(1), hi: +hi.toFixed(1),
		oppRating: e.rating.length ? Math.round(e.rating.reduce((a, b) => a + b, 0) / e.rating.length) : null,
		sim: o ? R.summary.find(s => s.id === o.id)?.simWR ?? null : null, engine: o ? X?.teams.find(t => t.id === o.id)?.engine ?? null : null, worst };
}).sort((a, b) => b.wr - a.wr);
fs.writeFileSync(path.join(ROOT, 'results/ladder-teams.json'), JSON.stringify({ source: path.relative(ROOT, FILE), since: args.since ?? null, games: games.length, rows }, null, 1) + '\n');
const md = ['# Ladder record per team (real players)', '', `${games.length} games from \`${path.relative(ROOT, FILE)}\`${args.since ? ` since ${args.since}` : ''}. Ladder games are piloted by the Engine's bot; a team's record measures the team and how well the bot plays it.`, '',
	'| Team | Record | Win rate | 95% CI | Avg opp. rating | This simulator | Engine | Worst archetypes (3+ games) |', '|---|---|---|---|---|---|---|---|',
	...rows.map(r => `| ${r.team}${r.id ? ` (\`${r.id}\`)` : ''} | ${r.w}-${r.l} | ${r.wr} | ${r.lo}–${r.hi} | ${r.oppRating ?? '—'} | ${r.sim ?? '—'} | ${r.engine ?? '—'} | ${r.worst.map(x => `${x.archetype} ${x.w}-${x.l}`).join('; ') || '—'} |`), ''];
fs.writeFileSync(path.join(ROOT, 'results/ladder-teams.md'), md.join('\n'));
console.log(md.join('\n'));
