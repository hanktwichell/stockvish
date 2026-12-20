#!/usr/bin/env node
// Rate candidate teams in the Engine simulator (engine/, matches Showdown) against list sets.
//   ENGINE_BIN=path/to/teameval node scripts/engine-rate.mjs --candidates dir-or-files
//        --against gauntlet[,holdout-official,...] [--games 340] [--player search:20] [--seed 1]
//        [--threads 4] --out results/engine/<name>
// Build the binary first: cd engine && cargo build --release (ENGINE_BIN defaults to
// engine/target/release/teameval). `games` is per team, spread evenly over the lists.
// Writes <out>.tsv (wins/games per team and list), <out>.json and <out>.md.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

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
const cmd = [path.join(tmp, 'teams.txt'), path.join(tmp, 'lists.txt'), `games=${GAMES}`, `threads=${THREADS}`, `player=${PLAYER}`, `seed=${SEED}`, `matrix=${OUT}.tsv`];
console.error(`${BIN} ${cmd.join(' ')}`);
const t0 = Date.now();
const stdout = execFileSync(BIN, cmd, { cwd: ENGINE_DIR, encoding: 'utf8', maxBuffer: 1 << 26, stdio: ['ignore', 'pipe', 'inherit'] });
const L = fs.readFileSync(`${OUT}.tsv`, 'utf8').trim().split('\n').map(l => l.split('\t'));
const lists = L[0].slice(1);
const rows = L.slice(1).map(r => {
	const c = r.slice(1).map(x => x.split('/').map(Number));
	const w = c.reduce((a, x) => a + x[0], 0), n = c.reduce((a, x) => a + x[1], 0), p = w / n;
	const bySet = Object.fromEntries(sets.map(s => { const ids = new Set(files(`meta/${s}`).map(f => path.basename(f, '.txt'))); const cc = c.filter((_, i) => ids.has(lists[i])); const ww = cc.reduce((a, x) => a + x[0], 0), nn = cc.reduce((a, x) => a + x[1], 0); return [s, +(100 * ww / nn).toFixed(1)]; }));
	return { id: r[0], wr: +(100 * p).toFixed(1), sd: +(100 * Math.sqrt(p * (1 - p) / n)).toFixed(1), games: n, bySet, per: Object.fromEntries(lists.map((l, i) => [l, r[i + 1]])) };
}).sort((a, b) => b.wr - a.wr);
const meta = { player: PLAYER, games: GAMES, seed: SEED, against: sets, candidates: cand, seconds: Math.round((Date.now() - t0) / 1000), engineStdout: stdout.trim().split('\n').slice(-20) };
fs.writeFileSync(`${OUT}.json`, JSON.stringify({ ...meta, rows }, null, 1) + '\n');
const md = [`# Engine rating: ${path.basename(OUT)}`, '', `Engine simulator, \`player=${PLAYER}\` on both sides, closed sheets, ${GAMES} games per team over ${lists.length} lists (${sets.join(' + ')}), seed ${SEED}.`, '',
	`| Team | Win rate | ± | ${sets.join(' | ')} |`, `|---|---|---|${sets.map(() => '---').join('|')}|`,
	...rows.map(r => `| ${r.id} | ${r.wr} | ${r.sd} | ${sets.map(s => r.bySet[s]).join(' | ')} |`), ''];
fs.writeFileSync(`${OUT}.md`, md.join('\n'));
console.log(md.slice(4).join('\n'));
fs.rmSync(tmp, { recursive: true, force: true });
