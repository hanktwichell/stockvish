#!/usr/bin/env node
// Tournament prep: forecast the archetype mix at the next tournament from recent ones, then rate
// our teams against the predicted field.
//
//   node scripts/forecast.mjs [--events meta/events] [--regs M-C,M-D] [--kind official|online]
//                             [--min-shared 4] [--top 15] [--simulate 0]
//
// See src/forecast.mjs for the model. Steps:
//   1. group every team of every event into archetypes;
//   2. backtest: predict each event from the earlier ones, grid-search the model's settings on
//      the mean log-likelihood per team, and compare with "same as last event" and "uniform";
//   3. predict the next event from all of them with the best settings;
//   4. prep: each of our teams' expected win rate against the predicted field, using the
//      engine's results against a full-set list of each archetype (the gauntlet and holdout
//      lists; with --simulate N, archetypes we have a list for but no results against are played
//      N games per seed on seeds 1-3).
// Results: results/forecast.json and results/forecast.md.
import fs from 'node:fs';
import path from 'node:path';
import { loadEvents, assignArchetypes, eventStats, predict, fit, backtest, matchArchetype } from '../src/forecast.mjs';
import { loadTeamFile, playPairs } from '../src/tournament.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const DIR = path.join(ROOT, args.events ?? 'meta/events');
const MIN = +(args['min-shared'] ?? 4), TOP = +(args.top ?? 15), SIM = +(args.simulate ?? 0);
let events = loadEvents(DIR);
if (args.regs) { const r = args.regs.split(','); events = events.filter(e => r.includes(e.regulation)); }
if (args.kind) events = events.filter(e => e.kind === args.kind);
if (events.length < 3) throw new Error(`need at least 3 events, have ${events.length}`);

const arch = assignArchetypes(events, { minShared: MIN });
const stats = eventStats(events, arch.length);
const best = fit(stats, arch);
const P = best.p;
const next = predict(stats, arch.length, P);
const last = stats[stats.length - 1];
const pct = x => (100 * x).toFixed(1);

// Full-set lists we have, matched to archetypes.
const listDirs = ['meta/gauntlet', 'meta/holdout', 'meta/holdout-official', 'meta/holdout-extra'].filter(d => fs.existsSync(path.join(ROOT, d)));
const lists = listDirs.flatMap(d => fs.readdirSync(path.join(ROOT, d)).filter(f => f.endsWith('.txt')).map(f => ({ id: f.replace('.txt', ''), dir: d, ...loadTeamFile(path.join(ROOT, d, f)) })));
const repList = new Map();
for (const l of lists) {
	const a = matchArchetype(arch, l.sets.map(s => s.species), { minShared: MIN });
	if (a && !repList.has(a.id)) repList.set(a.id, l);
}

// Our teams' results against those lists: main tournament (gauntlet) and holdout runs.
const ours = fs.readdirSync(path.join(ROOT, 'teams')).filter(f => f.endsWith('.txt')).map(f => ({ id: f.replace('.txt', ''), ...loadTeamFile(path.join(ROOT, 'teams', f)) }));
const wr = new Map(ours.map(o => [o.id, new Map()]));
const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/tournament-pool.json'), 'utf8'));
for (const s of R.summary) if (wr.has(s.id)) for (const [o, v] of Object.entries(s.vs || {})) wr.get(s.id).set(o, v);
for (const f of fs.readdirSync(path.join(ROOT, 'results')).filter(f => /^holdout.*\.json$/.test(f))) {
	const H = JSON.parse(fs.readFileSync(path.join(ROOT, 'results', f), 'utf8'));
	for (const r of H.rows) if (wr.has(r.id)) for (const [o, v] of Object.entries(r.per)) wr.get(r.id).set(o, v);
}
if (SIM) {
	const need = [...repList.values()].filter(l => ours.some(o => !wr.get(o.id).has(l.id)));
	if (need.length) {
		const teams = [...ours, ...need], pairs = [];
		for (let i = 0; i < ours.length; i++) for (let j = ours.length; j < teams.length; j++) pairs.push([i, j]);
		const acc = new Map();
		for (const seed of [1, 2, 3]) for (const r of (await playPairs(teams, pairs, SIM, { seed, ai: 'pool' })).values()) {
			const k = `${r.i}|${r.j}`, a = acc.get(k) ?? { w: 0, n: 0 }; a.w += r.wins[0] + r.ties / 2; a.n += r.games; acc.set(k, a);
		}
		for (const [k, a] of acc) { const [i, j] = k.split('|').map(Number); wr.get(teams[i].id).set(teams[j].id, 100 * a.w / a.n); }
	}
}
const prep = ours.map(o => {
	let m = 0, s = 0;
	for (const [aid, l] of repList) { const v = wr.get(o.id).get(l.id); if (v == null) continue; m += next.pred[aid]; s += next.pred[aid] * v; }
	return { id: o.id, expected: m ? s / m : null, coverage: m };
}).sort((a, b) => (b.expected ?? 0) - (a.expected ?? 0));

const order = arch.map(a => a.id).sort((x, y) => next.pred[y] - next.pred[x]);
const out = {
	generated: new Date().toISOString(), events: events.map(e => ({ date: e.date, name: e.name, regulation: e.regulation, kind: e.kind, teams: e.teams.length })),
	params: P, backtest: best.r,
	forecast: order.slice(0, 40).map(id => ({ id, name: arch[id].name, rep: arch[id].rep, megas: arch[id].megas, predicted: next.pred[id], last: last.share[id], base: next.base[id], fit: next.fit[id], list: repList.get(id)?.id ?? null })),
	newMass: next.newMass, prep,
};
fs.writeFileSync(path.join(ROOT, 'results/forecast.json'), JSON.stringify(out, null, 1) + '\n');

const md = ['# Meta forecast and tournament prep', '',
	`From ${events.length} events (${events[0].date} to ${last.date}; ${events.reduce((a, e) => a + e.teams.length, 0)} teams, ${arch.length} archetypes at ${MIN}+ shared Pokémon). Model: replicator dynamics on archetype shares (src/forecast.mjs).`, '',
	'## Backtest', '',
	`Each event predicted from the ones before it; mean log-likelihood per team (higher is better). Chosen settings: half-life ${P.halfLife} events, eta ${P.eta}, momentum ${P.mu}, new-archetype mass ${P.newMass}.`, '',
	'| Date | Event | Model | Same as last event | Uniform |', '|---|---|---|---|---|',
	...best.r.rows.map(r => `| ${r.date} | ${r.name} | ${r.model.toFixed(2)} | ${r.last.toFixed(2)} | ${r.uniform.toFixed(2)} |`),
	`| | **Mean** | **${best.r.model.toFixed(2)}** | ${best.r.last.toFixed(2)} | ${best.r.uniform.toFixed(2)} |`, '',
	'## Predicted field at the next event', '',
	`New archetypes not seen yet: ${pct(next.newMass)}%.`, '',
	'| Archetype | Predicted | Last event | Decayed average | Win rate | Full-set list |', '|---|---|---|---|---|---|',
	...order.slice(0, TOP).map(id => `| ${arch[id].name} | ${pct(next.pred[id])} | ${pct(last.share[id])} | ${pct(next.base[id])} | ${pct(next.fit[id])} | ${repList.get(id)?.id ?? '—'} |`), '',
	'## Prep: our teams against the predicted field', '',
	'Expected win rate against the predicted field, over the archetypes we have engine results for ("coverage" is their share of the predicted field).', '',
	'| Team | Expected win rate | Coverage |', '|---|---|---|',
	...prep.map(p => `| ${p.id} | ${p.expected == null ? '—' : p.expected.toFixed(1)} | ${pct(p.coverage)}% |`), ''];
fs.writeFileSync(path.join(ROOT, 'results/forecast.md'), md.join('\n'));
console.log(md.join('\n'));
