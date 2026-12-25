/**
 * Fair play study, step 1: every decision of many logged games, with the engine's values and the model of human play.
 *
 *   npx tsx scripts/fairplay/extract.ts tour|bots|ladder|external|closed|sim SHARD/SHARDS [--games N] [--regs regmd,regmc]
 *
 * Reads cache/fairplay (tour: the claude/tournament-logs branch; bots: our own bots' best-of-three games; ladder: the
 * best rated best-of-three games; external: best-of-three games of bots we didn't write, their side only;
 * closed: best-of-one games with closed sheets, by two such bots and by the best rated people; sim: play.ts's matches) and appends to cache/fairplay/out/SOURCE-SHARD.jsonl, one line a decision; games
 * already there are skipped. Player names stay out of it: players are scrambled labels.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { loadUsage } from '../../src/data/usage.ts';
import { SetFactory } from '../../src/data/sets.ts';
import { parseReplay } from '../../src/data/replay.ts';
import { toID } from '../../src/ps.ts';
import { RustHost } from '../../src/engine/rust-host.ts';
import { decisionAt, freesChoice, MatchGuesses } from '../../src/engine/decisions.ts';

const [source, shardText] = process.argv.slice(2), [shard, shards] = shardText.split('/').map(Number);
const opt = (n: string, d: string) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : d; };
const DIR = 'cache/fairplay', LOOKS = Number(opt('looks', '2')), MS = Number(opt('ms', '300')), regs = opt('regs', 'regmb,regmc,regmd').split(',');
const hash = (s: string) => createHash('sha256').update('fairplay' + toID(s)).digest('hex').slice(0, 10);
interface Game { id: string; /** Judge this player only. */ only?: string; order: string; log: () => string; meta: (p: [string, string]) => object; /** The other games of its match, itself included, in order. */ mates: () => string[] }
const json = (f: string) => JSON.parse(readFileSync(f, 'utf8'));
let games: Game[] = [];
const text = (f: string) => f.endsWith('.gz') ? gunzipSync(readFileSync(f)).toString() : json(f).log as string;
const index = source === 'tour' ? json(`${DIR}/tour/index.json`) : [], links = source === 'ladder' ? json(`${DIR}/people.json`) : {};
for (const x of index) games.push({ id: x.replay, order: (Math.min(x.placing.p1 || 999, x.placing.p2 || 999) > 8 ? '1' : '0') + hash(x.match), // the top finishers' games first
  log: () => text(`${DIR}/tour/${x.log}`),
  mates: () => index.filter((y: any) => y.match === x.match).sort((a: any, b: any) => a.game - b.game).map((y: any) => `${DIR}/tour/${y.log}`),
  meta: () => ({ match: x.match, game: x.game, date: x.date, event: x.event_id, phase: x.phase, players: ['p1', 'p2'].map(p => x.placing[p] ? `${x.event_id.slice(-6)}:${x.placing[p]}` : `${x.match}:${p}`), place: [x.placing.p1, x.placing.p2] }) });
if (source === 'bots') json(`${DIR}/bots.json`).forEach((m: any, k: number) => m.games.forEach((id: string, g: number) => { const f = `${DIR}/bots/${id}.json`; if (existsSync(f)) games.push({ id, order: String(k).padStart(5, '0'), log: () => text(f), mates: () => m.games.map((x: string) => `${DIR}/bots/${x}.json`).filter(existsSync),
  meta: p => { const us = toID(p[0]) === toID(m.bot) ? 0 : 1; return { match: m.match, game: g + 1, players: p.map(hash), kind: [0, 1].map(s => s === us ? m.engine : m.oppBot ? 'otherbot' : 'unknown'), version: m.version, ratings: us ? [m.oppRating, m.rating] : [m.rating, m.oppRating] }; } }); }));
if (source === 'ladder') for (const f of readdirSync(`${DIR}/ladder`)) games.push({ id: f.slice(0, -5), order: hash(f), log: () => text(`${DIR}/ladder/${f}`),
  mates: () => links[f.slice(0, -5)].match ? readdirSync(`${DIR}/ladder`).filter(x => links[x.slice(0, -5)]?.match === links[f.slice(0, -5)].match).sort().map(x => `${DIR}/ladder/${x}`) : [`${DIR}/ladder/${f}`], meta: p => ({ players: p.map(hash) }) });
if (source === 'external') json(`${DIR}/external-index.json`).forEach((m: any, k: number) => { const have = m.games.map((x: string) => `${DIR}/external/${x}.json`).filter(existsSync); m.games.forEach((id: string, g: number) => { const f = `${DIR}/external/${id}.json`; if (existsSync(f)) games.push({ id, only: m.bot, order: String(k).padStart(5, '0'), log: () => text(f), mates: () => have,
  meta: p => ({ match: 'ext-' + m.games[0], game: g + 1, players: p.map(hash), kind: p.map(n => toID(n) === toID(m.bot) ? 'outside' : 'unknown'), version: m.key, ratings: ['p1', 'p2'].map(x => Number(text(f).match(new RegExp(`^\\|player\\|${x}\\|[^|]*\\|[^|]*\\|(\\d+)`, 'm'))?.[1] || 0)) }) }); }); });
if (source === 'closed') json(`${DIR}/closed-index.json`).forEach((x: any, k: number) => { const f = `${DIR}/${x.dir}/${x.id}.json`; if (existsSync(f)) games.push({ id: x.id, only: x.bot, order: String(k).padStart(5, '0'), log: () => text(f), mates: () => [f],
  meta: p => ({ match: x.id, game: 1, players: p.map(hash), kind: p.map(n => !x.bot ? 'person' : toID(n) === toID(x.bot) ? 'outside' : 'unknown'), version: x.key, ratings: ['p1', 'p2'].map(s => Number(text(f).match(new RegExp(`^\\|player\\|${s}\\|[^|]*\\|[^|]*\\|(\\d+)`, 'm'))?.[1] || 0)) }) }); });
if (source === 'sim') for (const f of readdirSync(DIR).filter(f => f.startsWith('sim-index-'))) for (const l of readFileSync(`${DIR}/${f}`, 'utf8').split('\n').filter(Boolean)) { const m = JSON.parse(l), files = m.games.map((x: string) => `${DIR}/sim/${x}.json`); m.games.forEach((id: string, g: number) => games.push({ id, order: String(m.k).padStart(5, '0') + m.share, log: () => text(files[g]), mates: () => files,
  meta: () => ({ match: `sim${m.share}-${m.k}`, game: g + 1, players: [0, 1].map(s => `sim${m.share}-${m.k}-${s}`), kind: [0, 1].map(s => s === m.follower ? m.share === 1 ? 'follower' : 'half follower' : 'simulated person') }) })); }
games = games.filter(g => regs.some(r => g.id.includes(r))).sort((a, b) => a.order.localeCompare(b.order)).slice(0, Number(opt('games', '99999'))).filter((_, i) => i % shards === shard);

mkdirSync(`${DIR}/out`, { recursive: true });
const out = `${DIR}/out/${source}-${shard}.jsonl`, done = new Set(existsSync(out) ? readFileSync(out, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.end).map(x => x.g) : []);
const engine = new RustHost(), factories = new Map<string, SetFactory>();
const bits = (labels: string[]) => { let sw = 0, pr = 0, mega = 0; for (const l of labels) { if (/: switch to /.test(l)) sw++; if (/: (Mega Evolve \+ )?(Protect|Detect|Spiky Shield|King's Shield|Baneful Bunker|Silk Trap|Burning Bulwark)\b/.test(l)) pr++; if (/Mega Evolve \+/.test(l)) mega = 1; } return sw + 4 * pr + 16 * mega; };
const t0 = Date.now(); let n = 0;
for (const [i, g] of games.entries()) {
  if (done.has(g.id)) continue;
  const formatId = g.id.split('-')[0].replace(/bo3$/, ''), lines: string[] = [], skips: Record<string, number> = {};
  try {
    if (!factories.has(formatId)) factories.set(formatId, new SetFactory(formatId, (await loadUsage(formatId))!));
    const factory = factories.get(formatId)!, r = parseReplay(g.log(), { id: g.id, formatId });
    if (source !== 'closed' && (!r.sets[0] || !r.sets[1])) throw new Error('no open team sheets');
    // What the match has shown of everyone's stat points so far, this game's earlier turns included.
    const mates = g.mates().map(f => f.includes(g.id) ? r : parseReplay(text(f), { formatId })), known = new MatchGuesses(mates, factory, LOOKS, [...g.order].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7)), nth = mates.indexOf(r), meta = g.meta(r.players), won = r.players.indexOf(r.winner || '');
    for (const turn of r.turns) for (const side of [0, 1] as const) {
      if (g.only && toID(r.players[side]) !== toID(g.only)) continue;
      const d = await decisionAt(engine, r, turn.turn, side, known.at(nth, turn.turn, side), factory, { looks: LOOKS, ms: MS, seed: 11 }).catch(e => ({ skipped: String(e.message).slice(0, 80) }));
      if ('skipped' in d) { skips[d.skipped] = (skips[d.skipped] || 0) + 1; continue; }
      n++;
      lines.push(JSON.stringify({ g: g.id, t: d.turn, s: side, w: +d.whole, b: +d.best.toFixed(4), y: d.played, lock: d.locked.length,
        v: d.plays.map(p => p.value === undefined ? -1 : Math.round(p.value * 1e4)), m: d.plays.map(p => Math.round(p.mix * 1e3)), h: d.plays.map(p => Math.round(p.human * 1e5)), k: d.plays.map(p => bits(p.labels) + (freesChoice(d, p.labels) ? 32 : 0)) }));
    }
    lines.push(JSON.stringify({ g: g.id, end: 1, reg: formatId, won, turns: r.turns.length, skips, src: source, ...meta }));
  } catch (e: any) { lines.push(JSON.stringify({ g: g.id, end: 1, error: e.message })); }
  appendFileSync(out, lines.join('\n') + '\n');
  if (i % 10 === 0) console.log(`${source} ${shardText}: game ${i + 1} of ${games.length}, ${n} decisions, ${Math.round((Date.now() - t0) / 1000)} s`);
}
engine.close(); console.log('finished');
