/**
 * Fair play study, the regulations before Champions: Dragonite can't play them, so the built-in search is the judge,
 * and Champions games by people and by engines are measured the same way to compare with.
 *
 *   npx tsx scripts/fairplay/older.ts [--games 10]     cache/fairplay/older.jsonl, one line a graded turn
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { getPool } from '../../src/engine/pool.ts';
import { loadUsage } from '../../src/data/usage.ts';
import { SetFactory } from '../../src/data/sets.ts';
import { parseReplay } from '../../src/data/replay.ts';
import { reviewGame } from '../../src/engine/review.ts';

const at = process.argv.indexOf('--games'), GAMES = at > 0 ? Number(process.argv[at + 1]) : 10, DIR = 'cache/fairplay/older', OUT = 'cache/fairplay/older.jsonl';
mkdirSync(DIR, { recursive: true });
const pause = () => new Promise(r => setTimeout(r, 1000)), get = async (url: string) => { await pause(); const r = await fetch(url); if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`); return r.json() as any; };
/** The best rated best-of-three games of a format, one per match. */
async function best(format: string): Promise<string[]> {
  const list = `${DIR}/${format}.json`;
  if (!existsSync(list)) writeFileSync(list, JSON.stringify((await get(`https://replay.pokemonshowdown.com/search.json?format=${format}bo3&sort=rating`)).map((x: any) => ({ id: x.id, rating: x.rating, who: [...x.players].sort().join() }))));
  const seen = new Set<string>();
  return JSON.parse(readFileSync(list, 'utf8')).filter((x: any) => !seen.has(x.who) && seen.add(x.who)).slice(0, GAMES).map((x: any) => x.id);
}
const done = new Set(existsSync(OUT) ? readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.end).map(x => x.id) : []);
const bots = JSON.parse(readFileSync('cache/fairplay/bots.json', 'utf8')).filter((m: any) => m.games.length && existsSync(`cache/fairplay/bots/${m.games[0]}.json`) && m.games[0].includes('regmd'));
const every = Math.floor(bots.length / GAMES), id = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const groups: { group: string; format: string; games: { id: string; bot?: string }[] }[] = [];
for (const f of ['gen9vgc2025regi', 'gen9vgc2024regg', 'gen9championsvgc2026regmd']) groups.push({ group: 'people', format: f, games: (await best(f)).map(id => ({ id })) });
groups.push({ group: 'engines', format: 'gen9championsvgc2026regmd', games: Array.from({ length: GAMES }, (_, i) => ({ id: bots[i * every].games[0], bot: bots[i * every].bot })) });
for (const { group, format, games } of groups) {
  const factory = new SetFactory(format, (await loadUsage(format))!);
  for (const g of games) {
    if (done.has(g.id)) continue;
    const file = g.bot ? `cache/fairplay/bots/${g.id}.json` : `${DIR}/${g.id}.json`;
    if (!existsSync(file)) writeFileSync(file, JSON.stringify(await get(`https://replay.pokemonshowdown.com/${g.id}.json`)));
    const r = parseReplay(JSON.parse(readFileSync(file, 'utf8')).log, { id: g.id, formatId: format });
    if (!r.sets[0] || !r.sets[1]) { console.log(g.id, 'has closed sheets'); continue; }
    for (const side of [0, 1] as const) {
      if (g.bot && id(r.players[side]) !== id(g.bot)) continue;
      const v = await reviewGame(r, side, factory, 'fast');
      for (const t of v.turns) if (t.regret !== undefined) appendFileSync(OUT, JSON.stringify({ g: g.id, group, format, side, turn: t.turn, lost: t.regret, best: t.engineScore, rank: t.rank ?? -1 }) + '\n');
      console.log(group, format, g.id, side, v.accuracy, v.turns.filter(t => t.skipped).length, 'skipped,', Math.round(v.ms / 1000), 's');
    }
    appendFileSync(OUT, JSON.stringify({ id: g.id, end: 1 }) + '\n');
  }
}
const rows = readFileSync(OUT, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => !x.end && x.best > 10 && x.best < 90);
for (const { group, format } of groups) {
  const x = rows.filter(r => r.group === group && r.format === format), n = x.length, mean = x.reduce((a, r) => a + r.lost, 0) / n, by = new Map<string, number[]>();
  for (const r of x) by.set(r.g + r.side, [...(by.get(r.g + r.side) || []), r.lost]);
  const each = [...by.values()], error = 2 * Math.sqrt(each.reduce((a, l) => a + (l.reduce((s, y) => s + y - mean, 0)) ** 2, 0)) / n;
  console.log(`${group.padEnd(8)} ${format.padEnd(28)} ${n} open turns, ${by.size} players: gives up ${mean.toFixed(2)} +-${error.toFixed(2)} points a turn, engine's pick ${(100 * x.filter(r => r.rank === 0).length / n).toFixed(0)}%`);
}
getPool().close?.();
process.exit();
