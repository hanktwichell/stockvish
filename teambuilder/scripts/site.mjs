#!/usr/bin/env node
// Builds site/index.html: the engine's Reg M-D team ratings as one self-contained web page.
// Reads results/tournament-pool.json, the team files, docs/TEAMS.md (real-world
// evidence for our teams), site/ladder.json (scripts/ladder-board.mjs) and site/changelog.json. Re-run after every tournament.
// `--artifact FILE` also writes a stand-alone copy for the claude.ai artifact.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTeamFile } from '../src/tournament.mjs';
import { exportTeam } from '../src/team.mjs';
import { Dex } from '../src/dex.mjs';
import { analyze } from '../src/rating.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/tournament-pool.json'), 'utf8'));
const S = Object.fromEntries(R.summary.map(s => [s.id, s]));
const A = Object.fromEntries(analyze(R, { threatsFile: path.join(ROOT, 'meta/threats.txt'), loadSets: f => loadTeamFile(path.join(ROOT, f)).sets }).teams.map(t => [t.id, t]));
const r1 = x => x == null ? null : +x.toFixed(1);

// Real-world evidence for our teams, from the ranking table in TEAMS.md.
const teamsMd = fs.readFileSync(path.join(ROOT, 'docs/TEAMS.md'), 'utf8');
const sectionFile = Object.fromEntries([...teamsMd.matchAll(/^## (\d+)\. .*?`teams\/([\w-]+)\.txt`/gm)].map(m => [m[1], m[2]]));
const evidence = {};
// Each row names its team file: | N | **Name** (`file-id`) | evidence | Engine | this simulator |.
// Rows without an id fall back to the section of the same number.
for (const m of teamsMd.matchAll(/^\| (\d+) \| \*\*(.+?)\*\*(?: \(`([\w-]+)`\))?[^|]*\| ([^|]+?) \|(.*)\|$/gm)) {
	const id = m[3] ?? sectionFile[m[1]];
	const rest = m[5].split(' | ').map(c => c.trim().replace(/\*/g, ''));
	if (id) evidence[id] = { rank: +m[1], text: m[4].replace(/\*/g, ''), engine: rest.length > 1 ? rest[0] : null };
}

const header = file => fs.readFileSync(file, 'utf8').split('\n').filter(l => l.startsWith('#')).map(l => l.replace(/^#\s*/, ''));
const member = s => {
	const mega = Dex.megaFor(s.species, s.item);
	const sp = mega ?? Dex.species(s.species);
	return { species: s.species, mega: mega ? mega.name : null, item: s.item, ability: s.ability, nature: s.nature, types: sp?.types ?? [], moves: s.moves };
};
const name = id => {
	const t = R.teams.find(x => x.id === id);
	return header(path.join(ROOT, t.file))[0];
};

// Our tournament pick: this file's paste stands in for the ladder team of the same six, whose spreads it improves.
const PICK = { row: 'Mega Salamence + Kingambit + Arcanine-Hisui', file: 'teams/salamence-kingambit-arcanine-spreads.txt', name: 'Mega Salamence / Kingambit / Arcanine-Hisui' };
const ids = R.teams.filter(t => !t.file.includes('ablation')).map(t => t.id);
const teams = ids.map(id => {
	const t = R.teams.find(x => x.id === id), f = path.join(ROOT, t.file);
	const lt = loadTeamFile(f), h = header(f), s = S[id];
	return {
		id, ours: t.group === 'ours', file: t.file, name: h[0], note: t.group === 'ours' ? h[1] ?? '' : '',
		realWR: lt.realWR, wr: s.simWR, ci: s.ci, pilots: s.pilots,
		worst: s.worst.map(([o, w]) => ({ name: name(o), wr: w })),
		evidence: evidence[id]?.text ?? null, engineText: evidence[id]?.engine ?? null, guideRank: evidence[id]?.rank ?? null,
		members: lt.sets.map(member), paste: exportTeam(lt.sets),
		vs: s.vs,
		// Strength of schedule (src/rating.mjs).
		sos: { bt: r1(A[id].bt), btRank: A[id].btRank, top: r1(A[id].vsTop), bottom: r1(A[id].vsBottom), weighted: r1(A[id].weighted),
			pilots: Object.fromEntries(Object.entries(A[id].pilots).map(([p, v]) => [p, { top: r1(v.top), rank: v.rank }])),
			opps: A[id].opps.map(o => ({ id: o.id, strength: r1(o.strength), wr: r1(o.wr), pilots: o.pilots.map(r1) })) },
	};
}).sort((a, b) => b.wr - a.wr);
teams.forEach((t, i) => t.rank = i + 1);
const short = id => id.replace(/^g\d+-/, '').split('-').map(w => w === 'tr' ? 'TR' : w[0].toUpperCase() + w.slice(1)).join(' ');
const gauntlet = ids.filter(id => /^g\d/.test(id)).map(id => ({ id, name: name(id), short: short(id) }));

const data = {
	updated: R.generated.slice(0, 10),
	games: R.totalGames, perPair: R.gamesPerPair, validation: R.validation,
	pilots: R.pilots,
	sosNote: (() => {
		const t = [...teams].sort((x, y) => y.sos.bt - x.sos.bt), a = t[0], b = t[1];
		return `${a.name} is #1 on the strength-adjusted rating (${a.sos.bt.toFixed(1)}% against the average list, next: ${b.name} at ${b.sos.bt.toFixed(1)}%). It wins ${a.sos.top.toFixed(1)}% against the strongest half of the gauntlet and ${a.sos.bottom.toFixed(1)}% against the weakest half.`;
	})(),
	// Average win rate of all rated teams under each pilot style (cells are coloured against it).
	field: Object.fromEntries(R.pilotNames.map(p => [p, +(teams.reduce((a, t) => a + t.pilots[p], 0) / teams.length).toFixed(1)])),
	teams, gauntlet,
	// Out-of-sample checks (scripts/holdout.mjs): every team against lists nothing was tuned on.
	holdouts: [['holdout', 'New online tournament lists'], ['holdout-official', 'Official Play! Pokémon event teams'], ['holdout-extra', 'More official top-16 and VR December Challenge teams']].map(([set, title]) => {
		const f = path.join(ROOT, `results/${set}.json`);
		if (!fs.existsSync(f)) return null;
		const H = JSON.parse(fs.readFileSync(f, 'utf8'));
		const lists = H.holdout.map(h => {
			const hd = header(path.join(ROOT, `meta/${set}`, h.id + '.txt'));
			return { id: h.id, name: hd[0], short: hd[0].split(' (')[0].split(' / ').slice(0, 2).join(' / '), source: (hd[1] ?? '').replace(/^Source: \S+( \(results: \S+\))?, /, '') };
		});
		const rows = H.rows.map(r => ({ id: r.id, ours: r.ours, name: teams.find(t => t.id === r.id)?.name ?? r.id, wr: r.wr, gauntlet: S[r.id]?.simWR ?? null, per: r.per }));
		const ours = rows.filter(r => r.ours), others = rows.filter(r => !r.ours);
		const mean = a => a.reduce((x, r) => x + r.wr, 0) / a.length;
		const top = rows.findIndex(r => !r.ours);
		const note = `Engine-built teams average ${mean(ours).toFixed(1)}% against these lists; the gauntlet lists average ${mean(others).toFixed(1)}%. ${top === ours.length ? `All ${ours.length} engine-built teams rank above every gauntlet list.` : `${top} engine-built team${top === 1 ? '' : 's'} rank above every gauntlet list.`} ${H.games} games per pairing per seed, seeds ${H.seeds.join(', ')}.`;
		return { set, title, lists, rows, note };
	}).filter(Boolean),
	// Meta forecast (scripts/forecast.mjs).
	forecast: (() => {
		const f = path.join(ROOT, 'results/forecast.json');
		if (!fs.existsSync(f)) return null;
		const F = JSON.parse(fs.readFileSync(f, 'utf8')), ev = F.events, bt = F.backtest;
		const p1 = x => +(100 * (x ?? 0)).toFixed(1);
		return {
			note: `Predicted from ${ev.length} tournaments (${ev[0].date} to ${ev.at(-1).date}, ${ev.reduce((a, e) => a + e.teams, 0).toLocaleString('en')} teams), grouping teams that share 3 or more Pokémon. Each archetype's share is averaged over recent events, recent ones weighted most, and nudged toward archetypes that win. Tested by predicting each past event from the ones before it, this beats "same as the last event" (log-likelihood per team ${bt.model.toFixed(2)} against ${bt.last.toFixed(2)}; guessing uniformly scores ${bt.uniform.toFixed(2)}). About ${p1(F.newMass)}% of the field is expected to be archetypes not seen yet.`,
			field: F.forecast.slice(0, 12).map(a => ({ name: a.name, predicted: p1(a.predicted), last: p1(a.last), fit: p1(a.fit) })),
			prepNote: `Each team's win rate against the archetypes above, weighted by their predicted share. Only archetypes we have simulation results for count: ${p1(F.prep[0]?.coverage)}% of the predicted field.`,
			prep: F.prep.filter(p => p.expected != null).map(p => ({ name: teams.find(t => t.id === p.id)?.name ?? p.id, expected: +p.expected.toFixed(1) })),
		};
	})(),
	// Second opinion: the Engine simulator (scripts/engine-xcheck.mjs).
	engine: (() => {
		const f = path.join(ROOT, 'results/engine-xcheck.json');
		if (!fs.existsSync(f)) return null;
		const X = JSON.parse(fs.readFileSync(f, 'utf8'));
		const nm = id => id === 'engine-S' ? 'Engine\'s ladder team (reference)' : teams.find(t => t.id === id)?.name ?? id;
		return {
			note: `The Engine is a separate simulator in this project, written to match Pokémon Showdown game for game, with its own search-based player. It played our teams against the same 17 gauntlet lists (${X.teams[0].games} games per team, about ±${Math.round(2 * X.teams[0].sd)} points). The two simulators agree only loosely: across ${X.agreement.cells} team-and-list pairs the correlation is ${X.agreement.pearson} and the average gap ${X.agreement.meanAbsDiff} points. As a referee, each simulator's rating of the 15 gauntlet lists with known tournament records was compared with how those lists actually did. The Engine tracks reality (correlation ${X.reality.engine.pearson}, rank ${X.reality.engine.spearman}); this page's simulator does not (${X.reality.js.pearson}, rank ${X.reality.js.spearman}). It makes several real top performers (Salamence / Arcanine, the Mega Floette lists, Mega Heatran Trick Room, Raichu / Regirock) look weak, because its AI pilots them poorly, and that inflates the teams tuned against them. Read the leaderboard with that in mind. The table below is the Engine's original round robin; rows marked \"earlier build\" are teams that have since changed, and the table above has them as they are now.`,
			rows: X.teams.map(t => ({ name: nm(t.id) + (t.stale ? ' — earlier build' : ''), ours: t.ours, engine: t.engine, js: t.js })),
		};
	})(),
	// Our current teams in the Engine against every list we have (scripts/engine-rate.mjs).
	engineNow: (() => {
		const f = path.join(ROOT, 'results/engine/ours-all47.json');
		if (!fs.existsSync(f)) return null;
		const E = JSON.parse(fs.readFileSync(f, 'utf8'));
		const sets = [['gauntlet', 'Gauntlet (17)'], ['holdout', 'Online M-D (8)'], ['holdout-official', 'Official top cuts (10)'], ['holdout-extra', 'Top 16s and Dec online (12)']];
		return {
			note: `All ${E.rows.length} of our teams as they are now, played by the Engine against every list in this project (${E.games} games per team, ${E.player} player, about ±${Math.round(2 * Math.max(...E.rows.map(r => r.sd)))} points overall; one run can swing by more). The Engine also checks every change: a swap found by this page's simulator is kept only if it beats the team without it on lists neither was tuned on. On Dec 20 that check undid two of this simulator's swaps on two teams: Specs Gholdengo in place of Primarina (Raichu) or Mega Raichu-Y (Kingambit), and Dragon Pulse over Draco Meteor. Both cost 4 to 23 points in the Engine. The same day it replaced the Sun team (39%) with Samuel Pereira's LAIC top-4 Raichu / Staraptor team (66%), the best of seven strong real lists it screened. A Trick Room screen then added two more real lists as published: Benny Vasquez's Las Vegas top-8 Delphox / Floette balance (59%) and Bruno Quiroga's Buenos Aires runner-up Charizard-Y / Aerodactyl (58%). On Dec 21 an Engine search built our best team with Mega Garchomp-Z as its only Mega. It wins 62% here, and 64.5% on 19 fresh December lists the search never saw. A second search let Garchomp-Z share the team with another Mega. It kept our Floette team's core and changed three things: Dragon Pulse on Garchomp-Z (here the Engine preferred it), Chople Berry on Incineroar, and Dragapult for Basculegion. That team wins 71.5% over 2350 games, our best, and 69.7% on the fresh lists.`,
			sets: sets.map(([, t]) => t),
			rows: E.rows.map(r => ({ name: teams.find(t => t.id === r.id)?.name ?? r.id, all: r.wr, per: sets.map(([k]) => r.bySet[k] ?? null) })),
		};
	})(),
	// Rated by real matches between people (scripts/match-model.py), with the teams built from them (scripts/match-teams.mjs).
	people: (() => {
		const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/matches/teams.json'), 'utf8')), ladder = JSON.parse(fs.readFileSync(path.join(ROOT, 'site/ladder.json'), 'utf8'));
		// The search rates its own teams too high: by how much, on events it had not seen (match-search.py --check).
		const seen = [...fs.readFileSync(path.join(ROOT, 'results/matches/search-check.md'), 'utf8').matchAll(/2 swaps \| ([\d.]+) \| ([\d.]+)/g)].map(m => m[1] - m[2]);
		const over = r1(seen.reduce((a, x) => a + x, 0) / seen.length), core = ['Basculegion', 'Sneasler', 'Incineroar', 'Kingambit'];
		const built = fs.readdirSync(path.join(ROOT, 'meta/match-teams')).filter(f => f.endsWith('.txt')).map(f => {
			const { sets } = loadTeamFile(path.join(ROOT, 'meta/match-teams', f)), r = P.rows.find(r => r.id === f.slice(0, -4));
			const members = sets.map(member), extra = members.filter(m => !m.mega && !core.includes(m.species)).map(m => m.species);
			return { name: [...members.filter(m => m.mega).map(m => m.mega.replace(/^(.+?)-(?:Eternal-)?Mega(-\w)?$/, 'Mega $1$2')).sort(), ...extra].join(' + '), built: true, wr: r1(r.wr - over), se: r.se, members, paste: exportTeam(sets) };
		});
		const mine = P.rows.map(r => [r, ladder.rows.find(t => t.team === r.id)]).filter(([, t]) => t).map(([r, t]) => ({ name: r.id, built: false, wr: r.wr, se: r.se, members: t.members, paste: t.paste }));
		const pick = mine.find(r => r.name === PICK.row), pickSets = loadTeamFile(path.join(ROOT, PICK.file)).sets;
		if (!pick) throw new Error(`no row for the tournament pick ${PICK.row}`);
		Object.assign(pick, { pick: true, members: pickSets.map(member), paste: exportTeam(pickSets) });
		const rows = [...built, ...mine].sort((a, b) => b.wr - a.wr);
		// Matchups of the best ones (scripts/match-prep.py): real matches plus what the simulator knows about each matchup.
		const pf = path.join(ROOT, 'results/matches/prep.json');
		if (fs.existsSync(pf)) {
			const G = JSON.parse(fs.readFileSync(pf, 'utf8')), mon = ([species, item]) => { const m = Dex.megaFor(species, item); return m ? m.name.replace(/^(.+?)-(?:Eternal-)?Mega(-\w)?$/, 'Mega $1$2') : species; };
			const lower = v => 100 / (1 + (100 / v - 1) * Math.exp(4 * over / 100)); // the same correction, in log odds
			for (const r of rows) {
				const g = Object.values(G.teams).find(g => g.six.join() === r.members.map(m => m.species).sort().join());
				if (!g) continue;
				const q = [...g.per].sort((a, b) => a.both - b.both).map(x => ({ name: G.opponents[x.id].map(mon).sort((a, b) => b.startsWith('Mega ') - a.startsWith('Mega ')).join(' / '), wr: Math.round(r.built ? lower(x.both) : x.both) }));
				r.prep = { hard: q.slice(0, 5), good: q.slice(-3).reverse(), watch: g.watch.filter(x => x[1] < 0).map(x => x[0]), easy: g.easy.filter(x => x[1] > 0).map(x => x[0]) };
			}
		}
		return { pick: PICK.name, matches: P.matches, events: P.events, over, rows: rows.filter((r, i) => rows.findIndex(x => x.name === r.name) === i) };
	})(),
	// Pages on how to play a team (scripts/guides.mjs): six Pokémon -> page
	guides: Object.fromEntries(fs.readdirSync(path.join(ROOT, 'guides/teams')).filter(f => f.endsWith('.txt')).sort().reverse().map(f => [loadTeamFile(path.join(ROOT, 'guides/teams', f)).sets.map(s => s.species).sort().join('/'), f.slice(0, -4).replace(/^\d+-/, '')])),
	ladder: JSON.parse(fs.readFileSync(path.join(ROOT, 'site/ladder.json'), 'utf8')),
	changelog: JSON.parse(fs.readFileSync(path.join(ROOT, 'site/changelog.json'), 'utf8')),
};
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const tpl = fs.readFileSync(path.join(ROOT, 'site/template.html'), 'utf8');
const page = tpl.replace('/*DATA*/null', () => json);
fs.writeFileSync(path.join(ROOT, 'site/index.html'), page);
// `--artifact FILE` also writes a copy that works away from the website: fonts
// inlined, the site header (links and logo) removed.
const at = process.argv.indexOf('--artifact');
if (at > 0) {
	const out = process.argv[at + 1];
	if (!out) throw new Error('--artifact needs a file name');
	const { guideViews } = await import('./guides.mjs'), views = guideViews();
	const alone = page
		.replace('</body>', () => `${views}\n</body>`)
		.replaceAll('href="guides/${g}.html"', 'href="#guide-${g}"')
		.replaceAll('href="guides/"', 'href="#guides"')
		.replace(/<header class="site-head"[\s\S]*?<\/header>\n?/, '')
		.replace(/^\$\('site-head'\)\.hidden.*\n/m, '')
		.replace(/url\("(\.\.\/[^"]+\.woff2)"\)/g, (_, f) => `url("data:font/woff2;base64,${fs.readFileSync(path.join(ROOT, 'site', f)).toString('base64')}")`);
	const left = alone.match(/(?:href|src)="\.\.\/[^"]*"|url\("\.\.[^"]*"|site-head'\)/);
	if (left) throw new Error(`the stand-alone page still points at the website: ${left[0]}`);
	fs.writeFileSync(out, alone);
}
console.log(`wrote site/index.html (${teams.length} teams, updated ${data.updated})`);
