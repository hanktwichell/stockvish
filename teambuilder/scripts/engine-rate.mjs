#!/usr/bin/env node
// Rate candidate teams in the Engine simulator (engine/, matches Showdown) against list sets.
//   ENGINE_BIN=path/to/teameval node scripts/engine-rate.mjs --candidates dir-or-files
//        --against gauntlet[,holdout-official,...] [--games 340] [--player search:20] [--seed 1]
//        [--threads 4] --out results/engine/<name>
// Build the binary first: cd engine && cargo build --release (ENGINE_BIN defaults to
// engine/target/release/teameval). `games` is per team; the Engine draws a random list for each pair of games, so
// some lists can get none. Every team meets the same draw.
//   --opp human                        the lists' pilot, when it is not --player
//   --leads meta/ladder-field/previews.json   the lists pick their four as the real teams did (Engine's leads=)
//   --weights meta/ladder-field/weights.json   give each list a fixed number of games by its share instead (at least
//        one pair each, so the total can end a little above --games) and report the share-weighted win rate. Finished
//        lists are kept in <out>.parts/, so the same command resumes a stopped run.
// Writes <out>.tsv (wins/games per team and list), <out>.json and <out>.md.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, execFile } from 'node:child_process';
import { promisify } from 'node:util';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, all) => (x.startsWith('--') ? a.push([x.slice(2), all[i + 1]]) : 0, a), []));
const BIN = path.resolve(process.env.ENGINE_BIN ?? path.join(ROOT, '../engine/target/release/teameval'));
const ENGINE_DIR = path.resolve(process.env.ENGINE_DIR ?? path.join(ROOT, '../engine'));
const FORMAT = 'gen9championsvgc2026regmd';
if (!args.candidates || !args.out) throw new Error('need --candidates and --out');
const files = arg => arg.split(',').flatMap(p => { const f = path.resolve(ROOT, p); return fs.statSync(f).isDirectory() ? fs.readdirSync(f).filter(x => x.endsWith('.txt')).sort().map(x => path.join(f, x)) : [f]; });
// The Engine's paste parser does not skip '#' lines: strip them, and name each team by its file.
const bundle = (fs_, dest) => {
	fs.writeFileSync(dest, fs_.map(f => `=== [${FORMAT}] ${path.basename(f, '.txt')} ===\n\n${fs.readFileSync(f, 'utf8').split('\n').filter(l => !l.startsWith('#')).join('\n').trim()}\n`).join('\n'));
	return fs_.map(f => path.basename(f, '.txt'));
};
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'engine-rate-'));
const cand = bundle(files(args.candidates), path.join(tmp, 'teams.txt'));
const sets = (args.against ?? 'gauntlet').split(',');
const opp = bundle(sets.flatMap(s => files(`meta/${s}`)), path.join(tmp, 'lists.txt'));
const GAMES = +(args.games ?? 340), PLAYER = args.player ?? 'search:20', SEED = +(args.seed ?? 1), THREADS = +(args.threads ?? os.cpus().length);
const OUT = path.resolve(ROOT, args.out);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const W = args.weights ? JSON.parse(fs.readFileSync(path.resolve(ROOT, args.weights), 'utf8')).weights : null;
if (W) { for (const o of opp) if (!(W[o] > 0)) throw new Error(`no weight for list ${o}`); }
const EXTRA = [...(args.opp ? [`opp=${args.opp}`] : []), ...(args.leads ? [`leads=${path.resolve(ROOT, args.leads)}`] : [])];
const cmd = [path.join(tmp, 'teams.txt'), path.join(tmp, 'lists.txt'), `games=${GAMES}`, `threads=${THREADS}`, `player=${PLAYER}`, `seed=${SEED}`, `matrix=${OUT}.tsv`, ...EXTRA];
const t0 = Date.now();
let stdout = '';
if (!W) {
	console.error(`${BIN} ${cmd.join(' ')}`);
	stdout = execFileSync(BIN, cmd, { cwd: ENGINE_DIR, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'inherit'] });
} else {
	// one single-threaded Engine run per list, THREADS at a time, biggest first
	const total = opp.reduce((s, o) => s + W[o], 0), parts = `${OUT}.parts`;
	fs.mkdirSync(parts, { recursive: true });
	const oppFiles = sets.flatMap(s => files(`meta/${s}`));
	const plan = fs.readFileSync(path.join(tmp, 'teams.txt'), 'utf8') + JSON.stringify({ PLAYER, SEED, ...(EXTRA.length && { EXTRA }) });
	const planFile = path.join(parts, 'plan.txt');
	if (fs.existsSync(planFile) && fs.readFileSync(planFile, 'utf8') !== plan) throw new Error(`${parts} is from a run with other teams, player or seed`);
	fs.writeFileSync(planFile, plan);
	const jobs = opp.map((o, i) => ({ o, i, n: 2 * Math.max(1, Math.round(GAMES * W[o] / total / 2)) })).sort((x, y) => y.n - x.n);
	const run = promisify(execFile), partOf = j => path.join(parts, `${j.o}-${j.n}.tsv`);
	const queue = jobs.filter(j => !fs.existsSync(partOf(j)));
	console.error(`${jobs.reduce((s, j) => s + j.n, 0)} games per team over ${opp.length} lists; ${queue.length} lists to play`);
	const worker = async () => {
		for (let j; (j = queue.shift());) {
			const list = path.join(tmp, `list-${j.i}.txt`), out = path.join(tmp, `part-${j.i}.tsv`);
			bundle([oppFiles[j.i]], list);
			await run(BIN, [path.join(tmp, 'teams.txt'), list, `games=${j.n}`, 'threads=1', `player=${PLAYER}`, `seed=${SEED * 1000 + j.i}`, `matrix=${out}`, ...EXTRA], { cwd: ENGINE_DIR, maxBuffer: 1 << 26 });
			fs.copyFileSync(out, `${partOf(j)}.tmp`);
			fs.renameSync(`${partOf(j)}.tmp`, partOf(j));
		}
	};
	await Promise.all(Array.from({ length: THREADS }, worker));
	const cell = {};
	for (const j of jobs) for (const l of fs.readFileSync(partOf(j), 'utf8').trim().split('\n').slice(1)) { const [t, c] = l.split('\t'); (cell[t] ??= [])[j.i] = c; }
	fs.writeFileSync(`${OUT}.tsv`, [['team', ...opp], ...cand.map(t => [t, ...cell[t]])].map(r => r.join('\t')).join('\n') + '\n');
}
const L = fs.readFileSync(`${OUT}.tsv`, 'utf8').trim().split('\n').map(l => l.split('\t'));
const lists = L[0].slice(1);
const rows = L.slice(1).map(r => {
	const c = r.slice(1).map(x => x.split('/').map(Number));
	const w = c.reduce((a, x) => a + x[0], 0), n = c.reduce((a, x) => a + x[1], 0);
	// with weights: the share-weighted mean of the per-list win rates, its error from a (w+1)/(n+2) estimate per list
	const share = W ? lists.map(l => W[l]) : null, sum = W ? share.reduce((a, x) => a + x, 0) : 0;
	const p = W ? c.reduce((a, x, i) => a + share[i] / sum * x[0] / x[1], 0) : w / n;
	const se = W ? Math.sqrt(c.reduce((a, x, i) => { const q = (x[0] + 1) / (x[1] + 2); return a + (share[i] / sum) ** 2 * q * (1 - q) / x[1]; }, 0)) : Math.sqrt(p * (1 - p) / n);
	const bySet = Object.fromEntries(sets.map(s => { const ids = new Set(files(`meta/${s}`).map(f => path.basename(f, '.txt'))); const cc = c.filter((_, i) => ids.has(lists[i])); const ww = cc.reduce((a, x) => a + x[0], 0), nn = cc.reduce((a, x) => a + x[1], 0); return [s, +(100 * ww / nn).toFixed(1)]; }));
	return { id: r[0], wr: +(100 * p).toFixed(1), sd: +(100 * se).toFixed(1), games: n, bySet, per: Object.fromEntries(lists.map((l, i) => [l, r[i + 1]])) };
}).sort((a, b) => b.wr - a.wr);
const meta = { player: PLAYER, games: GAMES, seed: SEED, ...(EXTRA.length && { extra: EXTRA.map(x => x.replace(`${ROOT}/`, '')) }), ...(W && { weights: args.weights }), against: sets, candidates: cand, seconds: Math.round((Date.now() - t0) / 1000), engineStdout: stdout.trim().split('\n').slice(-20) };
fs.writeFileSync(`${OUT}.json`, JSON.stringify({ ...meta, rows }, null, 1) + '\n');
const md = [`# Engine rating: ${path.basename(OUT)}`, '', `Engine simulator, \`player=${PLAYER}\` ${args.opp ? `against \`${args.opp}\`` : 'on both sides'}${args.leads ? `, lists open as in ${args.leads}` : ''}, closed sheets, ${rows[0].games} games per team over ${lists.length} lists (${sets.join(' + ')}), seed ${SEED}.${W ? ` Win rates are weighted by each list's share (${args.weights}); the per-set columns are not.` : ''}`, '',
	`| Team | Win rate | ± | ${sets.join(' | ')} |`, `|---|---|---|${sets.map(() => '---').join('|')}|`,
	...rows.map(r => `| ${r.id} | ${r.wr} | ${r.sd} | ${sets.map(s => r.bySet[s]).join(' | ')} |`), ''];
fs.writeFileSync(`${OUT}.md`, md.join('\n'));
console.log(md.slice(4).join('\n'));
fs.rmSync(tmp, { recursive: true, force: true });
