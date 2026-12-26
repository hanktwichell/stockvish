/**
 * Fair play study, step 1b: what an engine would have told each tournament player to do, for simulating help.
 *
 *   npx tsx scripts/fairplay/advice.ts SHARD/SHARDS [--games N] [--ms 1000]     reads cache/fairplay/out/tour-*.jsonl
 *
 * A separate, longer look with its own seed and everyone's usual stat points, as somebody asking Stockvish during a
 * game would get. Appends {g, t, s, y} to cache/fairplay/advice-SHARD.jsonl: y is the advised play's place in the
 * decision's list of plays, and v what the look thought of every play in that list (0-10000, -1 if it has no value),
 * for people who ask only on big decisions or pick among several good plays.
 */
import { appendFileSync, existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { loadUsage } from '../../src/data/usage.ts';
import { SetFactory } from '../../src/data/sets.ts';
import { parseReplay } from '../../src/data/replay.ts';
import { RustHost } from '../../src/engine/rust-host.ts';
import { boardFromReplay, inferReplaySets } from '../../src/engine/replay-board.ts';
import { canonicalChoice, labelKey, positionLog } from '../../src/engine/position-log.ts';

const [shard, shards] = process.argv[2].split('/').map(Number), opt = (n: string, d: number) => { const i = process.argv.indexOf('--' + n); return i > 0 ? Number(process.argv[i + 1]) : d; }, limit = opt('games', 1e9), ms = opt('ms', 1000);
const DIR = 'cache/fairplay', out = `${DIR}/advice-${ms}-${shard}.jsonl`;
const lines = (f: string) => readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const rows = readdirSync(`${DIR}/out`).filter(f => f.startsWith('tour-')).sort().flatMap(f => lines(`${DIR}/out/${f}`));
const files = new Map(JSON.parse(readFileSync(`${DIR}/tour/index.json`, 'utf8')).map((x: any) => [x.replay, x.log]));
const done = new Set(existsSync(out) ? lines(out).map(x => x.g) : []);
const engine = new RustHost(), factories = new Map<string, SetFactory>();
const games = [...new Set(rows.filter(r => r.end && !r.error).map(r => r.g as string))].slice(0, limit).filter((_, i) => i % shards === shard);
for (const [i, g] of games.entries()) {
  if (done.has(g)) continue;
  const formatId = g.split('-')[0].replace(/bo3$/, '');
  if (!factories.has(formatId)) factories.set(formatId, new SetFactory(formatId, (await loadUsage(formatId))!));
  const factory = factories.get(formatId)!, r = parseReplay(gunzipSync(readFileSync(`${DIR}/tour/${files.get(g)}`)).toString(), { id: g, formatId }), sets = inferReplaySets(r, factory), found: string[] = [];
  for (const d of rows.filter(x => x.g === g && !x.end)) {
    try {
      const pos = positionLog(boardFromReplay(r, d.t, d.s, sets, 'open'), factory);
      const a = await engine.ask({ op: 'best', log: pos.log, request: pos.request, sheets: 'open', teams: pos.teams, ms, seed: 4242, top: 600, plays: Object.keys(pos.labels) });
      const key = (c: string) => { const l = pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)]; return l && labelKey(l); };
      const legal = [...new Set(Object.values(pos.labels).map(labelKey))], l = key(a.choice), v = legal.map(() => -1);
      for (const [c, x] of a.values || []) { const i = legal.indexOf(key(c)!); if (i >= 0) v[i] = Math.max(v[i], Math.round(x * 1e4)); }
      if (l && legal.length === d.v.length) found.push(JSON.stringify({ g, t: d.t, s: d.s, y: legal.indexOf(l), v }));
    } catch { /* no advice for this one */ }
  }
  appendFileSync(out, found.join('\n') + '\n');
  if (i % 10 === 0) console.log(`game ${i + 1} of ${games.length}`);
}
engine.close(); console.log('finished');
