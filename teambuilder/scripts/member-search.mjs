#!/usr/bin/env node
// Member search by simulation: which Pokémon should a team run in its open slots?
//
//   node scripts/member-search.mjs --team gardevoir-trickroom --keep Gardevoir,Indeedee-F [--filter tr]
//        [--screen-games 36] [--screen-seeds 1] [--top 8] [--confirm-games 72] [--confirm-seeds 2,3]
//
// Candidates: every set in the gauntlet lists, our teams and meta/sets-extra.txt. Every legal
// single swap of a non-kept slot (Species and Item Clause respected) is screened against the
// strongest half of the gauntlet (by the Bradley-Terry rating of the last pool tournament,
// results/tournament-pool.json) under the six-pilot pool. The `--top` best swaps, plus up to six
// pairs of the best twelve that change different slots, are then replayed against
// all 17 lists on new seeds. The screen uses a lighter preparation (one game per pick pair);
// the confirmation uses the full one. Each team variant gets its own matchup preparation, as in a
// tournament, so preparation noise (a few points per seed) is part of the screen: trust the
// confirmation, and only margins well above it.
// Results: results/members/<team>.json and .md.
import fs from 'node:fs';
import path from 'node:path';
import { loadTeamFile, playPairs } from '../src/tournament.mjs';
import { validateTeam, exportSet } from '../src/team.mjs';
import { analyze } from '../src/rating.mjs';
import { Dex, NATURES, toID } from '../src/dex.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const teamId = args.team, keep = (args.keep ?? '').split(',').filter(Boolean);
const SG = +(args['screen-games'] ?? 36), SS = (args['screen-seeds'] ?? '1').split(',').map(Number);
const CG = +(args['confirm-games'] ?? 72), CS = (args['confirm-seeds'] ?? '2,3').split(',').map(Number);
const TOP = +(args.top ?? 8);
// --base: start from another team file (default teams/<team>.txt); results are still named <team>.
const base = loadTeamFile(args.base ?? path.join(ROOT, 'teams', `${teamId}.txt`)).sets;

const R = JSON.parse(fs.readFileSync(path.join(ROOT, 'results/tournament-pool.json'), 'utf8'));
const A = analyze(R, { threatsFile: path.join(ROOT, 'meta/threats.txt'), loadSets: f => loadTeamFile(path.join(ROOT, f)).sets });
const byStrength = A.gauntletByStrength.map(g => g.id);
const STRONG = new Set(byStrength.slice(0, Math.floor(byStrength.length / 2)));
const gauntlet = fs.readdirSync(path.join(ROOT, 'meta/gauntlet')).sort().map(f => ({ id: f.replace('.txt', ''), sets: loadTeamFile(path.join(ROOT, 'meta/gauntlet', f)).sets }));
const strong = gauntlet.filter(g => STRONG.has(g.id));
// --holdout a,b: also screen and confirm against these list sets (meta/<set>/), and rank by the
// combined win rate, so a team can't be tuned to the gauntlet alone.
const extra = (args.holdout ?? '').split(',').filter(Boolean).flatMap(d => fs.readdirSync(path.join(ROOT, 'meta', d)).filter(f => f.endsWith('.txt')).sort().map(f => ({ id: f.replace('.txt', ''), sets: loadTeamFile(path.join(ROOT, 'meta', d, f)).sets })));
const screenOpps = [...strong, ...extra], confirmOpps = [...gauntlet, ...extra];
const metric = v => extra.length ? v.both : v.strong;

// Candidate sets, de-duplicated, with where they came from.
const pool = [], seen = new Set();
const add = (sets, src) => { for (const s of sets) { const k = JSON.stringify([s.species, s.item, s.ability, s.nature, s.sps, [...s.moves].sort()]); if (!seen.has(k)) { seen.add(k); pool.push({ set: s, src }); } } };
for (const g of [...gauntlet, ...extra]) add(g.sets, g.id);
for (const f of fs.readdirSync(path.join(ROOT, 'teams')).filter(f => f.endsWith('.txt'))) add(loadTeamFile(path.join(ROOT, 'teams', f)).sets, f.replace('.txt', ''));
add(loadTeamFile(path.join(ROOT, 'meta/sets-extra.txt')).sets, 'sets-extra');
const baseSp = s => s.species.split('-')[0];
// --filter tr: for Trick Room teams, only slow sets (minus-Speed nature or base Speed ≤ 65) and support.
const SUPPORT = new Set(['Trick Room', 'Follow Me', 'Rage Powder', 'Fake Out', 'Wide Guard', 'Helping Hand', 'Ally Switch']);
const fits = s => args.filter !== 'tr' || NATURES[toID(s.nature)]?.minus === 'spe' || (Dex.species(s.species)?.baseStats.spe ?? 999) <= 65 || s.moves.some(m => SUPPORT.has(m));
const tag = (slot, c) => `${base[slot].species} → ${c.set.species} @ ${c.set.item} (${c.src})`;

const setKey = s => JSON.stringify([s.species, s.item, s.ability, s.nature, s.sps, [...s.moves].sort()]);
const singles = [];
for (const [i, s] of base.entries()) {
	if (keep.includes(s.species)) continue;
	for (const c of pool) {
		if (!fits(c.set)) continue;
		if (base.some((b, j) => j !== i && baseSp(b) === baseSp(c.set))) continue;
		if (setKey(c.set) === setKey(s)) continue; // the same set: a no-op swap
		const sets = base.map((b, j) => j === i ? c.set : b);
		if (validateTeam(sets).length) continue;
		singles.push({ name: tag(i, c), swaps: [[i, c]], sets });
	}
}

async function score(variants, opps, games, seeds, prepOptions = {}) {
	for (const v of variants) {
		const acc = {};
		for (const seed of seeds) {
			const teams = [{ id: 'v', sets: v.sets }, ...opps];
			const res = await playPairs(teams, opps.map((_, j) => [0, j + 1]), games, { seed, ai: 'pool', prepOptions });
			for (const r of res.values()) { const id = teams[r.j].id; acc[id] ??= [0, 0]; acc[id][0] += r.wins[0] + r.ties / 2; acc[id][1] += r.games; }
		}
		const wr = ids => { let w = 0, n = 0; for (const id of ids) if (acc[id]) { w += acc[id][0]; n += acc[id][1]; } return n ? 100 * w / n : null; };
		v.per = Object.fromEntries(Object.entries(acc).map(([id, [w, n]]) => [id, +(100 * w / n).toFixed(1)]));
		v.strong = wr([...STRONG]); v.weak = wr(gauntlet.filter(g => !STRONG.has(g.id)).map(g => g.id)); v.all = wr(gauntlet.map(g => g.id));
		v.hold = extra.length ? wr(extra.map(g => g.id)) : null; v.both = wr(opps.map(g => g.id));
		process.stderr.write(`  ${v.name.padEnd(70)} strong ${v.strong.toFixed(1)}${v.weak != null ? `  weak ${v.weak.toFixed(1)}` : ''}${v.hold != null ? `  holdout ${v.hold.toFixed(1)}  combined ${v.both.toFixed(1)}` : ''}\n`);
	}
}

const t0 = Date.now();
const current = { name: 'current', swaps: [], sets: base };
console.error(`${teamId}: ${singles.length} single swaps; strongest half: ${[...STRONG].join(', ')}`);
await score([current, ...singles], screenOpps, SG, SS, { games: 1, brGames: 1 });
singles.sort((a, b) => metric(b) - metric(a));
const best = singles.slice(0, TOP);
// Pairs: the best swaps that change different slots to different species (up to 6 pairs
// from the top 12 singles), so a screen dominated by one species still tests combinations.
const pairs = [];
const top12 = singles.slice(0, 12);
for (let a = 0; a < top12.length && pairs.length < 6; a++) for (let b = a + 1; b < top12.length && pairs.length < 6; b++) {
	const [[i, ci]] = top12[a].swaps, [[j, cj]] = top12[b].swaps;
	if (i === j || baseSp(ci.set) === baseSp(cj.set)) continue;
	const sets = base.map((s, k) => k === i ? ci.set : k === j ? cj.set : s);
	if (validateTeam(sets).length) continue;
	pairs.push({ name: `${top12[a].name} + ${top12[b].name}`, swaps: [[i, ci], [j, cj]], sets });
}
const finalists = [{ ...current }, ...best.map(v => ({ ...v, screen: metric(v) })), ...pairs];
finalists[0].screen = metric(current);
console.error(`confirming ${finalists.length} teams against all ${confirmOpps.length} lists`);
await score(finalists, confirmOpps, CG, CS);
finalists.sort((a, b) => (b.name === 'current') - (a.name === 'current') || metric(b) - metric(a));

const out = {
	team: teamId, keep, base: args.base ?? null, holdout: extra.map(g => g.id), strongest: [...STRONG], screen: { games: SG, seeds: SS }, confirm: { games: CG, seeds: CS },
	screened: [current, ...singles].map(v => ({ name: v.name, strong: +v.strong.toFixed(1), ...(extra.length ? { holdout: +v.hold.toFixed(1), combined: +v.both.toFixed(1) } : {}) })),
	confirmed: finalists.map(v => ({ name: v.name, screen: v.screen == null ? null : +v.screen.toFixed(1), strong: +v.strong.toFixed(1), weak: +v.weak.toFixed(1), all: +v.all.toFixed(1), ...(extra.length ? { holdout: +v.hold.toFixed(1), combined: +v.both.toFixed(1) } : {}), per: v.per, sets: v.swaps.map(([i, c]) => ({ slot: i, replaces: base[i].species, set: exportSet(c.set), src: c.src })) })),
};
fs.mkdirSync(path.join(ROOT, 'results/members'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'results/members', `${teamId}.json`), JSON.stringify(out, null, 1) + '\n');
const md = [`# Member search: ${teamId}`, '', `Kept: ${keep.join(', ') || 'none'}. Strongest half of the gauntlet: ${out.strongest.join(', ')}.${args.base ? ` Started from ${path.basename(args.base)}.` : ''}${extra.length ? ` Also against ${extra.length} holdout lists (${args.holdout}); ranked by the combined win rate.` : ''}`, '',
	`Screen: ${singles.length} single swaps, ${SG} games against each of the strongest ${strong.length} lists per seed (${SS.join(', ')}), pilot pool. Confirmation: ${CG} games against each of the 17 lists per seed (${CS.join(', ')}).`, '',
	...(extra.length ? ['| Team | Screen (combined) | vs strongest | vs weakest | All 17 | Holdout | Combined |', '|---|---|---|---|---|---|---|',
		...out.confirmed.map(v => `| ${v.name} | ${v.screen ?? ''} | ${v.strong} | ${v.weak} | ${v.all} | ${v.holdout} | ${v.combined} |`)]
		: ['| Team | Screen vs strongest | vs strongest | vs weakest | All 17 |', '|---|---|---|---|---|',
		...out.confirmed.map(v => `| ${v.name} | ${v.screen ?? ''} | ${v.strong} | ${v.weak} | ${v.all} |`)]), '',
	extra.length ? '## Screen (strongest half + holdout)' : '## Screen (vs strongest half)', '', '| Swap | Win rate |', '|---|---|', ...out.screened.slice().sort((a, b) => (b.combined ?? b.strong) - (a.combined ?? a.strong)).map(v => `| ${v.name} | ${v.combined ?? v.strong} |`), ''];
fs.writeFileSync(path.join(ROOT, 'results/members', `${teamId}.md`), md.join('\n'));
console.log(`${teamId}: done in ${((Date.now() - t0) / 60000).toFixed(0)} min`);
for (const v of out.confirmed) console.log(`  ${v.name.padEnd(90)} strong ${v.strong}  weak ${v.weak}  all ${v.all}${v.combined != null ? `  holdout ${v.holdout}  combined ${v.combined}` : ''}`);
