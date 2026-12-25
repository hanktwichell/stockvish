/**
 * Fair play study: whole matches in Showdown's simulator in which one player follows Stockvish, knowing what a player
 * knows (their own stat points, their own log), while the check later sees only the public log. The other player draws
 * from the engine's model of human play, so the check's score for them should be about nothing.
 *
 *   npx tsx scripts/fairplay/play.ts SHARD/SHARDS [--matches 48] [--ms 1500] [--share 1]
 *
 * Teams are from tournament sheets; everyone's points are drawn from what people run with that nature. --share .5: the
 * follower asks on half the turns and plays like the other one on the rest. Writes cache/fairplay/sim/*.json and
 * sim-index-SHARE-SHARD.jsonl, one line a match, which `extract.ts sim` reads.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { gunzipSync } from 'node:zlib';
import { Teams, toID, type PokemonSet } from '../../src/ps.ts';
import { loadUsage } from '../../src/data/usage.ts';
import { SetFactory, exportTeam, makeRng, parseSpread } from '../../src/data/sets.ts';
import { parseReplay } from '../../src/data/replay.ts';
import { RustHost } from '../../src/engine/rust-host.ts';

const ps = createRequire(import.meta.url)('pokemon-showdown'), { BattleStream, getPlayerStreams } = ps.default ?? ps;
const [shard, shards] = process.argv[2].split('/').map(Number), opt = (n: string, d: number) => { const i = process.argv.indexOf('--' + n); return i > 0 ? Number(process.argv[i + 1]) : d; };
const MATCHES = opt('matches', 48), MS = opt('ms', 1500), SHARE = opt('share', 1), DIR = 'cache/fairplay', FORMAT = 'gen9championsvgc2026regmd', out = `${DIR}/sim-index-${SHARE}-${shard}.jsonl`;
mkdirSync(`${DIR}/sim`, { recursive: true });
const factory = new SetFactory(FORMAT, (await loadUsage(FORMAT))!), engine = new RustHost(), pick = makeRng(20261225);

// One sheet a team, in an order that is the same for every shard.
const sheets = new Map<string, PokemonSet[]>();
for (const x of JSON.parse(readFileSync(`${DIR}/tour/index.json`, 'utf8'))) {
  if (!x.replay.includes('regmd')) continue;
  for (const team of parseReplay(gunzipSync(readFileSync(`${DIR}/tour/${x.log}`)).toString(), { formatId: FORMAT }).sets) if (team?.length === 6) sheets.set(team.map(s => [s.species, s.item, ...s.moves].join()).sort().join('|'), team);
}
const order = [...sheets.values()].map(t => [pick(), t] as const).sort((a, b) => a[0] - b[0]).map(x => x[1]);

/** The sheet's sets with points drawn from what people run on that Pokémon with that nature. */
function withPoints(team: PokemonSet[], rng: () => number): PokemonSet[] {
  return team.map(set => {
    const all: [string, number][] = (factory as any).chooseEntry(set.species, { item: set.item }, null)?.spreads || [], same = all.filter(([k]) => toID(k.split(':')[0]) === toID(set.nature));
    let left = rng() * same.reduce((a, x) => a + x[1], 0);
    const one = same.find(x => (left -= x[1]) <= 0);
    return { ...set, level: 50, evs: one ? parseSpread(one[0], true).evs : factory.likelySpread(set.species, { item: set.item, nature: set.nature }) };
  });
}
const guess = (team: PokemonSet[]) => team.map(s => ({ ...s, evs: factory.likelySpread(s.species, { item: s.item, nature: s.nature }) }));
const bare = (team: PokemonSet[]) => Teams.pack(team.map(s => ({ ...s, name: '', evs: undefined as any, ivs: undefined as any })));

/** Plays one game; returns the public log and the winner's side. */
async function game(teams: [PokemonSet[], PokemonSet[]], follower: 0 | 1, seed: number): Promise<{ log: string; winner: number }> {
  const streams = getPlayerStreams(new BattleStream()), rng = makeRng(seed), pub: string[] = [];
  let winner = -1, asked = 0;
  const show = teams.map((t, i) => `|showteam|p${i + 1}|${bare(t)}`);
  const player = async (side: 0 | 1) => {
    const log: string[] = [], stream = streams[`p${side + 1}`], paste = [0, 1].map(s => exportTeam(s === side ? teams[s] : guess(teams[s])));
    let request: any = null, errors = 0;
    for await (const chunk of stream) {
      for (const line of chunk.split('\n')) {
        if (line.startsWith('|request|')) { const q = JSON.parse(line.slice(9) || 'null'); if (q && !q.wait) request = q; continue; }
        if (line.startsWith('|error|')) { if (++errors > 5) throw new Error(line); void stream.write('default'); continue; }
        if (/^\|(win|tie)\b/.test(line)) return;
        log.push(line);
        if (line.startsWith('|teampreview')) log.push(...show);
      }
      if (!request || !log.some(l => l.startsWith('|poke|'))) continue;
      const q = { log: log.join('\n'), request, sheets: 'open', teams: paste }, turn = !request.teamPreview && !request.forceSwitch, human = turn && (side !== follower || rng() >= SHARE);
      request = null;
      let choice: string | undefined;
      if (human) { const a = await engine.ask({ op: 'policy', who: 'self', ...q, top: 400 }), p: [string, number][] = a.policy || []; let left = rng() * p.reduce((s, x) => s + x[1], 0); choice = (p.find(x => (left -= x[1]) <= 0) || p[0])?.[0]; }
      if (!choice) { asked++; choice = (await engine.ask({ op: 'best', ...q, ms: turn ? MS : 300, seed: seed * 31 + asked, top: 5 })).choice; }
      void stream.write(choice || 'default');
    }
  };
  const watch = (async () => { for await (const chunk of streams.spectator) for (const line of chunk.split('\n')) { pub.push(line); if (line.startsWith('|teampreview')) pub.push(...show); if (line.startsWith('|win|')) winner = line === '|win|Follower' ? follower : 1 - follower; if (/^\|(win|tie)\b/.test(line)) return; } })();
  const name = (s: number) => s === follower ? 'Follower' : 'Person';
  void streams.omniscient.write(`>start ${JSON.stringify({ formatid: FORMAT, seed: [seed, 2, 3, 4] })}\n>player p1 ${JSON.stringify({ name: name(0), team: Teams.pack(teams[0]) })}\n>player p2 ${JSON.stringify({ name: name(1), team: Teams.pack(teams[1]) })}`);
  let timer: any;
  await Promise.race([Promise.all([player(0), player(1), watch]), new Promise((_, no) => { timer = setTimeout(() => no(new Error('timeout')), 300000); })]);
  clearTimeout(timer);
  return { log: pub.join('\n'), winner };
}

const done = new Set(existsSync(out) ? readFileSync(out, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l).k) : []);
for (let k = shard; k < MATCHES; k += shards) {
  if (done.has(k)) continue;
  try {
    const rng = makeRng(1000 + k), teams = [0, 1].map(i => withPoints(order[(2 * k + i) % order.length], rng)) as [PokemonSet[], PokemonSet[]], ids: string[] = [], wins = [0, 0], follower = (k % 2) as 0 | 1;
    for (let g = 0; g < 3 && Math.max(...wins) < 2; g++) {
      const id = `${FORMAT}bo3-sim${SHARE * 100}x${k}x${g + 1}`, r = await game(teams, follower, 7000 + 10 * k + g);
      writeFileSync(`${DIR}/sim/${id}.json`, JSON.stringify({ id, log: r.log })); ids.push(id); if (r.winner >= 0) wins[r.winner]++;
    }
    appendFileSync(out, JSON.stringify({ k, share: SHARE, games: ids, follower, won: wins[follower] > wins[1 - follower] }) + '\n');
    console.log(`match ${k}: follower ${wins[follower]}-${wins[1 - follower]}`);
  } catch (e: any) { console.log(`match ${k} failed: ${e.message}`); }
}
engine.close(); console.log('finished'); process.exit();
