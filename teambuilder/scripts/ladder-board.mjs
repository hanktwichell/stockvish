#!/usr/bin/env node
// Our teams' results on the real ladder, for the top of the site page.
//   node scripts/ladder-board.mjs [--games ../ladder/games.json] [--versions ../ladder/versions.json] [--out site/ladder.json]
// One row per team and pilot style. "Now" is the newest engine version (the rotation of the best combos), "before" is
// the qualifier (Dragonite v1.4, 100 games each). Versions are kept apart: they play differently (docs/FORGE.md).
// The rating is a performance rating: the one at which the expected wins against the opponents met equal the actual
// wins. ± is one standard error. The spread test that follows the rotation on Dragonite v1.5 (teams named "...; Tyranitar
// spreads", and everything from the version's `comboEnd` on) is left out: /ladder/ has its own table for it.
// Opponents are listed by team only, never by name.
import fs from 'node:fs';
import path from 'node:path';
import { parseTeam, exportTeam } from '../src/team.mjs';
import { Dex } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const raw = JSON.parse(fs.readFileSync(path.resolve(args.games ?? path.join(ROOT, '../ladder/games.json')), 'utf8'));
const NOW = '1.5', BEFORE = '1.4', MIN = 50;

// every ladder team's paste, by its name on the ladder
const pastes = {};
const dir = path.join(ROOT, '../teams');
for (const f of [path.join(dir, 'showdown-teams.txt'), ...fs.readdirSync(path.join(dir, 'added')).filter(x => x.endsWith('.txt')).map(x => path.join(dir, 'added', x))]) {
	const parts = fs.readFileSync(f, 'utf8').split(/^=== \[[^\]]*\] (?:Stockvish\/)?(.*?) ===$/m).slice(1);
	for (let i = 0; i < parts.length; i += 2) pastes[parts[i]] = parts[i + 1];
}
const pasteName = n => n.replace('Recommended S', 'Team S');
const shown = n => (/ladder Snow/.test(n) ? 'Team S (Snow)' : n.replace(/ \((run\d+ built-\d+|Dragapult|Pereira|Taoka|MetaVGC Arena 6)\)$/, ''));

const expect = (o, r) => 1 / (1 + 10 ** ((o - r) / 400));
function perf(games) {
	const w = games.filter(g => g.result === 'win').length;
	let lo = 0, hi = 4000;
	for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (games.reduce((a, g) => a + expect(g.oppRating, m), 0) < w) lo = m; else hi = m; }
	const info = games.reduce((a, g) => { const p = expect(g.oppRating, lo); return a + p * (1 - p); }, 0) * (Math.LN10 / 400) ** 2;
	return { rating: Math.round(lo), se: Math.round(1 / Math.sqrt(info)), w, l: games.length - w };
}
const ver = g => String(g.version).replace(/^v/, '');
const vs = JSON.parse(fs.readFileSync(path.resolve(args.versions ?? path.join(ROOT, '../ladder/versions.json')), 'utf8'));
const end = Date.parse((vs.versions ?? vs).find(v => ver(v) === NOW)?.comboEnd ?? '') || Infinity;
const played = raw.games.filter(g => [NOW, BEFORE].includes(ver(g)) && g.oppRating && g.team && !g.team.includes(';') && Date.parse(g.date) < end);
const by = (games, key) => { const m = new Map(); for (const g of games) { const k = key(g); if (!m.has(k)) m.set(k, []); m.get(k).push(g); } return m; };

// the opponents a team does worst against, for its rating at the time: at least 5 games, at least 1.5 wins short
const six = g => [...(g.oppTeam ?? [])].sort().join(' / ');
function hardest(games) {
	return [...by(games.filter(g => g.rating && g.oppTeam?.length === 6), six)].map(([name, gs]) => {
		const w = gs.filter(g => g.result === 'win').length;
		return { name, w, l: gs.length - w, short: gs.reduce((a, g) => a + expect(g.oppRating, g.rating), 0) - w };
	}).filter(o => o.w + o.l >= 5 && o.short >= 1.5).sort((a, b) => b.short - a.short).slice(0, 3).map(({ short, ...o }) => o);
}

const byTeam = by(played, g => g.team);
const rows = [...by(played, g => `${g.team}|${g.arm}`)].map(([k, gs]) => {
	const [team, pilot] = k.split('|'), now = gs.filter(g => ver(g) === NOW), before = gs.filter(g => ver(g) === BEFORE);
	const paste = pastes[pasteName(team)];
	if (!paste) throw new Error(`no paste for ladder team ${team}`);
	const sets = parseTeam(paste);
	return {
		team: shown(team), pilot, now: now.length >= MIN ? perf(now) : null, before: before.length >= MIN ? perf(before) : null,
		members: sets.map(s => { const m = Dex.megaFor(s.species, s.item), sp = m ?? Dex.species(s.species); return { species: s.species, mega: m?.name ?? null, item: s.item, ability: s.ability, nature: s.nature, types: sp?.types ?? [], moves: s.moves }; }),
		hardest: hardest(byTeam.get(team)), paste: exportTeam(sets),
	};
}).filter(r => r.now || r.before)
	.sort((a, b) => !!b.now - !!a.now || (b.now ?? b.before).rating - (a.now ?? a.before).rating);
const out = path.resolve(args.out ?? path.join(ROOT, 'site/ladder.json'));
fs.writeFileSync(out, JSON.stringify({ updated: played.reduce((a, g) => (g.date > a ? g.date : a), ''), version: NOW, games: played.length, rows }, null, 1) + '\n');
for (const r of rows) console.log(`${r.team} (${r.pilot}): ${r.now ? `now ${r.now.rating} ± ${r.now.se} ${r.now.w}-${r.now.l}` : ''}${r.before ? ` qualifier ${r.before.rating} ± ${r.before.se} ${r.before.w}-${r.before.l}` : ''}; hardest ${r.hardest.map(o => `${o.name} ${o.w}-${o.l}`).join('; ')}`);
