#!/usr/bin/env node
// The forge: automated team improvement in the Engine (`teameval`), with racing on paired seeds, combinations of
// the good changes, fresh-seed confirmation before anything is adopted, a strong-player final and held-out reports.
//
//   ENGINE_BIN=.../teameval ENGINE_DIR=.../engine node scripts/forge.mjs --seed teams/floette-goodstuff.txt \
//     --name floette --budget 20000 [--compare teams/garchomp-z-floette.txt] [--threads 4]
//
// Everything is written to results/forge/<name>/: state.json (rounds, incumbents, games used), log.tsv (every
// candidate in every batch: games, win rate, ±, paired difference to the incumbent), teams/ (every candidate's
// paste), cache/ (every Engine matrix), report.md and best.txt. The run is deterministic given its Engine results,
// so an interrupted run resumes by replaying: every batch already in cache/ is read instead of played.
// See docs/FORGE.md.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { execFile, execFileSync, spawnSync } from 'node:child_process';
import { promisify } from 'node:util';
import * as F from '../src/forge.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const args = {};
for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) args[argv[i].slice(2)] = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : '1';
if (!args.seed && !args.archetype) throw new Error('need --seed TEAM.txt or --archetype "Species, Species, ..."');

const BIN = path.resolve(process.env.ENGINE_BIN ?? path.join(ROOT, '../engine/target/release/teameval'));
const ENGINE_DIR = path.resolve(process.env.ENGINE_DIR ?? path.join(ROOT, '../engine'));
const FORMAT = 'gen9championsvgc2026regmd';
const NAME = args.name ?? path.basename(args.seed ?? 'archetype', '.txt');
const OUT = path.resolve(ROOT, args.out ?? `results/forge/${NAME}`);
const C = {
	budget: +(args.budget ?? 20000), // search-stage games (fast player), finals not included
	fit: (args.fit ?? 'ladder-field-2').split(','),
	// each list's share of the games, for batches whose lists all have one (0 = every list the same)
	weights: args.weights === '0' ? null : args.weights ?? 'meta/ladder-field-2/weights.json,meta/tour-field/weights.json',
	// lists the strong player also plays in every confirm: tournament teams, because our ladder opponents are nearly all bots
	guard: (args.guard ?? 'tour-field').split(',').filter(x => x && x !== '0'),
	guardGames: +(args['guard-games'] ?? 200),
	holdout: (args.holdout ?? 'holdout-dec,holdout-official').split(',').filter(Boolean),
	holdoutStrong: (args['holdout-strong'] ?? 'holdout-dec,holdout-official').split(',').filter(Boolean),
	fast: args.player ?? 'search:20:hp=0.9:max:p=48:te=5', // sees real matchups; plain search:20 does not (docs/FORGE.md)
	strong: args.strong ?? 'search:200:hp=0.9:max:p=480:te=5',
	// --nets VALUE,HUMAN: other weights for the players with hp= (paths from ENGINE_DIR); --opp: the other side's player, when it isn't ours
	strongEnv: { VGC_EVAL_WEIGHTS: (args.nets ?? '').split(',')[0] || 'data/candidates/vnet_v13.json', VGC_HUMAN: (args.nets ?? '').split(',')[1] || 'data/candidates/human_policy_v13f.json' },
	leads: args.leads ?? null, // the lists pick their four as the real teams did (Engine's leads=, a previews.json)
	opp: args.opp ?? null, oppStrong: args['opp-strong'] ?? args.opp ?? null,
	rungs: (args.rungs ?? '72,144,216').split(',').map(Number), // games per survivor per rung, singles race
	comboRungs: (args['combo-rungs'] ?? '144,288').split(',').map(Number),
	keep: +(args.keep ?? 1 / 3),
	slack: +(args.slack ?? 0.5), // a candidate this many of its own sd below the cut still goes on (at most half do)
	listMembers: +(args['list-members'] ?? 8),
	confirm: +(args['confirm-games'] ?? 720),
	finalists: +(args.finalists ?? 3),
	comboTop: +(args['combo-top'] ?? 6),
	minZ: +(args['min-z'] ?? 1.5),
	rounds: +(args.rounds ?? 4),
	finalGames: +(args['final-games'] ?? 940),
	finalStrong: +(args['final-strong'] ?? 188),
	holdoutGames: +(args['holdout-games'] ?? 380),
	holdoutStrongGames: +(args['holdout-strong-games'] ?? 240),
	lock: (args.lock ?? '').split(',').map(x => x.trim()).filter(Boolean), // species that are never swapped out, and keep their ability
	threads: +(args.threads ?? os.cpus().length),
	seedBase: +(args['seed-base'] ?? 500),
	compare: (args.compare ?? '').split(',').filter(Boolean),
	pool: (args.pool ?? 'meta/gauntlet,meta/holdout,meta/holdout-official,meta/holdout-extra,meta/sets-extra.txt,teams,../engine/teams/real/lasvegas-regional-2026-12.txt').split(','),
	spreadopt: args.spreadopt !== '0',
	records: args.records ? (args.records === '1' ? 'results/records/ratings.json' : args.records) : null, // weigh member swaps by tournament records
	lists: args.lists ? (args.lists === '1' ? `../app/src/data/lists/${FORMAT}.json` : args.lists) : null, // whole sets from published tournament lists
};
C.strongCost = +(args['strong-cost'] ?? (C.fast.includes('hp=') ? 2.5 : 4)); // a strong game's time in fast games; it counts as that many in the budget
const WEIGHTS = Object.assign({}, ...(C.weights ?? '').split(',').filter(Boolean).map(f => JSON.parse(fs.readFileSync(path.resolve(ROOT, f), 'utf8')).weights));
const listSets = C.lists ? F.loadListSets(path.resolve(ROOT, C.lists)) : null;
const records = C.records ? JSON.parse(fs.readFileSync(path.resolve(ROOT, C.records), 'utf8')).ratings : null;
for (const d of ['cache', 'teams']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
fs.writeFileSync(path.join(OUT, 'config.json'), JSON.stringify({ args, ...C }, null, 1) + '\n');
const say = (...x) => { const line = `[${new Date().toISOString().slice(11, 19)}] ${x.join(' ')}`; console.log(line); fs.appendFileSync(path.join(OUT, 'progress.log'), line + '\n'); };

// ---------- lists ----------
// a list set: a folder under meta/, or any folder path (absolute, or relative to teambuilder/)
const metaDir = s => (fs.existsSync(path.join(ROOT, 'meta', s)) ? path.join(ROOT, 'meta', s) : path.resolve(ROOT, s));
const listFiles = s => { const d = metaDir(s); if (!fs.existsSync(d)) return []; return fs.readdirSync(d).filter(f => f.endsWith('.txt')).sort().map(f => path.join(d, f)); };
const bundle = (entries, dest) => fs.writeFileSync(dest, entries.map(([name, text]) => `=== [${FORMAT}] ${name} ===\n\n${text.split('\n').filter(l => !l.startsWith('#')).join('\n').trim()}\n`).join('\n'));
const setLists = {};
for (const s of new Set([...C.fit, ...C.guard, ...C.holdout, ...C.holdoutStrong])) {
	setLists[s] = listFiles(s);
	if (!setLists[s].length) { say(`list set ${s}: not found, skipped`); }
}
C.guard = C.guard.filter(s => setLists[s].length);
C.holdout = C.holdout.filter(s => setLists[s].length);
C.holdoutStrong = C.holdoutStrong.filter(s => setLists[s].length);

// ---------- the Engine, memoized ----------
let gamesUsed = 0, finalGamesUsed = 0, batchNo = 0;
const teamsById = new Map();
function remember(team, label) {
	const id = F.teamHash(team);
	if (!teamsById.has(id)) {
		teamsById.set(id, { team, label });
		const f = path.join(OUT, 'teams', `${id}.txt`);
		if (!fs.existsSync(f)) fs.writeFileSync(f, `# ${label}\n\n${F.exportTeam(team)}`);
	}
	return id;
}
// Plays every team in `ids` `games` games against the lists of `sets`, all on one seed (so every team meets the same
// opponents with the same battle seeds). Returns the parsed matrix.
// If every list has a weight, each list gets a fixed number of games by its weight (F.allot), one Engine run per list;
// finished lists are kept, so a stopped batch goes on where it was. Otherwise the Engine draws the lists at random.
async function play(label, ids, sets, games, player, { final = false } = {}) {
	const seed = C.seedBase * 1000 + ++batchNo;
	const lists = sets.flatMap(s => setLists[s]);
	const w = lists.map(f => WEIGHTS[path.basename(f, '.txt')]);
	const counts = w.every(x => x > 0) ? F.allot(w, games, seed) : null;
	const opp = player === C.strong ? C.oppStrong : C.opp, extra = [...(opp ? [`opp=${opp}`] : []), ...(C.leads ? [`leads=${path.resolve(ROOT, C.leads)}`] : [])];
	const key = crypto.createHash('sha1').update(JSON.stringify([ids, lists.map(f => path.basename(f)), games, player, seed, ...(counts ? [counts] : []), ...extra])).digest('hex').slice(0, 10);
	const file = path.join(OUT, 'cache', `${String(batchNo).padStart(3, '0')}-${label}-${key}.tsv`);
	if (final) finalGamesUsed += ids.length * games; else gamesUsed += ids.length * games * (player === C.strong ? C.strongCost : 1);
	if (!fs.existsSync(file)) {
		const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-'));
		bundle(ids.map(id => [id, F.exportTeam(teamsById.get(id).team)]), path.join(tmp, 'teams.txt'));
		bundle(lists.map(f => [path.basename(f, '.txt'), fs.readFileSync(f, 'utf8')]), path.join(tmp, 'lists.txt'));
		// the players that expect human-like opponents (hp=) need their weights
		const env = { ...process.env, ...(player === C.strong || player.includes('hp=') ? C.strongEnv : {}) };
		const t0 = Date.now();
		say(`batch ${batchNo} ${label}: ${ids.length} teams x ${games} games, ${player}, seed ${seed}`);
		if (counts) await playByList(file, tmp, ids, lists, counts, player, seed, env, extra);
		else {
			const r = spawnSync(BIN, [path.join(tmp, 'teams.txt'), path.join(tmp, 'lists.txt'), `games=${games}`, `threads=${C.threads}`, `player=${player}`, `seed=${seed}`, `matrix=${file}.part`, ...extra],
				{ cwd: ENGINE_DIR, encoding: 'utf8', maxBuffer: 1 << 26, env });
			if (r.status !== 0) throw new Error(`teameval failed: ${r.stderr}`);
		}
		fs.renameSync(`${file}.part`, file);
		fs.rmSync(tmp, { recursive: true, force: true });
		say(`  done in ${Math.round((Date.now() - t0) / 1000)} s`);
	}
	return { seed, matrix: F.parseMatrix(fs.readFileSync(file, 'utf8')) };
}
const run = promisify(execFile);
async function playByList(file, tmp, ids, lists, counts, player, seed, env, extra) {
	const parts = `${file}.parts`;
	fs.mkdirSync(parts, { recursive: true });
	const jobs = lists.map((f, i) => ({ f, i, n: counts[i], out: path.join(parts, `${i}.tsv`) })).filter(j => j.n);
	const queue = jobs.filter(j => !fs.existsSync(j.out)).sort((a, b) => b.n - a.n);
	const worker = async () => {
		for (let j; (j = queue.shift());) {
			const list = path.join(tmp, `list-${j.i}.txt`);
			bundle([[path.basename(j.f, '.txt'), fs.readFileSync(j.f, 'utf8')]], list);
			await run(BIN, [path.join(tmp, 'teams.txt'), list, `games=${j.n}`, 'threads=1', `player=${player}`, `seed=${seed * 1000 + j.i}`, `matrix=${j.out}.part`, ...extra], { cwd: ENGINE_DIR, maxBuffer: 1 << 26, env });
			fs.renameSync(`${j.out}.part`, j.out);
		}
	};
	await Promise.all(Array.from({ length: C.threads }, worker));
	const cells = lists.map(() => null);
	for (const j of jobs) cells[j.i] = F.parseMatrix(fs.readFileSync(j.out, 'utf8')).rows;
	fs.writeFileSync(`${file}.part`, [['team', ...lists.map(f => path.basename(f, '.txt'))], ...ids.map(id => [id, ...cells.map(c => (c ? c[id][0].join('/') : '0/0'))])].map(r => r.join('\t')).join('\n') + '\n');
	fs.rmSync(parts, { recursive: true });
}

// ---------- log ----------
const log = [];
const writeLog = () => {
	const head = ['stage', 'round', 'batch', 'seed', 'player', 'against', 'team', 'label', 'wins', 'games', 'winrate', 'sd', 'diff_vs_incumbent', 'diff_sd'];
	fs.writeFileSync(path.join(OUT, 'log.tsv'), [head, ...log.map(r => head.map(h => r[h] ?? ''))].map(r => r.join('\t')).join('\n') + '\n');
};
const pct = x => (100 * x).toFixed(1);
// `labels`: what each team is in this stage (a team met again in a later round keeps its file's first label)
function record(stage, round, res, sets, player, control, labels = {}) {
	const tally = F.addTally({}, res.matrix);
	for (const id of Object.keys(res.matrix.rows)) {
		const r = F.rate(tally[id]);
		const d = control && id !== control ? F.pairedDiff(tally[id], tally[control]) : null;
		log.push({ stage, round, batch: batchNo, seed: res.seed, player, against: sets.join('+'), team: id, label: id === control ? `incumbent: ${teamsById.get(id).label}` : labels[id] ?? teamsById.get(id).label, wins: r.w, games: r.n, winrate: pct(r.p), sd: pct(r.se), diff_vs_incumbent: d ? pct(d.diff) : '', diff_sd: d ? pct(d.se) : '' });
	}
	writeLog();
	return tally;
}

// ---------- racing ----------
// Successive halving: every survivor and the control play each rung's games on one fresh seed; candidates are
// ranked by their paired difference to the control over all rungs they played. Returns [{id, diff, se, n}] of the
// last rung's survivors, best first, plus everyone's estimates.
async function race(stage, round, entrants, control, rungs, budgetLeft, labels = {}) {
	const lab = id => labels[id] ?? teamsById.get(id).label;
	let alive = [...entrants];
	const tally = {};
	const est = {};
	let spent = 0;
	for (let k = 0; k < rungs.length && alive.length; k++) {
		let games = rungs[k];
		const cost = n => (n + 1) * games;
		if (cost(alive.length) > budgetLeft - spent) {
			const fits = Math.floor((budgetLeft - spent) / games) - 1;
			if (fits < 1) break;
			alive = alive.slice(0, fits);
		}
		const res = await play(`${stage}-r${round}-rung${k + 1}`, [control, ...alive], C.fit, games, C.fast);
		spent += cost(alive.length);
		const t = record(`${stage}:rung${k + 1}`, round, res, C.fit, C.fast, control, labels);
		for (const [id, cells] of Object.entries(t)) { const x = (tally[id] ??= {}); for (const [l, [w, n]] of Object.entries(cells)) { const c = (x[l] ??= [0, 0]); c[0] += w; c[1] += n; } }
		const scores = alive.map(id => ({ id, ...F.pairedDiff(tally[id], tally[control]) }));
		for (const s of scores) est[s.id] = { ...s, rung: k + 1 };
		say(`${stage} round ${round} rung ${k + 1}: ${alive.length} candidates x ${games} games; top: ${[...scores].sort((a, b) => b.diff - a.diff).slice(0, 4).map(s => `${lab(s.id)} ${s.diff >= 0 ? '+' : ''}${pct(s.diff)}±${pct(s.se)}`).join('; ')}`);
		if (k < rungs.length - 1) alive = F.survivors(scores, { keep: C.keep, min: Math.min(C.finalists, alive.length), slack: C.slack });
		else alive = F.survivors(scores, { keep: 1, min: alive.length });
	}
	return { final: alive.map(id => est[id]), est, spent };
}

// ---------- spreadopt proposals ----------
function spreadoptProposals(team) {
	const bin = path.join(path.dirname(BIN), 'spreadopt');
	if (!C.spreadopt || !fs.existsSync(bin)) return {};
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'forge-so-'));
	bundle([['t', F.exportTeam(team)]], path.join(tmp, 't.txt'));
	bundle(C.fit.flatMap(s => setLists[s]).map(f => [path.basename(f, '.txt'), fs.readFileSync(f, 'utf8')]), path.join(tmp, 'meta.txt'));
	const out = {};
	team.forEach((s, i) => {
		let text = '';
		try { text = execFileSync(bin, [path.join(tmp, 't.txt'), 'team=0', `member=${i}`, path.join(tmp, 'meta.txt'), 'top=12'], { cwd: ENGINE_DIR, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return; }
		const own = /set's own: ([\d.]+) races won/.exec(text)?.[1];
		const lines = text.split('\n').filter(l => /^\d/.test(l)).map(l => { const m = /^([\d.]+) races won.*2HKO\s+(\w+) (.*)$/.exec(l); return m && { won: +m[1], nature: m[2], sps: m[3] }; }).filter(Boolean);
		const style = F.attackStyle(s), att = style === 'physical' ? 'Atk' : style === 'special' ? 'SpA' : null;
		const pts = (str, st) => +(new RegExp(`(\\d+) ${st}(?: |$)`).exec(str)?.[1] ?? 0);
		const ownAtt = att ? (s.sps[att === 'Atk' ? 'atk' : 'spa'] || 0) : 0;
		// the best proposal that keeps the attacking stat within 4 points and gains 3 points of races
		const best = lines.find(l => (!att || pts(l.sps, att) >= ownAtt - 4) && l.won >= +own + 0.03);
		if (!best) return;
		const v = ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'].map(st => pts(best.sps, st));
		out[F.baseName(s)] = [`${best.nature}:${v.join('/')}`];
	});
	fs.rmSync(tmp, { recursive: true, force: true });
	return out;
}

// ---------- the search ----------
const usage = F.loadUsage(path.join(ENGINE_DIR, 'data', 'usage.json'));
const pool = F.loadPool(C.pool.map(p => path.resolve(ROOT, p)));
let seedTeam;
if (args.seed) seedTeam = F.parseTeam(fs.readFileSync(path.resolve(ROOT, args.seed), 'utf8'));
else {
	const taken = new Set();
	seedTeam = args.archetype.split(',').map(x => x.trim()).map(name => { const s = F.setFor(usage, pool, name.replace(/-Mega.*$/, ''), { mega: /-Mega/.test(name) ? name : null, taken, listSets }); if (s?.item) taken.add(s.item); return s; });
}
seedTeam = seedTeam.map(s => { delete s.usage; delete s.role; return s; });
const seedProblems = F.legal(seedTeam);
if (seedProblems.length) throw new Error(`seed team not legal: ${seedProblems.join('; ')}`);

const state = { name: NAME, started: new Date().toISOString(), seed: null, rounds: [], chain: [] };
let inc = remember(seedTeam, 'seed');
state.seed = inc;
state.chain.push({ id: inc, label: 'seed', changes: [] });
const tried = new Map(); // change sig -> best rung reached
const save = () => fs.writeFileSync(path.join(OUT, 'state.json'), JSON.stringify({ ...state, gamesUsed, finalGamesUsed }, null, 1) + '\n');

for (let round = 1; round <= C.rounds; round++) {
	const incTeam = teamsById.get(inc).team;
	const left = C.budget - gamesUsed - (C.finalists + 1) * (C.confirm + (C.guard.length ? C.strongCost * C.guardGames : 0));
	if (left < 20 * C.rungs[0]) { say(`round ${round}: budget left (${C.budget - gamesUsed}) too small, stopping`); break; }
	// a change cut on the first rung of an earlier round is not raced again; near misses are, on the new team
	const all = F.neighborhood(incTeam, usage, pool, { extraSpreads: spreadoptProposals(incTeam), listMembers: C.listMembers, listSets })
		.filter(ch => { const r = tried.get(ch.sig) ?? 0; return r === 0 || (r >= 2 && r < 99); })
		.filter(ch => !(C.lock.includes(ch.who) && ['member', 'ability'].includes(ch.kind)));
	const singlesBudget = Math.floor(left * 0.6);
	// fewer candidates rather than fewer games: drop the least likely ones until every rung fits (slack keeps some extra)
	const singles = F.trimByPrior(records ? F.weighByRecords(all, records) : all, F.entrantsFor(singlesBudget, C.rungs, Math.min(0.5, C.keep * (C.slack ? 1.25 : 1)), all.length));
	if (singles.length < all.length) say(`round ${round}: ${all.length} changes trimmed to ${singles.length} by prior`);
	const entrants = singles.map(ch => { const t = F.applyChanges(incTeam, [ch]); return { ch, id: remember(t, ch.label) }; });
	const uniq = [...new Map(entrants.map(e => [e.id, e])).values()].filter(e => e.id !== inc);
	say(`round ${round}: ${uniq.length} single changes from ${teamsById.get(inc).label}`);
	const rRound = { round, incumbent: inc, singles: uniq.length };
	// 1. race the singles (budget: 60% of what is left before the confirm)
	const labels = Object.fromEntries(uniq.map(e => [e.id, e.ch.label]));
	const r1 = await race('singles', round, uniq.map(e => e.id), inc, C.rungs, singlesBudget, labels);
	for (const e of uniq) tried.set(e.ch.sig, Math.max(tried.get(e.ch.sig) ?? 0, r1.est[e.id]?.rung ?? 0));
	// 2. the best singles (by their last estimate, rung reached first) and their combinations
	const ranked = uniq.filter(e => r1.est[e.id]).sort((a, b) => r1.est[b.id].rung - r1.est[a.id].rung || r1.est[b.id].diff - r1.est[a.id].diff);
	const top = ranked.slice(0, C.comboTop).filter((e, i) => i < 3 || r1.est[e.id].diff > 0);
	const combos = F.combinations(top.map(e => e.ch), { maxSize: 3, topForTriples: 5 })
		.map(chs => { const t = F.applyChanges(incTeam, chs); return t && { chs, id: remember(t, F.comboLabel(chs)) }; }).filter(Boolean);
	const entrants2 = [...new Set([...top.slice(0, 3).map(e => e.id), ...combos.map(c => c.id)])].filter(id => id !== inc);
	say(`round ${round}: ${combos.length} combinations of the top ${top.length} singles`);
	for (const c of combos) labels[c.id] ??= F.comboLabel(c.chs);
	const r2 = await race('combos', round, entrants2, inc, C.comboRungs, left - r1.spent, labels);
	// 3. confirm the finalists on a fresh seed; adopt the best only if it beats the incumbent there
	const fin = r2.final.slice(0, C.finalists).map(x => x.id);
	if (!fin.length) { say(`round ${round}: no finalists`); state.rounds.push(rRound); save(); break; }
	const cres = await play(`confirm-r${round}`, [inc, ...fin], C.fit, C.confirm, C.fast);
	const ct = record('confirm', round, cres, C.fit, C.fast, inc, labels);
	// the strong player on the guard lists counts as much as the fast one on the fit lists
	let gt = null;
	if (C.guard.length) {
		const gres = await play(`guard-r${round}`, [inc, ...fin], C.guard, C.guardGames, C.strong);
		gt = record('guard', round, gres, C.guard, C.strong, inc);
	}
	const conf = fin.map(id => {
		const fast = F.pairedDiff(ct[id], ct[inc]), guard = gt && F.pairedDiff(gt[id], gt[inc]);
		return { id, label: labels[id] ?? teamsById.get(id).label, ...F.rate(ct[id]), ...(guard ? F.meanDiff([fast, guard]) : fast), fast, ...(guard ? { guard, guardRate: F.rate(gt[id]).p } : {}) };
	});
	conf.sort((a, b) => b.diff - a.diff);
	rRound.confirm = { incumbent: { id: inc, ...F.rate(ct[inc]) }, finalists: conf };
	const sg = d => `${d.diff >= 0 ? '+' : ''}${pct(d.diff)}±${pct(d.se)}`;
	say(`round ${round} confirm (${C.confirm} games, seed ${cres.seed}): incumbent ${pct(F.rate(ct[inc]).p)}${gt ? `, guard ${pct(F.rate(gt[inc]).p)}` : ''}; ${conf.map(c => `${c.label} ${pct(c.p)} (${sg(c.fast)}${c.guard ? `; guard ${pct(c.guardRate)} ${sg(c.guard)}; mean ${sg(c)}` : ''})`).join('; ')}`);
	const win = conf.find(c => c.diff > 0 && c.diff / c.se >= C.minZ);
	state.rounds.push(rRound);
	if (!win) { say(`round ${round}: nothing confirmed, stopping`); save(); break; }
	const chs = combos.find(c => c.id === win.id)?.chs ?? [uniq.find(e => e.id === win.id).ch];
	state.chain.push({ id: win.id, label: win.label, changes: chs.map(c => c.label), round, confirm: { diff: win.diff, se: win.se, p: win.p, n: win.n } });
	// the next round's changes are relative to the new incumbent: changes adopted now are not raced again
	for (const c of chs) tried.set(c.sig, 99);
	rRound.adopted = win.id;
	inc = win.id;
	save();
}
state.searchGames = gamesUsed;
save();

// ---------- finals: fresh seeds, the fit lists at both strengths, and the held-out lists ----------
const chainIds = [...new Set(state.chain.map(c => c.id))];
// in the finals a chain team is named by all its changes from the seed
state.chain.forEach((c, i) => { if (i) teamsById.get(c.id).label = `forge r${c.round}: ${state.chain.slice(1, i + 1).flatMap(x => x.changes).join(' + ')}`; });
const finalists = chainIds.slice(-3);
if (!finalists.includes(state.seed)) finalists.unshift(state.seed);
const compareIds = C.compare.map(f => remember(F.parseTeam(fs.readFileSync(path.resolve(ROOT, f), 'utf8')), `compare: ${path.basename(f, '.txt')}`));
const fids = [...new Set([...finalists, ...compareIds])];
const finals = {};
const runFinal = async (key, sets, games, player) => {
	if (!sets.length || !games) return;
	const res = await play(`final-${key}`, fids, sets, games, player, { final: true });
	const t = record(`final:${key}`, '', res, sets, player, inc);
	finals[key] = { sets, games, player, seed: res.seed, rows: fids.map(id => ({ id, label: teamsById.get(id).label, ...F.rate(t[id]), bySet: Object.fromEntries(sets.map(s => [s, F.rate(t[id], setLists[s].map(f => path.basename(f, '.txt')))])), vsFinal: id === inc ? null : F.pairedDiff(t[id], t[inc]), vsSeed: id === state.seed ? null : F.pairedDiff(t[id], t[state.seed]) })) };
	say(`final ${key}: ${finals[key].rows.map(r => `${r.label} ${pct(r.p)}±${pct(r.se)}`).join('; ')}`);
};
say(`finals: ${fids.map(id => teamsById.get(id).label).join(' | ')}`);
await runFinal('fit', C.fit, C.finalGames, C.fast);
await runFinal('fit-strong', C.fit, C.finalStrong, C.strong);
// the strong player picks among the chain's last teams: an earlier one replaces the last only if it beats it there by one sd
let best = inc;
if (finals['fit-strong']) {
	const fs_ = finals['fit-strong'].rows.filter(r => chainIds.includes(r.id) && r.id !== inc && r.vsFinal && r.vsFinal.diff > r.vsFinal.se).sort((a, b) => b.vsFinal.diff - a.vsFinal.diff);
	if (fs_.length) { best = fs_[0].id; say(`strong final prefers ${teamsById.get(best).label}`); }
}
for (const s of C.holdout) await runFinal(`holdout-${path.basename(s)}`, [s], C.holdoutGames, C.fast);
for (const s of C.holdoutStrong) await runFinal(`holdout-strong-${path.basename(s)}`, [s], C.holdoutStrongGames, C.strong);
// the held-out lists can veto: a chain team is only `best` if they agree it is no worse than the seed. A set of one or
// two lists is a single matchup, reported but not counted here. This uses the held-out lists for one yes/no choice per
// chain team, so the winner's held-out numbers are slightly flattering.
const heldKeys = Object.keys(finals).filter(k => k.startsWith('holdout-') && finals[k].sets.reduce((a, s) => a + setLists[s].length, 0) > 2);
const agree = id => F.heldOutAgree(heldKeys.map(k => finals[k].rows.find(r => r.id === id)?.vsSeed));
state.heldOut = {};
for (const id of finalists) if (id !== state.seed) state.heldOut[id] = agree(id);
const order = [best, ...finalists.filter(id => id !== best && id !== state.seed).reverse()].filter(id => id !== state.seed);
for (const id of order) if (!state.heldOut[id].ok) say(`held-out lists disagree with ${teamsById.get(id).label} (mean ${pct(state.heldOut[id].mean.diff)} ± ${pct(state.heldOut[id].mean.se)} vs the seed)`);
if (best !== state.seed) best = order.find(id => state.heldOut[id].ok) ?? state.seed;
state.best = best;
state.finalGames = finalGamesUsed;
state.finals = finals;
state.finished = new Date().toISOString();
save();
fs.writeFileSync(path.join(OUT, 'best.txt'), `# forge ${NAME}: ${teamsById.get(best).label}\n\n${F.exportTeam(teamsById.get(best).team)}`);

// ---------- report ----------
const md = [`# Forge run: ${NAME}`, '', `Seed team: \`${args.seed ?? args.archetype}\`. Search budget ${C.budget} games; used ${gamesUsed} in the search and ${finalGamesUsed} in the finals.`, '',
	'## Adopted changes', '', '| Round | Team | Confirm (fresh seed): win rate | vs incumbent |', '|---|---|---|---|',
	...state.chain.map(c => `| ${c.round ?? 0} | ${c.label} | ${c.confirm ? pct(c.confirm.p) : ''} | ${c.confirm ? `+${pct(c.confirm.diff)} ± ${pct(c.confirm.se)}` : ''} |`), '',
	'## Rounds', '', ...state.rounds.flatMap(r => [`Round ${r.round}: ${r.singles} singles from \`${r.incumbent}\`. Confirm: incumbent ${r.confirm ? pct(r.confirm.incumbent.p) : '-'}; ${(r.confirm?.finalists ?? []).map(c => `${c.label} ${pct(c.p)} (${c.diff >= 0 ? '+' : ''}${pct(c.diff)} ± ${pct(c.se)})`).join('; ')}. ${r.adopted ? 'Adopted.' : 'Nothing adopted.'}`, '']),
	'## Finals (fresh seeds, every team on the same games)', '',
	`| Team | ${Object.keys(finals).map(k => `${k} (${finals[k].games}, ${finals[k].player === C.strong ? 'strong' : finals[k].player})`).join(' | ')} |`, `|---|${Object.keys(finals).map(() => '---').join('|')}|`,
	...fids.map(id => `| ${teamsById.get(id).label}${id === best ? ' **(best)**' : ''} | ${Object.values(finals).map(f => { const r = f.rows.find(x => x.id === id); return `${pct(r.p)} ± ${pct(r.se)}`; }).join(' | ')} |`), '',
	'Fit-list breakdown (search player): ' + (finals.fit ? finals.fit.rows.map(r => `${r.label}: ${Object.entries(r.bySet).map(([s, x]) => `${s} ${pct(x.p)}`).join(', ')}`).join('; ') : ''), '',
	'## Do the held-out lists agree?', '', ...(Object.keys(state.heldOut).length ? Object.entries(state.heldOut).map(([id, a]) => `- ${teamsById.get(id).label}: ${a.ok ? 'yes' : '**no**, so it cannot be the best team'}${a.mean ? ` (mean of the held-out sets ${a.mean.diff >= 0 ? '+' : ''}${pct(a.mean.diff)} ± ${pct(a.mean.se)} vs the seed)` : ''}`) : ['Nothing was adopted, so there is nothing to check.']), '',
	'## Best team', '', '```', F.exportTeam(teamsById.get(best).team).trim(), '```', ''];
fs.writeFileSync(path.join(OUT, 'report.md'), md.join('\n'));
say(`best: ${teamsById.get(best).label} -> ${path.join(OUT, 'best.txt')}`);
say('DONE');
