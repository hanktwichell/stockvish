#!/usr/bin/env node
// Our teams' results on the real ladder, for the top of the site page.
//   node scripts/ladder-board.mjs [--games ../ladder/games.json] [--versions ../ladder/versions.json] [--out site/ladder.json] [--rounds 100]
// --rounds N also prints every engine's rounds of N or more games since Dec 24.
// One row per team and pilot style. "Now" is the newest engine version (the rotation of the best combos), "before" is
// the qualifier (Dragonite v1.4, 100 games each). Versions are kept apart: they play differently (docs/FORGE.md).
// The rating is a performance rating: the one at which the expected wins against the opponents met equal the actual
// wins. ± is one standard error. The ladder's ratings as a whole drift (up about 100 points on Dec 25),
// so opponents' ratings are first put on the level of Dec 21 to 24: see `level`. The spread test that follows the rotation on Dragonite v1.5 (teams named "...; Tyranitar
// spreads", and everything from the version's `comboEnd` on) is left out: /ladder/ has its own table for it.
// Opponents are listed by team only, never by name. Teams with an engine's own spreads: meta/ladder-rounds.txt.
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
for (const f of [path.join(dir, 'showdown-teams.txt'), path.join(ROOT, 'meta/ladder-rounds.txt'), ...fs.readdirSync(path.join(dir, 'added')).filter(x => x.endsWith('.txt')).map(x => path.join(dir, 'added', x))]) {
	const parts = fs.readFileSync(f, 'utf8').split(/^=== \[[^\]]*\] (?:Stockvish\/)?(.*?) ===$/m).slice(1);
	for (let i = 0; i < parts.length; i += 2) pastes[parts[i]] = parts[i + 1];
}
const pasteName = n => n.replace('Recommended S', 'Team S');
const shown = n => (/ladder Snow/.test(n) ? 'Team S (Snow)' : n.replace(/ \((run\d+ built-\d+|Dragapult|Pereira|Taoka|MetaVGC Arena 6)\)$/, ''));

const expect = (o, r) => 1 / (1 + 10 ** ((o - r) / 400));

// How far the ladder's ratings stood above their level of Dec 21 to 24 in each 6 hours. All games since Dec 21 are fitted
// together: every engine and team has one strength, every 6 hours since Dec 25 one level, and a win depends on strength
// - (opponent's rating - level). What moves the level is therefore mostly Dragonite v1.5, which plays the same teams at
// all hours. A level may move by about STEP from one block to the next, so a thin block leans on its neighbours.
// (Until Dec 26 this compared the ratings of accounts met again. A weak bot meets those only on their bad days, which
// made the ladder look 130 points lower as soon as one started playing.)
const REF = ['2026-12-21T00', '2026-12-25T00'], STEP = 50, K = Math.LN10 / 400;
const blockOf = g => `${g.date.slice(0, 11)}${String(Math.floor(+g.date.slice(11, 13) / 6) * 6).padStart(2, '0')}`;
const group = (list, key) => { const m = new Map(); for (const x of list) { const k = key(x); if (!m.has(k)) m.set(k, []); m.get(k).push(x); } return m; };
function inverse(a) {
	const n = a.length, m = a.map((r, i) => [...r, ...r.map((_, j) => +(i === j))]);
	for (let i = 0; i < n; i++) {
		let p = i;
		for (let r = i + 1; r < n; r++) if (Math.abs(m[r][i]) > Math.abs(m[p][i])) p = r;
		[m[i], m[p]] = [m[p], m[i]];
		const d = m[i][i];
		for (let j = 0; j < 2 * n; j++) m[i][j] /= d;
		for (let r = 0; r < n; r++) if (r !== i && m[r][i]) { const f = m[r][i]; for (let j = i; j < 2 * n; j++) m[r][j] -= f * m[i][j]; }
	}
	return m.map(r => r.slice(n));
}
function level(games) {
	const use = games.filter(g => g.oppRating && g.date >= REF[0] && ['win', 'loss'].includes(g.result));
	const blocks = [...new Set(use.map(blockOf))].filter(b => b >= REF[1]).sort(), nb = blocks.length;
	const bots = [...new Set(use.map(g => `${g.version}|${g.team}`))], n = nb + bots.length;
	const bi = new Map(blocks.map((b, i) => [b, i])), ti = new Map(bots.map((t, i) => [t, nb + i]));
	const rows = use.map(g => ({ b: bi.get(blockOf(g)), t: ti.get(`${g.version}|${g.team}`), o: g.oppRating, w: +(g.result === 'win') }));
	const x = [...blocks.map(() => 0), ...bots.map(() => 1700)];
	// what the fit makes small; a step that doesn't lower it is halved (full steps can run off to infinity)
	const cost = x => rows.reduce((a, r) => { const z = K * (x[r.t] - r.o + (r.b === undefined ? 0 : x[r.b])); return a + Math.max(z, 0) + Math.log1p(Math.exp(-Math.abs(z))) - r.w * z; }, 0)
		+ x.reduce((a, v, i) => a + (i < nb ? ((v - (i ? x[i - 1] : 0)) / STEP) ** 2 : ((v - 1700) / 300) ** 2) / 2, 0);
	let cov, done = false;
	for (let it = 0; it < 100 && !done; it++) {
		const grad = Array(n).fill(0), hess = Array.from({ length: n }, () => Array(n).fill(0));
		for (const r of rows) {
			const p = 1 / (1 + Math.exp(-K * (x[r.t] - r.o + (r.b === undefined ? 0 : x[r.b])))), d = K * (r.w - p), h = K * K * p * (1 - p);
			grad[r.t] += d; hess[r.t][r.t] += h;
			if (r.b !== undefined) { grad[r.b] += d; hess[r.b][r.b] += h; hess[r.b][r.t] += h; hess[r.t][r.b] += h; }
		}
		// a level starts from the one before (the first from 0); a bot with few games is held loosely near 1700
		for (let i = 0; i < nb; i++) {
			const v = 1 / STEP ** 2, d = x[i] - (i ? x[i - 1] : 0);
			grad[i] -= v * d; hess[i][i] += v;
			if (i) { grad[i - 1] += v * d; hess[i - 1][i - 1] += v; hess[i][i - 1] -= v; hess[i - 1][i] -= v; }
		}
		for (let i = nb; i < n; i++) { grad[i] -= (x[i] - 1700) / 300 ** 2; hess[i][i] += 1 / 300 ** 2; }
		cov = inverse(hess);
		const move = cov.map(c => c.reduce((a, v, j) => a + v * grad[j], 0)), from = cost(x);
		let f = 1;
		while (f > 1e-6 && cost(x.map((v, i) => v + f * move[i])) > from + 1e-9) f /= 2;
		move.forEach((m, i) => { x[i] += f * m; });
		done = Math.max(...move.map(Math.abs)) < 0.01;
	}
	if (!done) throw new Error('the ladder level did not settle');
	const out = new Map([...new Set(games.map(blockOf))].sort().map(b => [b, { up: 0, se: 0 }]));
	blocks.forEach((b, i) => out.set(b, { up: x[i], se: Math.sqrt(cov[i][i]), i }));
	out.cov = cov;
	return out;
}
const LEVEL = level(raw.games);
function perf(games) {
	const w = games.filter(g => g.result === 'win').length, opp = games.map(g => g.oppRating - LEVEL.get(blockOf(g)).up);
	let lo = 0, hi = 4000;
	for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (opp.reduce((a, o) => a + expect(o, m), 0) < w) lo = m; else hi = m; }
	const info = opp.reduce((a, o) => { const p = expect(o, lo); return a + p * (1 - p); }, 0) * (Math.LN10 / 400) ** 2;
	const parts = [...group(games, blockOf)].map(([b, gs]) => [LEVEL.get(b).i, gs.length / games.length]).filter(([i]) => i !== undefined);
	const drift = parts.reduce((a, [i, f]) => a + parts.reduce((c, [j, h]) => c + f * h * LEVEL.cov[i][j], 0), 0);
	return { rating: Math.round(lo), se: Math.round(Math.sqrt(1 / info + drift)), w, l: games.length - w };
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

// Which of the opponents' Pokemon a team does better or worse against than our other teams do, in points of win rate, for
// the ratings at the time and beyond how good the team is in general. All engine versions from 1.4 on. Pulled toward zero
// for luck (SPREAD: how much these differences really vary) and shown from LEAST points: differences that size held in
// each team's later games (docs/TEAMS.md).
const SPREAD = 0.08, LEAST = 0.05, formes = m => m.replace(/^(Tatsugiri)-.*/, '$1');
const modern = raw.games.filter(g => !/^(1\.[0-3]|pilots)$/.test(ver(g)) && g.rating && g.oppRating && g.oppTeam?.length === 6);
const over = gs => gs.reduce((a, g) => a + (g.result === 'win') - expect(g.oppRating, g.rating), 0) / gs.length;
const withMon = new Map(), allOver = over(modern);
for (const g of modern) for (const m of new Set(g.oppTeam.map(formes))) { if (!withMon.has(m)) withMon.set(m, []); withMon.get(m).push(g); }
function foes(team) {
	const own = modern.filter(g => g.team === team);
	if (own.length < 100) return null;
	const base = over(own), out = [];
	for (const [mon, gs] of withMon) {
		const a = gs.filter(g => g.team === team), b = gs.filter(g => g.team !== team);
		if (a.length < 20 || b.length < 50) continue;
		const v = 0.24 / a.length + 0.24 / b.length, d = ((over(a) - base) - (over(b) - allOver)) * SPREAD ** 2 / (SPREAD ** 2 + v), w = a.filter(g => g.result === 'win').length;
		if (Math.abs(d) >= LEAST) out.push({ mon, w, l: a.length - w, pts: Math.round(100 * d) });
	}
	out.sort((x, y) => x.pts - y.pts);
	return { games: own.length, weak: out.filter(o => o.pts < 0).slice(0, 4), good: out.filter(o => o.pts > 0).reverse().slice(0, 4) };
}

const members = sets => sets.map(s => { const m = Dex.megaFor(s.species, s.item), sp = m ?? Dex.species(s.species); return { species: s.species, mega: m?.name ?? null, item: s.item, ability: s.ability, nature: s.nature, types: sp?.types ?? [], moves: s.moves }; });
const byTeam = by(played, g => g.team);
const rows = [...by(played, g => `${g.team}|${g.arm}`)].map(([k, gs]) => {
	const [team, pilot] = k.split('|'), now = gs.filter(g => ver(g) === NOW), before = gs.filter(g => ver(g) === BEFORE);
	const paste = pastes[pasteName(team)];
	if (!paste) throw new Error(`no paste for ladder team ${team}`);
	const sets = parseTeam(paste);
	return {
		team: shown(team), pilot, now: now.length >= MIN ? perf(now) : null, before: before.length >= MIN ? perf(before) : null,
		members: members(sets),
		hardest: hardest(byTeam.get(team)), foes: foes(team), paste: exportTeam(sets),
	};
}).filter(r => r.now || r.before)
	.sort((a, b) => !!b.now - !!a.now || (b.now ?? b.before).rating - (a.now ?? a.before).rating);

// teams on trial since the rotation: every game of that team on that version, whatever the pilot style. A team with
// too few games for a rating shows its simulator result ([file in results/engine, id] there) instead.
const ENOUGH = 20; // no rating before this many games
const TRIALS = [
	{ team: 'Team S + Basculegion + Regidrago; Dragonite members', version: '1.9', name: 'Team S (Snow) with Basculegion and Regidrago', plan: 250 },
	{ team: 'The Martyrs + Staraptor + Regidrago; Dragonite members', version: '1.9', name: 'The Martyrs with Staraptor and Regidrago', plan: 250 },
	{ team: 'Team A Fake Out (forge)', version: '1.8', name: 'Team A with Fake Out', plan: 250 },
	{ team: 'Team S (ladder Snow); Tyranitar spreads', version: 'tyranitar-1.9', name: 'Team S (Snow) with Tyranitar’s spreads', plan: 250 },
	{ team: 'Team S (ladder Snow); Dragonite spreads', version: '1.8', name: 'Team S (Snow) with Dragonite’s spreads', plan: 250 },
	{ team: 'Mega Salamence + Kingambit + Arcanine-Hisui; Tyranitar spreads', version: 'tyranitar-1.8', name: 'Mega Salamence + Kingambit + Arcanine-Hisui (our tournament pick)', plan: 250 },
	{ team: 'Recommended S (ladder Snow)', version: '1.8', name: 'Team S (Snow)', plan: 250 },
	{ team: 'Team A (run5 built-02)', version: '1.8', name: 'Team A', plan: 250 },
	{ team: 'Team A Fake Out (forge)', version: '1.7', name: 'Team A with Fake Out', ended: 'Ended early for v1.8' },
	{ team: 'Team A (run5 built-02)', version: '1.7', name: 'Team A', plan: 250 },
	{ team: 'Mega Raichu-Y + Mega Salamence + Basculegion (match-built)', version: '1.5', name: 'Mega Raichu-Y + Mega Salamence + Basculegion', styles: true },
	{ team: 'Rain: Mega Golisopod + Mega Raichu-X + Archaludon', version: '1.5', styles: true, plan: 180, name: 'Rain', sim: ['weather-strong', 'rain-archalud-basculeg-farigira'] },
	{ team: 'Dual weather: Mega Charizard-Y + Pelipper + Archaludon', version: '1.5', styles: true, plan: 180, name: 'Dual weather', sim: ['weather-strong', 'dual-pelipper-garchomp'] },
	{ team: 'Charizard sun: Mega Charizard-Y + Mega Metagross', version: '1.5', styles: true, plan: 180, name: 'Charizard sun', sim: ['weather-strong', 'zard-metagross-ladder'] },
	{ team: 'Torkoal sun: Mega Delphox + Mega Staraptor', version: '1.5', styles: true, plan: 180, name: 'Torkoal sun', sim: ['weather-strong', 'tork-delphox-farigira-kingambi'] },
];
const trials = TRIALS.map(t => {
	const gs = raw.games.filter(g => g.team === t.team && g.oppRating && ver(g) === t.version);
	const paste = pastes[pasteName(t.team)];
	if (!paste) throw new Error(`no paste for trial team ${t.team}`);
	const simOf = id => JSON.parse(fs.readFileSync(path.join(ROOT, `results/engine/${t.sim[0]}.json`), 'utf8')).rows.find(r => r.id === id);
	const s = t.sim && gs.length < ENOUGH ? simOf(t.sim[1]) : null;
	return {
		team: t.name, version: t.version.replace(/^\D+-/, ''), engine: /^tyranitar/.test(t.version) ? 'Tyranitar' : 'Dragonite', styles: !!t.styles, plan: t.plan ?? null, ended: t.ended ?? null, w: gs.filter(g => g.result === 'win').length, l: gs.filter(g => g.result !== 'win').length, now: gs.length >= ENOUGH ? perf(gs) : null,
		sim: s && { wr: s.wr, se: s.sd, base: simOf('team-a').wr },
		foes: foes(t.team), members: members(parseTeam(paste)), paste: exportTeam(parseTeam(paste)),
	};
}).filter(t => t.w + t.l).sort((a, b) => (b.now?.rating ?? 0) - (a.now?.rating ?? 0));
for (const t of trials) console.log(`trial ${t.team} v${t.version}: ${t.now ? `${t.now.rating} ± ${t.now.se} ${t.now.w}-${t.now.l}` : `${t.w}-${t.l}, simulator ${t.sim?.wr}`}`);
const out = path.resolve(args.out ?? path.join(ROOT, 'site/ladder.json'));
const drift = [...LEVEL].at(-1);
console.log(`ladder level: ${[...LEVEL].filter(([, v]) => v.up).map(([b, v]) => `${b} ${Math.round(v.up)} ± ${Math.round(v.se)}`).join(', ')}`);
fs.writeFileSync(out, JSON.stringify({ drift: { up: Math.round(drift[1].up), at: drift[0] }, updated: played.reduce((a, g) => (g.date > a ? g.date : a), ''), version: NOW, games: played.length, rows, trialsTo: raw.games.reduce((a, g) => (g.date > a ? g.date : a), ''), trials }, null, 1) + '\n');
for (const r of rows) console.log(`${r.team} (${r.pilot}): ${r.now ? `now ${r.now.rating} ± ${r.now.se} ${r.now.w}-${r.now.l}` : ''}${r.before ? ` qualifier ${r.before.rating} ± ${r.before.se} ${r.before.w}-${r.before.l}` : ''}; hardest ${r.hardest.map(o => `${o.name} ${o.w}-${o.l}`).join('; ')}`);
if (args.rounds) for (const [k, gs] of [...by(raw.games.filter(g => g.oppRating && g.team && g.date >= '2026-12-24' && ver(g) !== '1.5'), g => `${ver(g)} | ${g.team}`)].filter(([, gs]) => gs.length >= +args.rounds).sort((a, b) => perf(b[1]).rating - perf(a[1]).rating)) {
	const p = perf(gs), days = gs.map(g => g.date.slice(5, 13)).sort();
	console.log(`round ${k}: ${p.rating} ± ${p.se} ${p.w}-${p.l}, ${days[0]} to ${days.at(-1)}`);
}
