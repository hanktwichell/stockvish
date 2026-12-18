#!/usr/bin/env node
// Builds site/index.html: the engine's Reg M-D team ratings as one self-contained web page.
// Reads results/tournament-pool.json, the team files, docs/TEAMS.md (real-world
// evidence for our teams) and site/changelog.json. Re-run after every tournament.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadTeamFile } from '../src/tournament.mjs';
import { exportTeam } from '../src/team.mjs';
import { Dex } from '../src/dex.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/tournament-pool.json'), 'utf8'));
const S = Object.fromEntries(R.summary.map(s => [s.id, s]));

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
	const t = R.teams.find(x => x.id === id);
	return header(path.join(ROOT, t.file))[0];
};

const ids = R.teams.filter(t => !t.file.includes('ablation')).map(t => t.id);
const teams = ids.map(id => {
	const t = R.teams.find(x => x.id === id), f = path.join(ROOT, t.file);
	const lt = loadTeamFile(f), h = header(f), s = S[id];
	return {
		id, ours: t.group === 'ours', file: t.file, name: h[0], note: t.group === 'ours' ? h[1] ?? '' : '',
		realWR: lt.realWR, wr: s.simWR, ci: s.ci, pilots: s.pilots,
		worst: s.worst.map(([o, w]) => ({ name: name(o), wr: w })),
		evidence: evidence[id]?.text ?? null, guideRank: evidence[id]?.rank ?? null,
		members: lt.sets.map(member), paste: exportTeam(lt.sets),
		vs: s.vs,
	};
}).sort((a, b) => b.wr - a.wr);
teams.forEach((t, i) => t.rank = i + 1);
const short = id => id.replace(/^g\d+-/, '').split('-').map(w => w === 'tr' ? 'TR' : w[0].toUpperCase() + w.slice(1)).join(' ');
const gauntlet = ids.filter(id => /^g\d/.test(id)).map(id => ({ id, name: name(id), short: short(id) }));

const data = {
	updated: R.generated.slice(0, 10),
	games: R.totalGames, perPair: R.gamesPerPair, validation: R.validation,
	pilots: R.pilots,
	// Average win rate of all rated teams under each pilot style (cells are coloured against it).
	field: Object.fromEntries(R.pilotNames.map(p => [p, +(teams.reduce((a, t) => a + t.pilots[p], 0) / teams.length).toFixed(1)])),
	teams, gauntlet,
	changelog: JSON.parse(fs.readFileSync(path.join(ROOT, 'site/changelog.json'), 'utf8')),
};
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const tpl = fs.readFileSync(path.join(ROOT, 'site/template.html'), 'utf8');
fs.writeFileSync(path.join(ROOT, 'site/index.html'), tpl.replace('/*DATA*/null', () => json));
console.log(`wrote site/index.html (${teams.length} teams, updated ${data.updated})`);
