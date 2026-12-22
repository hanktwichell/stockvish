// Writes the real top-cut teams with the best tournament records to meta/top-cuts/, as seeds for the forge.
//   node scripts/top-cuts.mjs [--top 50] [--out meta/top-cuts]
// Source: the `top` pastes in App's list file. Illegal teams and exact repeats are dropped, then teams are
// ordered by the sum of their members' record ratings (results/records/ratings.json).
import fs from 'node:fs';
import path from 'node:path';
import * as F from '../src/forge.mjs';
import { toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : process.argv[i + 1]; };
const N = +arg('top', 50), OUT = path.resolve(ROOT, arg('out', 'meta/top-cuts'));
const { top } = JSON.parse(fs.readFileSync(path.join(ROOT, '../app/src/data/lists/gen9championsvgc2026regmd.json'), 'utf8'));
const { ratings } = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/records/ratings.json'), 'utf8'));
const species = s => { const n = F.baseName(s); return /^(Floette|Basculegion|Indeedee)/.exec(n)?.[0] ?? n; };

const seen = new Set(), teams = [];
for (const [event, pastes] of Object.entries(top)) for (const [place, text] of Object.entries(pastes)) {
	const team = F.parseTeam(text), problems = F.legal(team);
	if (problems.length) { console.log('illegal:', event, place, problems.join('; ')); continue; }
	const hash = F.teamHash(team);
	if (seen.has(hash)) continue;
	seen.add(hash);
	const six = team.map(species);
	teams.push({ event, place, team, six, record: six.reduce((a, x) => a + (ratings[x]?.rating ?? 0), 0) });
}
teams.sort((a, b) => b.record - a.record);
fs.mkdirSync(OUT, { recursive: true });
teams.slice(0, N).forEach((t, i) => {
	const id = 't' + String(i + 1).padStart(2, '0') + '-' + t.six.slice(0, 3).map(x => toID(x).slice(0, 8)).join('-');
	fs.writeFileSync(path.join(OUT, id + '.txt'), `# ${t.event} place ${t.place}\n\n` + F.exportTeam(t.team));
	console.log(id, t.record.toFixed(2), t.event, t.place, t.six.join('/'));
});
console.log(teams.length, 'legal distinct teams');
