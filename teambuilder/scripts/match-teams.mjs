#!/usr/bin/env node
// Writes the sixes found by match-search.py as full team files. The model knows Pokemon and items only, so each set's
// ability, nature and moves are the ones people used most with that item, counting a team more the more of its other
// Pokemon it shares with ours, unless match-sets.py found a better one. Of the same six with other items, only the best stays.
// Tournaments don't publish stat points: each set gets the most used spread that fits.
//   node scripts/match-teams.mjs [--dir meta/match-teams]     reads DIR/search.json, writes DIR/mNN-*.txt
import fs from 'node:fs';
import path from 'node:path';
import * as F from '../src/forge.mjs';
import { toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const DIR = path.resolve(ROOT, args.dir ?? 'meta/match-teams'), MATCHES = path.join(ROOT, 'meta/matches');
const usage = F.loadUsage(path.join(ROOT, '../engine/data/usage.json'));
const people = fs.readdirSync(MATCHES).filter(f => f.endsWith('.json')).flatMap(f => JSON.parse(fs.readFileSync(path.join(MATCHES, f), 'utf8')).teams.map(t => t.slice(1).map(s => s.split(';'))));
const key = team => team.map(([s, i]) => `${s}@${i}`).sort().join('/');

for (const f of fs.readdirSync(DIR)) if (/^m\d\d-.*\.txt$/.test(f)) fs.unlinkSync(path.join(DIR, f));
const found = new Map();
for (const line of JSON.parse(fs.readFileSync(path.join(DIR, 'search.json'), 'utf8'))) {
	const last = line.at(-1), k = last.team.map(([s]) => s).sort().join('/');
	if (!found.has(k) || found.get(k).wr < last.wr) found.set(k, { ...last, start: line[0] });
}
const file = path.join(ROOT, 'results/matches/sets.json');
const better = new Map(fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')).filter(x => x.gain > 0).map(({ set }) => [`${set[0]}@${set[1]}`, set]) : []);
const RAIN = new Set(['Pelipper', 'Politoed']);
let n = 0;
for (const { team, wr, se, start } of [...found.values()].sort((a, b) => b.wr - a.wr)) {
	const names = new Set(team.map(([s]) => s)), sets = team.map(([species, item]) => {
		const votes = new Map();
		for (const t of people) {
			const s = t.find(x => x[0] === species && x[1] === item);
			if (!s || t.some(x => RAIN.has(x[0]) && !names.has(x[0]))) continue; // a rain team's sets need the rain
			const k = [s[2], s[3], s[4].split(',').sort().join(',')].join(';'), v = votes.get(k) ?? { w: 0, s };
			v.w += 3 ** (t.filter(x => names.has(x[0])).length - 1);
			votes.set(k, v);
		}
		const used = [...votes.values()].sort((a, b) => b.w - a.w)[0].s, ability = used[2]; // the ability is the team's business: weather, terrain
		const [, , , nature, moves] = better.get(`${species}@${item}`) ?? used;
		return { species, item, ability, nature, moves: [moves].flat().join(',').split(',') };
	});
	const full = F.listedTeam(usage, sets), problems = full ? F.legal(full) : ['no spread known for a set'];
	if (problems.length) { console.log('left out:', key(team), problems.join('; ')); continue; }
	const id = `m${String(++n).padStart(2, '0')}-${full.slice(0, 3).map(s => toID(F.baseName(s)).slice(0, 8)).join('-')}`;
	const brought = people.filter(t => t.length === 6 && t.every(x => names.has(x[0]))).length;
	fs.writeFileSync(path.join(DIR, `${id}.txt`), `# Built from real matches between people: ${wr} ± ${se}% expected against the tournament field (its own rating, so too high).\n# Started from: ${start.team.map(([s, i]) => `${s} (${i})`).join(', ')}, ${start.wr}%.\n# This exact six was brought ${brought} times. Spreads are guesses.\n\n${F.exportTeam(full)}`);
	console.log(id, wr, `brought ${brought}`, key(team));
}
