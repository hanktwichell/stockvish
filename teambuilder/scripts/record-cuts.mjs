#!/usr/bin/env node
// Real teams to test next, by results rather than by simulator: the sixes with the best Reg M-D records in meta/events,
// and the winners of the big events, each as its best-placed published list (meta/events-sets, from collect-events.mjs).
//   node scripts/record-cuts.mjs [--top 16] [--winners 100] [--skip meta/top-cuts,...] [--out meta/record-cuts]
// A six's record is pulled toward 50% as if it had 12 more wins and 12 more losses, and it needs 3 different players.
// Tournaments don't publish stat points: each set gets the most used spread that fits its attacks and nature.
import fs from 'node:fs';
import path from 'node:path';
import * as F from '../src/forge.mjs';
import { Dex, toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const TOP = +(args.top ?? 16), BIG = +(args.winners ?? 100), OUT = path.resolve(ROOT, args.out ?? 'meta/record-cuts');
const usage = F.loadUsage(path.join(ROOT, '../engine/data/usage.json'));
const base = n => /^(Floette|Basculegion|Indeedee)/.exec(n)?.[0] ?? n;
const key = names => names.map(base).sort().join('/');
const json = (dir, f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'meta', dir, f), 'utf8'));

// some lists show the Mega's ability: use the species' most used one instead
const ability = s => { const ok = Object.values(Dex.species(s.species).abilities); return ok.includes(s.ability) ? s.ability : (usage[s.species]?.abilities ?? []).map(([a]) => Dex.ability(a)?.name).find(a => ok.includes(a)) ?? ok[0]; };
const six = new Map(), size = {};
for (const f of fs.readdirSync(path.join(ROOT, 'meta/events')).filter(f => f.endsWith('.json'))) {
	const e = json('events', f);
	size[f] = e.players;
	if (e.regulation !== 'M-D') continue;
	for (const t of e.teams) {
		const [w, l] = (t.record ?? '').split('-').map(Number);
		if (!(w + l > 0) || t.pokemon.length !== 6) continue;
		const k = key(t.pokemon), r = six.get(k) ?? { w: 0, l: 0, n: 0, players: new Set() };
		r.w += w; r.l += l; r.n++; r.players.add(t.player);
		six.set(k, r);
	}
}
// the best list of each six: the best share of the field beaten
const lists = new Map(), winners = new Set();
for (const f of fs.readdirSync(path.join(ROOT, 'meta/events-sets')).filter(f => f.endsWith('.json'))) for (const t of json('events-sets', f).teams) {
	const k = key(t.sets.map(s => s.species)), score = t.place / size[f];
	if (!lists.has(k) || score < lists.get(k).score) lists.set(k, { score, f, t });
	if (t.place === 1 && size[f] >= BIG) winners.add(k);
}
const skip = new Set((args.skip ?? 'meta/top-cuts').split(',').filter(Boolean).flatMap(d => { const p = path.resolve(ROOT, d); return fs.existsSync(p) ? fs.readdirSync(p).filter(f => f.endsWith('.txt')).map(f => key(F.parseTeam(fs.readFileSync(path.join(p, f), 'utf8')).map(F.baseName))) : []; }));
const rate = r => (r.w + 12) / (r.w + r.l + 24);
const ranked = [...six].filter(([k, r]) => lists.has(k) && !skip.has(k) && r.players.size >= 3).sort((a, b) => rate(b[1]) - rate(a[1])).slice(0, TOP).map(([k]) => k);
const pick = [...new Set([...ranked, ...[...winners].filter(k => !skip.has(k))])].sort((a, b) => rate(six.get(b)) - rate(six.get(a)));

fs.mkdirSync(OUT, { recursive: true });
let n = 0;
for (const k of pick) {
	const { f, t } = lists.get(k), r = six.get(k);
	const team = t.sets.map(s => F.withSpread(usage, s.species, { ...s, ability: ability(s) })), problems = team.every(Boolean) ? F.legal(team) : ['no spread known for a set'];
	if (problems.length) { console.log('left out:', k, problems.join('; ')); continue; }
	const id = `c${String(++n).padStart(2, '0')}-${team.slice(0, 3).map(s => toID(F.baseName(s)).slice(0, 8)).join('-')}`;
	fs.writeFileSync(path.join(OUT, `${id}.txt`), `# ${k.replace(/\//g, ' / ')}\n# This list: place ${t.place} of ${size[f]}, ${t.record}, ${f.replace('.json', '')}. This six in Reg M-D: ${r.w}-${r.l} over ${r.n} entries by ${r.players.size} players. Spreads are guesses.\n\n${F.exportTeam(team)}`);
	console.log(id, `${r.w}-${r.l}`, `${r.players.size} players`, winners.has(k) ? 'WINNER' : '', `place ${t.place}/${size[f]}`, k);
}
