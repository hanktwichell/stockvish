#!/usr/bin/env node
// Spread search by simulation: which Stat Point spread and nature is best for each set of a team?
//
//   node scripts/spread-search.mjs --team floette-goodstuff [--games 36] [--screen 1] [--confirm 2,3,4] [--top 3]
//
// For every set, candidate builds are generated from the classic shapes (max offense + Speed
// with a Speed or an offense nature; HP + offense; full HP/Def, HP/SpD and split bulk, each
// with an offense or a bulk nature; HP + Speed for support) plus the current tuned spread.
// Trick Room sets keep a minus-Speed nature and never invest in Speed.
//
// Each candidate replaces one set at a time and plays the 17 gauntlet lists under the pilot
// pool. Matchup preparation is solved once per opponent for the current team and then reused,
// with the same battle seeds, for every candidate: candidates differ only by their spread,
// which removes the preparation noise (several points per seed) from the comparison.
//   1. Screen: every candidate, `--games` games per list for each `--screen` seed.
//   2. Confirm: the `--top` best candidates per set and the current build, on new seeds.
// Results: results/spreads/<team>.json and .md.
//
// --edits: the same method for moves and items instead of spreads. Each set's candidates are every
// single move replaced by any move a set in the gauntlet, our teams or meta/sets-extra.txt uses
// that the species can learn (and the simulator models), and the item replaced by any item those
// sets use (Mega Stones stay; Choice items and Assault Vest only on all-attack sets).
// Results: results/edits/<team>.json and .md.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker } from 'node:worker_threads';
import { parseTeam, exportSet, validateTeam } from '../src/team.mjs';
import { Dex, NATURES, toID } from '../src/dex.mjs';
import { POOL } from '../src/ai.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const teamId = args.team;
const GAMES = +(args.games ?? 36), TOP = +(args.top ?? 3);
const SCREEN = (args.screen ?? '1').split(',').map(Number), CONFIRM = (args.confirm ?? '2,3,4').split(',').map(Number);
const EDITS = 'edits' in args;
const teamFile = args.file ?? path.join(ROOT, 'teams', `${teamId}.txt`);
const base = parseTeam(fs.readFileSync(teamFile, 'utf8'));
const gauntlet = fs.readdirSync(path.join(ROOT, 'meta/gauntlet')).sort().map(f => ({ id: f.replace('.txt', ''), sets: parseTeam(fs.readFileSync(path.join(ROOT, 'meta/gauntlet', f), 'utf8')) }));

const natureName = (plus, minus) => {
	const k = Object.keys(NATURES).find(n => NATURES[n].plus === plus && NATURES[n].minus === minus);
	return k[0].toUpperCase() + k.slice(1);
};
const fmt = sps => ['hp', 'atk', 'def', 'spa', 'spd', 'spe'].filter(k => sps[k]).map(k => `${sps[k]} ${{ hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' }[k]}`).join(' / ');
const label = s => EDITS ? (s.edit ?? 'current') : `${s.nature} ${fmt(s.sps)}`;
const clean = sps => Object.fromEntries(Object.entries(sps).filter(([, v]) => v));
const sameBuild = (x, y) => x.nature === y.nature && JSON.stringify(clean(x.sps)) === JSON.stringify(clean(y.sps));

export function candidates(set) {
	const mvs = set.moves.map(m => Dex.move(m)).filter(Boolean);
	const phys = mvs.filter(m => m.category === 'Physical').length, spec = mvs.filter(m => m.category === 'Special').length;
	const off = phys >= spec ? 'atk' : 'spa', dump = off === 'atk' ? 'spa' : 'atk';
	const tr = NATURES[toID(set.nature)]?.minus === 'spe';
	const support = phys + spec - (set.moves.includes('Fake Out') ? 1 : 0) <= 2;
	const minus = tr ? 'spe' : dump;
	const N = { spe: natureName('spe', dump), off: natureName(off, minus), def: natureName('def', minus), spd: natureName('spd', minus) };
	const shapes = [];
	if (phys + spec <= 1) {
		// Pure support: no offense to invest in, so only bulk and Speed shapes, with bulk natures.
		shapes.push([{ hp: 32, def: 32, spd: 2 }, ['def'], 'HP / Def'], [{ hp: 32, spd: 32, def: 2 }, ['spd'], 'HP / SpD'], [{ hp: 32, def: 17, spd: 17 }, ['def', 'spd'], 'HP / split bulk'], [{ hp: 2, def: 32, spd: 32 }, ['def', 'spd'], 'Def / SpD']);
		if (!tr) shapes.push([{ hp: 32, spe: 32, def: 2 }, ['spe'], 'HP + Speed']);
	} else {
		if (!tr) shapes.push([{ [off]: 32, spe: 32, hp: 2 }, ['spe', 'off'], 'max offense + Speed']);
		shapes.push([{ hp: 32, [off]: 32, def: 2 }, ['off'], 'HP + offense (Def)'], [{ hp: 32, [off]: 32, spd: 2 }, ['off'], 'HP + offense (SpD)']);
		shapes.push([{ hp: 32, def: 32, spd: 2 }, ['off', 'def'], 'HP / Def'], [{ hp: 32, spd: 32, def: 2 }, ['off', 'spd'], 'HP / SpD'], [{ hp: 32, def: 17, spd: 17 }, ['off', 'spd'], 'HP / split bulk']);
	}
	if (!tr && support && phys + spec > 1) shapes.push([{ hp: 32, spe: 32, def: 2 }, ['spe'], 'HP + Speed']);
	const out = [{ ...set, shape: 'current' }];
	for (const [sps, natures, shape] of shapes) for (const n of natures) {
		const c = { ...set, sps, nature: N[n], shape };
		if (!out.some(o => sameBuild(o, c))) out.push(c);
	}
	return out;
}

// Move and item edits (--edits).
const UNMODELED = new Set(['Perish Song', 'Ally Switch', 'Instruct', 'Quick Guard', 'Feint', 'Commander']);
const candSets = [...gauntlet.flatMap(g => g.sets), ...fs.readdirSync(path.join(ROOT, 'teams')).filter(f => f.endsWith('.txt')).flatMap(f => parseTeam(fs.readFileSync(path.join(ROOT, 'teams', f), 'utf8'))), ...parseTeam(fs.readFileSync(path.join(ROOT, 'meta/sets-extra.txt'), 'utf8'))];
const poolMoves = [...new Set(candSets.flatMap(s => s.moves))].filter(m => Dex.move(m) && !UNMODELED.has(m)).sort();
const poolItems = [...new Set(candSets.map(s => s.item))].filter(i => Dex.item(i) && !Dex.item(i).megaStone).sort();
const allAttack = moves => moves.every(m => Dex.move(m)?.category !== 'Status');
const lockItem = it => /^choice|assaultvest$/.test(toID(it));
export function editCandidates(set) {
	const out = [{ ...set, shape: 'current' }];
	const sp = Dex.species(set.species);
	for (const [k, old] of set.moves.entries()) for (const m of poolMoves) {
		if (set.moves.includes(m) || !Dex.canLearn(sp, m)) continue;
		const moves = set.moves.map((x, j) => j === k ? m : x);
		if (lockItem(set.item) && !allAttack(moves)) continue;
		out.push({ ...set, moves, edit: `${old} → ${m}`, shape: 'move' });
	}
	if (!Dex.item(set.item)?.megaStone) for (const it of poolItems) {
		if (it === set.item || (lockItem(it) && !allAttack(set.moves))) continue;
		out.push({ ...set, item: it, edit: `${set.item} → ${it}`, shape: 'item' });
	}
	return out;
}
// A small worker pool: run(jobs) resolves with every job's reply, in order.
const workers = Array.from({ length: os.cpus().length }, () => new Worker(new URL('../src/spread-worker.mjs', import.meta.url), { workerData: { pilots: POOL } }));
async function run(jobs) {
	const out = new Array(jobs.length), queue = jobs.map((j, k) => ({ ...j, key: k }));
	let done = 0;
	await Promise.all(workers.map(w => new Promise(resolve => {
		const next = () => { const j = queue.shift(); if (!j) { w.removeAllListeners('message'); resolve(); return; } w.postMessage(j); };
		w.on('message', r => { out[r.key] = r; if (++done % 200 === 0) process.stderr.write(`  ${done}/${jobs.length}\r`); next(); });
		next();
	})));
	return out;
}

const prepCache = new Map();
async function preps(seeds) {
	const need = seeds.flatMap(seed => gauntlet.map(o => ({ seed, o }))).filter(x => !prepCache.has(`${x.o.id}|${x.seed}`));
	const res = await run(need.map(x => ({ type: 'prep', a: base, b: x.o.sets, seed: x.seed })));
	need.forEach((x, k) => prepCache.set(`${x.o.id}|${x.seed}`, res[k].mixes));
}
// Win rate of each team variant over the gauntlet on `seeds` (fixed preparation).
async function evaluate(variants, seeds) {
	await preps(seeds);
	const jobs = [];
	for (const [vi, sets] of variants.entries()) for (const seed of seeds) for (const o of gauntlet)
		jobs.push({ vi, o: o.id, msg: { type: 'play', a: sets, b: o.sets, mixes: prepCache.get(`${o.id}|${seed}`), games: GAMES, seed: seed * 7 + gauntlet.indexOf(o) } });
	const res = await run(jobs.map(j => j.msg));
	return variants.map((_, vi) => {
		let w = 0, n = 0; const per = {}, pil = POOL.map(() => [0, 0]);
		jobs.forEach((j, k) => { if (j.vi !== vi) return; w += res[k].score; n += res[k].games; per[j.o] = (per[j.o] ?? 0) + res[k].score; res[k].byPilot.forEach((p, i) => { pil[i][0] += p[0]; pil[i][1] += p[1]; }); });
		return { wr: 100 * w / n, games: n, byPilot: Object.fromEntries(POOL.map((p, i) => [p, 100 * pil[i][0] / pil[i][1]])) };
	});
}

const t0 = Date.now();
const slots = EDITS
	? base.map((s, i) => editCandidates(s).filter(c => !validateTeam(base.map((b, j) => j === i ? c : b)).length))
	: base.map(s => candidates(s));
if (!EDITS) for (const [i, cs] of slots.entries()) for (const c of cs) {
	const errs = validateTeam(base.map((s, j) => j === i ? c : s));
	if (errs.length) throw new Error(`${c.species} ${label(c)}: ${errs.join('; ')}`);
}
if (args.dry) {
	for (const cs of slots) console.log(`${cs[0].species}: ${cs.map(c => `${label(c)} [${c.shape}]`).join(' | ')}`);
	await Promise.all(workers.map(w => w.terminate()));
	process.exit(0);
}
const variants = [{ slot: -1, c: null, sets: base }];
slots.forEach((cs, i) => cs.slice(1).forEach(c => variants.push({ slot: i, c, sets: base.map((s, j) => j === i ? c : s) })));
console.error(`${teamId}: ${variants.length} builds, screening on seed ${SCREEN} (${GAMES} games × 17 lists each)`);
const screen = await evaluate(variants.map(v => v.sets), SCREEN);
variants.forEach((v, k) => { v.screen = screen[k].wr; });
const baseScreen = variants[0].screen;

const finalists = [variants[0]];
for (const i of base.keys()) finalists.push(...variants.filter(v => v.slot === i).sort((x, y) => y.screen - x.screen).slice(0, TOP));
console.error(`confirming ${finalists.length} builds on seeds ${CONFIRM}`);
const conf = await evaluate(finalists.map(v => v.sets), CONFIRM);
finalists.forEach((v, k) => { v.confirm = conf[k].wr; v.byPilot = conf[k].byPilot; v.games = conf[k].games; });
const baseConf = finalists[0].confirm;

const report = { team: teamId, games: GAMES, screenSeeds: SCREEN, confirmSeeds: CONFIRM, pilots: POOL, base: { screen: baseScreen, confirm: baseConf, byPilot: finalists[0].byPilot, games: finalists[0].games }, sets: [] };
for (const [i, s] of base.entries()) {
	const mine = variants.filter(v => v.slot === i).sort((x, y) => y.screen - x.screen);
	const fin = finalists.filter(v => v.slot === i).sort((x, y) => y.confirm - x.confirm);
	const best = fin[0];
	report.sets.push({
		species: s.species, current: label(s),
		screened: mine.map(v => ({ build: label(v.c), shape: v.c.shape, delta: +(v.screen - baseScreen).toFixed(1) })),
		confirmed: fin.map(v => ({ build: label(v.c), shape: v.c.shape, nature: v.c.nature, sps: clean(v.c.sps), ...(EDITS ? { item: v.c.item, moves: v.c.moves } : {}), delta: +(v.confirm - baseConf).toFixed(1), byPilot: Object.fromEntries(Object.entries(v.byPilot).map(([p, x]) => [p, +(x - finalists[0].byPilot[p]).toFixed(1)])) })),
		best: best && best.confirm > baseConf ? { build: label(best.c), nature: best.c.nature, sps: clean(best.c.sps), ...(EDITS ? { item: best.c.item, moves: best.c.moves } : {}), delta: +(best.confirm - baseConf).toFixed(1) } : null,
	});
}
const OUTDIR = path.join(ROOT, EDITS ? 'results/edits' : 'results/spreads');
fs.mkdirSync(OUTDIR, { recursive: true });
fs.writeFileSync(path.join(OUTDIR, `${teamId}.json`), JSON.stringify(report, null, 1) + '\n');

const md = [`# ${EDITS ? 'Move and item search' : 'Spread search'}: ${teamId}`, '', `Current build: ${baseScreen.toFixed(1)}% on the screen, ${baseConf.toFixed(1)}% on confirmation (${finalists[0].games} games against the 17 gauntlet lists, pilot pool, preparation fixed). Δ is the change in the team's win rate when only that set's ${EDITS ? 'move or item' : 'spread'} changes.`, ''];
for (const s of report.sets) {
	md.push(`## ${s.species} — current: ${s.current}`, '', EDITS ? '| Edit | Kind | Screen Δ | Confirm Δ |' : '| Build | Shape | Screen Δ | Confirm Δ |', '|---|---|---|---|');
	for (const v of s.screened) { const c = s.confirmed.find(x => x.build === v.build); md.push(`| ${v.build} | ${v.shape} | ${v.delta > 0 ? '+' : ''}${v.delta} | ${c ? (c.delta > 0 ? '+' : '') + c.delta : ''} |`); }
	md.push('');
}
fs.writeFileSync(path.join(OUTDIR, `${teamId}.md`), md.join('\n'));
console.log(`${teamId}: base ${baseConf.toFixed(1)}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
for (const s of report.sets) console.log(`  ${s.species.padEnd(16)} ${s.current.padEnd(36)} → ${s.best ? `${s.best.build} (+${s.best.delta})` : 'keep'}   [${s.confirmed.map(c => `${c.build} ${c.delta > 0 ? '+' : ''}${c.delta}`).join(' | ')}]`);
await Promise.all(workers.map(w => w.terminate()));
