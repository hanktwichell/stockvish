/**
 * What does more thinking time buy? Asks the Rust engine the same positions again and again, at several times, and
 * reports how much its answers vary. Also: one long search against the average of short ones that add up to the same
 * time, which is what the page would show while it thinks.
 *
 *   npx tsx scripts/think-time.ts [--positions 12] [--reps 6]     about 12 minutes on 4 cores; the games are the replays of Reg M-C in cache/replays (npm run benchmark fetches some)
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory } from '../src/data/sets.ts';
import { parseReplay } from '../src/data/replay.ts';
import { inferReplaySets, boardFromReplay } from '../src/engine/replay-board.ts';
import { positionLog, canonicalChoice } from '../src/engine/position-log.ts';
import { mergeAnswers } from '../src/engine/rust-search.ts';
import { RustHost } from '../src/engine/rust-host.ts';

const arg = (n: string, d: number) => { const i = process.argv.indexOf('--' + n); return i > 0 ? Number(process.argv[i + 1]) : d; };
const N = arg('positions', 12), REPS = arg('reps', 6), format = 'gen9championsvgc2026regmc';
const cache = path.join(process.cwd(), 'cache/replays');
const factory = new SetFactory(format, (await loadUsage(format))!);
const ids = (await readdir(cache)).filter(f => f.startsWith(`${format}-`)).sort().map(f => f.replace('.json', ''));
const positions: any[] = [];
for (const [k, id] of ids.entries()) {
  if (positions.length >= N) break;
  try {
    const r = parseReplay(JSON.parse(await readFile(path.join(cache, `${id}.json`), 'utf8')).log, { id, formatId: format });
    const turn = 1 + k % 5;
    if (r.turns.length <= turn) continue;
    positions.push(positionLog(boardFromReplay(r, turn, 0, inferReplaySets(r, factory), 'open'), factory));
  } catch (e: any) { console.log(`${id}: ${e.message}`); }
}
// [ms, how many answers]: 2 s ones also make the averages.
const PLAN: [number, number][] = [[500, REPS * 2], [1500, REPS], [2000, REPS * 5], [4000, REPS], [10000, REPS], [30000, 3]];
const jobs = positions.flatMap((pos, p) => PLAN.flatMap(([ms, n]) => Array.from({ length: n }, (_, i) => ({ pos, p, ms, seed: 1 + i }))));
jobs.sort((a, b) => b.ms - a.ms);
const got: Record<string, any[]> = {};
await Promise.all([0, 1, 2, 3].map(async () => {
  const host = new RustHost();
  for (let j; (j = jobs.shift());) {
    const a = await host.ask({ op: 'best', log: j.pos.log, request: j.pos.request, sheets: j.pos.sheets, teams: j.pos.teams, ms: j.ms, seed: j.seed, top: 300 });
    if (a.error) console.log(`position ${j.p}: ${a.error}`); else (got[`${j.p}|${j.ms}`] ||= []).push(a);
  }
  host.close();
}));
await writeFile('scratch/think-time.json', JSON.stringify(got));

const chunks = (l: any[], n: number) => Array.from({ length: Math.floor(l.length / n) }, (_, i) => mergeAnswers(l.slice(i * n, i * n + n)));
const ways: [string, (p: number) => any[]][] = [
  ...PLAN.map(([ms]) => [`one search of ${ms / 1000} s`, (p: number) => got[`${p}|${ms}`] || []] as [string, (p: number) => any[]]),
  ['2 x 2 s, averaged', p => chunks(got[`${p}|2000`] || [], 2)],
  ['5 x 2 s, averaged', p => chunks(got[`${p}|2000`] || [], 5)],
];
const label = (p: number, c: string) => (positions[p].labels[canonicalChoice(c)] || positions[p].labels[canonicalChoice(c, false)] || [c]).join(' / ');
// The yardstick: every play's mean value over the 10 s and 30 s searches.
const yard = positions.map((_, p) => { const by: Record<string, number[]> = {}; for (const a of [...(got[`${p}|10000`] || []), ...(got[`${p}|30000`] || [])]) for (const [c, v] of a.values) (by[label(p, c)] ||= []).push(v); return Object.fromEntries(Object.entries(by).map(([k, l]) => [k, l.reduce((x, y) => x + y, 0) / l.length])); });
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
console.log(`${positions.length} positions, open sheets, 1 thread\nway                      win chance varies by   same play twice   value given up   from the 10/30 s value`);
for (const [name, of] of ways) {
  const sd: number[] = [], same: number[] = [], lost: number[] = [], off: number[] = [];
  positions.forEach((_, p) => {
    const l = of(p); if (l.length < 2) return;
    const v = l.map(a => 100 * a.value), m = mean(v), picks = l.map(a => label(p, a.choice)), ref = 100 * mean([...(got[`${p}|10000`] || []), ...(got[`${p}|30000`] || [])].map(a => a.value));
    sd.push(v.reduce((t, x) => t + (x - m) ** 2, 0) / (v.length - 1));
    let eq = 0, n = 0; for (let i = 0; i < picks.length; i++) for (let j = 0; j < i; j++) { n++; eq += +(picks[i] === picks[j]); }
    same.push(eq / n); off.push(Math.abs(m - ref));
    const top = Math.max(...Object.values(yard[p]));
    for (const k of picks) if (yard[p][k] !== undefined) lost.push(100 * (top - yard[p][k]));
  });
  console.log(`${name.padEnd(24)} ${`±${Math.sqrt(mean(sd)).toFixed(2)}`.padEnd(22)} ${`${Math.round(100 * mean(same))}%`.padEnd(17)} ${mean(lost).toFixed(2).padEnd(16)} ${mean(off).toFixed(2)}`);
}
process.exit(0);
