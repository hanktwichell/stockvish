// A whole best-of-three from one of its games or its match link: the reading of the logs, and where the others are looked for.
import assert from 'node:assert/strict';
import { findMatch, gameHead, splitSources, type Entry, type Load } from '../src/data/match.ts';
import { MATCH_LINK, REPLAY_LINK } from '../src/data/replay.ts';
// @ts-ignore a plain module, shared with the browser test
import { answer, gameLog, IDS, MATCH } from './stub-replays.mjs';

const asked: string[] = [];
const get = async (path: string) => {
  asked.push(path);
  const r = answer(`https://replay.pokemonshowdown.com/${path}`);
  if (r.status !== 200) throw Object.assign(new Error(`HTTP ${r.status}`), { status: r.status });
  return JSON.parse(r.body);
};
const load: Load = async s => (s.includes('\n|') ? { log: s } : get(`${REPLAY_LINK.exec(s)![1]}.json`));
const find = (format: string, before: number): Promise<Entry[]> => get(`search.json?format=${format}&before=${before}`);
const NOW = 1766090000;
const match = async (sources: string[], o: { load?: Load; find?: typeof find; now?: number } = {}) => { asked.length = 0; const m = await findMatch(sources, o.load || load, o.find || find, o.now ?? NOW); return { ...m, nos: m.games.map(g => g.no), ids: m.games.map(g => g.id) }; };

// The links.
assert.equal(REPLAY_LINK.exec('https://replay.pokemonshowdown.com/gen9vgc2024regg-123?p2')![1], 'gen9vgc2024regg-123');
assert.equal(REPLAY_LINK.exec('https://play.pokemonshowdown.com/battle-gen9vgc2024regg-123-abcpw')![1], 'gen9vgc2024regg-123-abcpw');
assert.equal(REPLAY_LINK.exec('smogtours-gen9vgc2024regg-123.json')![1], 'smogtours-gen9vgc2024regg-123');
assert.equal(REPLAY_LINK.test(`https://play.pokemonshowdown.com/${MATCH}`), false);
assert.deepEqual(MATCH_LINK.exec(`https://play.pokemonshowdown.com/${MATCH}`)!.slice(1), [MATCH, 'gen9championsvgc2026regmdbo3', '2700000010']);
assert.deepEqual(splitSources(`game 1: https://replay.pokemonshowdown.com/${IDS[0]}\n${IDS[1]}, ${IDS[0]}`), [`https://replay.pokemonshowdown.com/${IDS[0]}`, IDS[1], IDS[0]]);
assert.deepEqual(splitSources('|t:|1\n|player|p1|A'), ['|t:|1\n|player|p1|A']);
assert.deepEqual(splitSources(' nonsense here '), ['nonsense here']);

// What a log says.
const head = gameHead(gameLog(1, 'Bob'));
assert.deepEqual([head.match, head.no, head.of, head.players, head.winner, head.start, head.end], [MATCH, 2, 3, ['Alice', 'Bob'], 'Bob', 1766000600, 1766001100]);
assert.equal(gameHead('|player|p1|A||\n|win|A').match, null);

// From any game, from the match's link, from a log: all three, in order. No name is ever sent (the stub refuses one).
for (const s of [...IDS, `https://play.pokemonshowdown.com/${MATCH}`, gameLog(1, 'Bob')]) {
  const m = await match([s]);
  assert.deepEqual([m.nos, m.missing, m.open, m.trouble], [[1, 2, 3], [], false, undefined], s.slice(0, 80));
  assert.ok(asked.length <= 8, `${asked.length} requests`);
}
// Won in two: a third isn't looked for.
const two: Load = async s => { const r = await load(s); return { ...r, log: r.log.replace('|win|Bob', '|win|Alice') }; };
const won = await match([IDS[1]], { load: two });
assert.deepEqual([won.nos, won.missing, won.open], [[1, 2], [], false]);
assert.ok(!asked.some(a => a.startsWith('search')), 'nothing to search for');
// The first game's number isn't always the next one.
const later: Load = async s => (s === IDS[0] ? Promise.reject(Object.assign(new Error('no'), { status: 404 })) : s === IDS[0].replace(/11$/, '12') ? load(IDS[0]) : load(s));
assert.deepEqual((await match([IDS[1]], { load: later })).nos, [1, 2, 3]);
// Not public: says which.
const without = (...ns: number[]) => ({
  load: (async s => (ns.some(n => IDS[n - 1] === s) ? Promise.reject(Object.assign(new Error('no'), { status: 404 })) : load(s))) as Load,
  find: async (f: string, b: number) => (await find(f, b)).filter(e => !ns.some(n => IDS[n - 1] === e.id)),
});
assert.deepEqual((({ nos, missing, open }) => [nos, missing, open])(await match([IDS[2]], without(2))), [[1, 3], [2], false]);
assert.deepEqual((({ nos, missing, open }) => [nos, missing, open])(await match([IDS[2]], without(1, 2))), [[3], [1, 2], false]);
assert.deepEqual((({ nos, missing, open }) => [nos, missing, open])(await match([IDS[0]], without(3))), [[1, 2], [3], true]);
await assert.rejects(match([MATCH], without(1)), /no public replay of its first game/);
// Still being played: it doesn't look into the future.
await match([IDS[0]], { ...without(2, 3), now: 1766000560 });
assert.equal(asked.filter(a => a.startsWith('search')).length, 1);
// The search is down: what there is, and why.
const down = await match([IDS[0]], { find: async () => { throw new Error('HTTP 500'); } });
assert.deepEqual([down.nos, down.missing, down.trouble], [[1], [2], 'HTTP 500']);
// A private game's link has a password, and so do the others: nothing to look for, but together they work.
const hidden: Load = async s => ({ ...await load(s.replace(/-\w+pw$/, '')), id: s });
assert.deepEqual((await match([`${IDS[0]}-abcpw`], { load: hidden })).missing, [2]);
assert.equal(asked.length, 1);
assert.deepEqual((await match([`${IDS[2]}-abcpw`, `${IDS[0]}-defpw`, `${IDS[1]}-ghipw`], { load: hidden })).nos, [1, 2, 3]);
// The same two, match after match: the next match's games aren't this one's.
const again = 'game-bestof3-gen9championsvgc2026regmdbo3-2700000050', NEXT = 'gen9championsvgc2026regmdbo3-2700000051';
const more: Load = async s => (s === NEXT ? { log: gameLog(2, 'Bob', again, 1), id: NEXT } : load(s));
const both = await match([IDS[0]], { load: more, find: async (f, b) => [{ id: NEXT, uploadtime: 1766001200, players: ['Alice', 'Bob'] }, ...await find(f, b)].filter(e => e.uploadtime < b).sort((x, y) => y.uploadtime - x.uploadtime) });
assert.deepEqual(both.ids, IDS);
await assert.rejects(match([IDS[0], NEXT], { load: more }), /different matches/);
// Single battles between the same two, pasted together: a set, in the order played, with nothing looked for.
const single = (i: number) => gameLog(i, 'Alice').replace(/\n\|uhtml\|bestof.*/, '');
const alone: Load = async s => ({ log: single(IDS.indexOf(s)), id: s });
const set = await match([IDS[1], IDS[0]], { load: alone });
assert.deepEqual([set.ids, set.nos, set.match, set.missing], [[IDS[0], IDS[1]], [1, 2], null, []]);
await assert.rejects(match([IDS[0], IDS[1]], { load: async s => ({ log: s === IDS[1] ? single(1).replaceAll('Bob', 'Eve') : single(0) }) }), /same two players/);
console.log('Match tests passed.');
