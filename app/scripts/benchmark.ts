/**
 * Benchmark: how often does Stockvish pick what strong players actually clicked?
 *
 *   npm run benchmark -- --format gen9championsvgc2026regmc --replays 20 --quality fast
 *   npm run benchmark -- --format gen9championsvgc2026regmd --set ../engine/bench/shared_regmd_30.txt --replays 30 --sheets open
 *
 * Downloads the highest-rated public replays for the format (cached in cache/replays), then for each
 * turn, from the winner's side (or both with --side both), rebuilds the board under closed team
 * sheets, runs the move search and ranks the play that was actually made. Turns where a Pokémon
 * didn't get to act (fainted first, flinched, ...) are skipped, since its choice isn't in the log.
 *
 * Reports top-1 / top-3 agreement for the whole turn, per-Pokémon agreement with the engine's top
 * play, and "regret": how many position points the engine thinks the played move gave up.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { listVgcFormats, getFormat } from '../src/data/formats.ts';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory } from '../src/data/sets.ts';
import { parseReplay, type ReplayData } from '../src/data/replay.ts';
import { inferReplaySets, boardFromReplay, rankOfPlayed, labelMatches } from '../src/engine/replay-board.ts';
import { bestMove, type Quality } from '../src/engine/search.ts';
import { getPool } from '../src/engine/pool.ts';
import { positionLog, canonicalChoice } from '../src/engine/position-log.ts';
import { RustHost } from '../src/engine/rust-host.ts';

const arg = (name: string, def: string) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : def;
};
const formatId = getFormat(arg('format', listVgcFormats().find(f => f.id.includes('regmc'))?.id || listVgcFormats()[0].id)).id;
const count = Number(arg('replays', '20'));
const quality = arg('quality', 'fast') as Quality;
const sides = arg('side', 'winner');
const maxTurns = Number(arg('turns', '99'));
/** closed (default): the engine knows what the player knew. open: both sides' sets, from the log's open team sheets. */
const sheets = arg('sheets', 'closed') as 'open' | 'closed';
/** ts (default): this app's search. rust: the Engine project's WebAssembly build (site/engine), --ms a turn, one thread. */
const engine = arg('engine', 'ts') as 'ts' | 'rust';
const rustMs = Number(arg('ms', '1500'));
/** --prior rust: the TS search with the Engine's human-play model as a prior (weights --prior-opp, --prior-self). */
const priorFrom = arg('prior', '');
const priorOpp = Number(arg('prior-opp', '0.5'));
const priorSelf = Number(arg('prior-self', '0.3'));
const CACHE = path.join(process.env.VGC_CACHE_DIR || path.join(process.cwd(), 'cache'), 'replays');

async function cached(file: string, url: string): Promise<any> {
  const p = path.join(CACHE, file);
  try { return JSON.parse(await readFile(p, 'utf8')); } catch { /* fetch */ }
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const data = await res.json();
  await writeFile(p, JSON.stringify(data));
  return data;
}

async function replaySet(): Promise<string[]> {
  const given = arg('set', '');
  if (given) {
    const text = await readFile(given, 'utf8');
    // A JSON array, or one replay per line: its id or URL first, then anything (e.g. a rating).
    const raw: string[] = text.trim().startsWith('[') ? JSON.parse(text)
      : text.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => l.split(/\s+/)[0]);
    return raw.map(x => x.trim().replace(/^https?:\/\/replay\.pokemonshowdown\.com\//, '').replace(/\.json$/, ''))
      .filter(x => x && !x.startsWith('#')).slice(0, count);
  }
  const setFile = path.join(CACHE, `set-${formatId}-${count}.json`);
  if (!process.argv.includes('--fresh')) {
    try { return JSON.parse(await readFile(setFile, 'utf8')); } catch { /* not frozen yet */ }
  }
  const list: any[] = [];
  for (let page = 1; list.length < count * 1.5 && page <= 4; page++) {
    const more: any[] = await (await fetch(`https://replay.pokemonshowdown.com/search.json?format=${formatId}&sort=rating&page=${page}`)).json();
    list.push(...more);
    if (more.length < 50) break;
  }
  const ids = list.filter(x => !x.password && !x.private).slice(0, count).map(x => x.id);
  await writeFile(setFile, JSON.stringify(ids));
  return ids;
}

/** The Rust engine's ranking in bestMove()'s shape: its choices by value, labelled through positionLog(). */
async function rustBest(host: RustHost, board: Parameters<typeof positionLog>[0], factory: SetFactory) {
  const pos = positionLog(board, factory);
  const t0 = Date.now();
  const out = await host.best(pos, rustMs);
  if (out.error || !out.values) throw new Error(out.error || 'no answer');
  const best = [...out.values].sort((a, b) => b[1] - a[1]).map(([c, v]) => ({
    labels: pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] || [], score: Math.round(v * 1000) / 10,
  }));
  return { best, ms: Date.now() - t0 };
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  const usage = await loadUsage(formatId);
  const factory = new SetFactory(formatId, usage);
  // The replay set is frozen the first time it's fetched (cache/replays/set-<format>-<count>.json), so
  // runs on different days compare the same positions. --fresh refetches the current top games.
  // --set <file> uses a given list instead (one replay id or URL per line, or a JSON array), e.g. the shared set.
  const ids = await replaySet();
  const rust = engine === 'rust' || priorFrom === 'rust' ? new RustHost() : null;
  console.log(`Stockvish benchmark — ${formatId}, ${ids.length} top-rated replays, ${engine === 'rust' ? `Rust engine ${rustMs} ms` : `${quality} search${priorFrom ? ` + ${priorFrom} prior (opp ${priorOpp}, self ${priorSelf})` : ''}`}, ${sides === 'both' ? 'both players' : "winner's side"}, ${sheets} sheets\n`);

  let closedFallback = 0;
  let positions = 0, top1 = 0, top3 = 0, found = 0, monTotal = 0, monAgree = 0, regretSum = 0, regretN = 0, skipped = 0, ms = 0;
  const rows: any[] = [];
  for (const id of ids) {
    let r: ReplayData;
    try {
      const data = await cached(`${id}.json`, `https://replay.pokemonshowdown.com/${id}.json`);
      r = parseReplay(data.log, { id, formatId });
    } catch (e: any) { console.log(`  ${id}: ${e.message}`); continue; }
    const sets = inferReplaySets(r, factory);
    const winnerSide = r.players.indexOf(r.winner || '');
    const who = sides === 'both' ? [0, 1] : winnerSide >= 0 ? [winnerSide] : [0];
    let line = '';
    for (const me of who as (0 | 1)[]) {
      for (let t = 1; t <= Math.min(r.turns.length, maxTurns); t++) {
        const snap = r.turns[t - 1];
        const played = snap.actions[me];
        const actors = snap.sides[me].mons.filter(m => m.slot !== null && !m.fainted).length;
        if (!played.length || played.length < actors) { skipped++; line += '·'; continue; }
        try {
          const mode = sheets === 'open' && r.sets[1 - me] ? 'open' : 'closed';
          if (sheets === 'open' && mode === 'closed') closedFallback++;
          const board = boardFromReplay(r, t, me, sets, mode);
          let prior;
          if (priorFrom === 'rust' && rust) {
            const pos = positionLog(board, factory);
            prior = { opp: await rust.policy(pos, 'opp'), self: await rust.policy(pos, 'self'), oppWeight: priorOpp, selfWeight: priorSelf };
          }
          const res = engine === 'rust' && rust ? await rustBest(rust, board, factory) : await bestMove(board, quality, undefined, { top: 50, prior });
          ms += res.ms;
          positions++;
          const rank = rankOfPlayed(res.best, played);
          if (rank === 0) top1++;
          if (rank >= 0 && rank < 3) top3++;
          if (rank >= 0) { found++; regretSum += Math.max(0, res.best[0].score - res.best[rank].score); regretN++; }
          for (const x of played) { monTotal++; if (res.best[0].labels.some(l => labelMatches(l, x))) monAgree++; }
          line += rank === 0 ? '✔' : rank > 0 && rank < 3 ? '2' : rank > 0 ? 'o' : '✗';
          rows.push({ id, side: me, turn: t, rank, played, engine: res.best[0].labels, score: res.best[0].score, playedScore: rank >= 0 ? res.best[rank].score : null });
        } catch (e: any) { skipped++; line += '!'; if (process.env.VGC_DEBUG) console.log(e); }
      }
    }
    console.log(`  ${id.padEnd(40)} ${line}`);
  }
  getPool().close();
  rust?.close();
  const pct = (a: number, b: number) => b ? `${(a / b * 100).toFixed(1)}%` : '—';
  console.log(`
  ✔ engine's top play · 2 = 2nd/3rd · o = lower in its list · ✗ not considered · · skipped · ! error

  Positions            ${positions} (${skipped} skipped)
  Top-1 agreement      ${pct(top1, positions)}
  Top-3 agreement      ${pct(top3, positions)}
  Considered at all    ${pct(found, positions)}
  Per-Pokémon match    ${pct(monAgree, monTotal)}  (each Pokémon's action vs the engine's top play)
  Avg regret           ${regretN ? (regretSum / regretN).toFixed(2) : '—'} position points (when the played move was ranked)
  Avg search time      ${positions ? (ms / positions / 1000).toFixed(1) : '—'}s
`);
  const out = arg('out', '') || path.join(process.env.VGC_CACHE_DIR || path.join(process.cwd(), 'cache'), `benchmark-${formatId}-${new Date().toISOString().slice(0, 10)}.json`);
  await writeFile(out, JSON.stringify({ formatId, engine, prior: priorFrom ? { from: priorFrom, opp: priorOpp, self: priorSelf } : null, quality: engine === 'rust' ? `${rustMs}ms` : quality, sides, sheets, closedFallback, positions, top1, top3, found, monAgree, monTotal, regret: regretN ? regretSum / regretN : null, rows }, null, 1));
  console.log(`  Details: ${out}`);
  process.exit(0);
}
main().catch(e => { console.error(e); process.exit(1); });
