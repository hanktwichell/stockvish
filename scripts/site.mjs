#!/usr/bin/env node
// Builds site/index.html: the engine's Reg M-D team ratings as one self-contained web page.
// Reads results/tournament-{search,heuristic}.json, the team files, docs/TEAMS.md (real-world
// evidence for our teams) and site/changelog.json. Re-run after every tournament.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTeamFile } from '../src/tournament.mjs';
import { exportTeam } from '../src/team.mjs';
import { Dex } from '../src/dex.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = Object.fromEntries(['search', 'heuristic'].map(a => [a, JSON.parse(fs.readFileSync(path.join(ROOT, `results/tournament-${a}.json`), 'utf8'))]));
const sum = a => Object.fromEntries(R[a].summary.map(s => [s.id, s]));
const S = { search: sum('search'), heuristic: sum('heuristic') };

// Real-world evidence for our teams, from the ranking table in TEAMS.md.
const teamsMd = fs.readFileSync(path.join(ROOT, 'docs/TEAMS.md'), 'utf8');
const sectionFile = Object.fromEntries([...teamsMd.matchAll(/^## (\d+)\. .*?`teams\/([\w-]+)\.txt`/gm)].map(m => [m[1], m[2]]));
const evidence = {};
for (const m of teamsMd.matchAll(/^\| (\d+) \| \*\*(.+?)\*\*.*?\| (.+?) \| (.+?) \|$/gm)) if (sectionFile[m[1]]) evidence[sectionFile[m[1]]] = { rank: +m[1], text: m[3].replace(/\*/g, '') };

const header = file => fs.readFileSync(file, 'utf8').split('\n').filter(l => l.startsWith('#')).map(l => l.replace(/^#\s*/, ''));
const member = s => {
	const mega = Dex.megaFor(s.species, s.item);
	const sp = mega ?? Dex.species(s.species);
	return { species: s.species, mega: mega ? mega.name : null, item: s.item, ability: s.ability, nature: s.nature, types: sp?.types ?? [], moves: s.moves };
};
const name = id => {
	const t = R.search.teams.find(x => x.id === id);
	return header(path.join(ROOT, t.file))[0];
};

const ids = R.search.teams.filter(t => !t.file.includes('ablation')).map(t => t.id);
const teams = ids.map(id => {
	const t = R.search.teams.find(x => x.id === id), f = path.join(ROOT, t.file);
	const lt = loadTeamFile(f), h = header(f);
	const look = S.search[id], greedy = S.heuristic[id];
	return {
		id, ours: t.group === 'ours', file: t.file, name: h[0], note: t.group === 'ours' ? h[1] ?? '' : '',
		realWR: lt.realWR, look: { wr: look.simWR, ci: look.ci }, greedy: { wr: greedy.simWR, ci: greedy.ci },
		avg: +((look.simWR + greedy.simWR) / 2).toFixed(1),
		worst: look.worst.map(([o, w]) => ({ name: name(o), wr: w, greedy: S.heuristic[id].vs[o] })),
		evidence: evidence[id]?.text ?? null, guideRank: evidence[id]?.rank ?? null,
		members: lt.sets.map(member), paste: exportTeam(lt.sets),
		vs: look.vs,
	};
}).sort((a, b) => b.avg - a.avg);
teams.forEach((t, i) => t.rank = i + 1);
const short = id => id.replace(/^g\d+-/, '').split('-').map(w => w === 'tr' ? 'TR' : w[0].toUpperCase() + w.slice(1)).join(' ');
const gauntlet = ids.filter(id => /^g\d/.test(id)).map(id => ({ id, name: name(id), short: short(id) }));

const data = {
	updated: R.search.generated.slice(0, 10),
	games: R.search.totalGames + R.heuristic.totalGames,
	perPair: { search: R.search.gamesPerPair, heuristic: R.heuristic.gamesPerPair },
	validation: { search: R.search.validation, heuristic: R.heuristic.validation },
	teams, gauntlet,
	changelog: JSON.parse(fs.readFileSync(path.join(ROOT, 'site/changelog.json'), 'utf8')),
};
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const tpl = fs.readFileSync(path.join(ROOT, 'site/template.html'), 'utf8');
fs.writeFileSync(path.join(ROOT, 'site/index.html'), tpl.replace('/*DATA*/null', () => json));
console.log(`wrote site/index.html (${teams.length} teams, updated ${data.updated})`);
