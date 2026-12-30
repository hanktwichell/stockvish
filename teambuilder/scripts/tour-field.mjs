#!/usr/bin/env node
// The tournament field: real top-8 lists standing for what tournaments are playing now, with a weight for each. The
// counterpart of meta/ladder-field, whose opponents are nearly all other bots.
//   node scripts/tour-field.mjs [--since 2026-12-14] [--lists 50] [--out meta/tour-field] [--skip meta/tour-field,...]
// Every team of the Reg M-D events since that date is grouped into archetypes (src/forecast.mjs: 3 or more shared
// Pokemon and a shared Mega). The most common archetypes are represented by their best-placed lists, one per 1.5% of
// the field (at most 5, each with a different six), which share the archetype's weight. Spreads are guesses:
// tournaments don't publish them. --skip leaves out every six of earlier fields (comma list), for a field nobody has used. Writes one paste per list and weights.json.
import fs from 'node:fs';
import path from 'node:path';
import * as F from '../src/forge.mjs';
import { loadEvents, assignArchetypes } from '../src/forecast.mjs';
import { toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const SINCE = args.since ?? '2026-12-14', N = +(args.lists ?? 50), OUT = path.resolve(ROOT, args.out ?? 'meta/tour-field');
const usage = F.loadUsage(path.join(ROOT, '../engine/data/usage.json'));
const all = loadEvents(path.join(ROOT, 'meta/events')), arch = assignArchetypes(all, { minShared: 3 });
const events = all.filter(e => e.regulation === 'M-D' && e.date >= SINCE);
const total = events.reduce((a, e) => a + e.teams.length, 0);
const share = new Map(), lists = new Map();
const sixOf = team => team.map(F.baseName).sort().join('/');
const used = new Set(args.skip ? args.skip.split(',').flatMap(d => fs.readdirSync(path.resolve(ROOT, d)).filter(f => f.endsWith('.txt')).map(f => path.resolve(ROOT, d, f))).map(f => fs.readFileSync(f, 'utf8').split('\n')[0].replace(/^# /, '').split(' / ').sort().join('/')) : []);
for (const e of events) {
	for (const t of e.teams) share.set(t.arch, (share.get(t.arch) ?? 0) + 1 / total);
	const f = path.join(ROOT, 'meta/events-sets', e.file);
	if (!fs.existsSync(f)) continue;
	for (const x of JSON.parse(fs.readFileSync(f, 'utf8')).teams) {
		const t = e.teams.find(t => t.place === x.place && t.record === x.record), team = t && F.listedTeam(usage, x.sets);
		if (!team || F.legal(team).length || used.has(sixOf(team))) continue;
		if (!lists.has(t.arch)) lists.set(t.arch, []);
		lists.get(t.arch).push({ team, score: x.place / e.players, from: `place ${x.place} of ${e.players}, ${x.record}, ${e.file.replace('.json', '')}`, six: sixOf(team) });
	}
}
const out = [];
for (const [a, w] of [...share].sort((x, y) => y[1] - x[1] || x[0] - y[0])) {
	const seen = new Set(), best = (lists.get(a) ?? []).sort((x, y) => x.score - y.score).filter(l => !seen.has(l.six) && seen.add(l.six)).slice(0, Math.min(5, Math.max(1, Math.round(w / 0.015)), N - out.length));
	for (const l of best) out.push({ ...l, w: w / best.length, name: arch[a].name });
	if (out.length >= N) break;
}
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) if (/^d\d\d-.*\.txt$/.test(f)) fs.unlinkSync(path.join(OUT, f));
const weights = {};
out.sort((x, y) => y.w - x.w).forEach((l, i) => {
	const id = `d${String(i + 1).padStart(2, '0')}-${[...l.team].map(F.baseName).sort().slice(0, 3).map(x => toID(x).slice(0, 8)).join('-')}`;
	weights[id] = +l.w.toFixed(5);
	fs.writeFileSync(path.join(OUT, `${id}.txt`), `# ${l.six.replace(/\//g, ' / ')}\n# ${l.from}. Archetype: ${l.name}. Spreads are guesses.\n\n${F.exportTeam(l.team)}`);
	console.log(id, (100 * l.w).toFixed(1) + '%', l.six);
});
const covered = +Object.values(weights).reduce((a, x) => a + x, 0).toFixed(3);
fs.writeFileSync(path.join(OUT, 'weights.json'), JSON.stringify({ since: SINCE, events: events.length, teams: total, covered, weights }, null, 1) + '\n');
console.log(`${out.length} lists, ${(100 * covered).toFixed(0)}% of ${total} teams at ${events.length} events since ${SINCE}`);
