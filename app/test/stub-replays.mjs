// Showdown's replay site for tests: one best-of-three between made-up players, from the two games in fixtures/ (the third is
// the first again), and somebody else's games around it. Loaded with --import it answers the server's fetches; the web
// build's test routes the page's requests to answer().
import { readFileSync } from 'node:fs';

const FORMAT = 'gen9championsvgc2026regmdbo3';
export const ROOM = 2700000010, MATCH = `game-bestof3-${FORMAT}-${ROOM}`, IDS = [11, 25, 40].map(n => `${FORMAT}-27000000${n}`);
const START = [1766000000, 1766000600, 1766001300], END = START.map(t => t + 500);
const fixture = n => readFileSync(new URL(`./fixtures/set-game${n}.log`, import.meta.url), 'utf8');
/** A game's log as Showdown has it: which game of which match, when it ended, and who won. */
export const gameLog = (i, winner, match = MATCH, no = i + 1) => {
  const log = fixture(i === 1 ? 2 : 1).replace(/^\|t:\|\d+/, `|t:|${START[i]}`).replace(/\n\|win\|.*/, `\n|t:|${END[i]}\n|win|${winner}`);
  return log.replace('\n|gametype|', `\n|uhtml|bestof|<h2><strong>Game ${no}</strong> of <a href="/${match}">a best-of-3</a></h2>\n|gametype|`);
};
const WINNERS = ['Alice', 'Bob', 'Alice'];
const other = [5, 12, 30, 44].map((n, i) => ({ uploadtime: START[0] - 900 + i * 700, id: `${FORMAT}-27000000${n}`, format: FORMAT, players: ['Carol', 'Dan'], private: 0, password: null }));
const list = [...IDS.map((id, i) => ({ uploadtime: END[i], id, format: FORMAT, players: ['Alice', 'Bob'], private: 0, password: null })), ...other].sort((a, b) => b.uploadtime - a.uploadtime);

/** {status, body} for an address on replay.pokemonshowdown.com. */
export function answer(url) {
  const u = new URL(url);
  if (/alice|bob/i.test(u.href)) return { status: 400, body: 'A player’s name was sent.' };
  if (u.pathname === '/search.json') return { status: 200, body: JSON.stringify(list.filter(e => e.uploadtime < Number(u.searchParams.get('before') || Infinity) && e.format === u.searchParams.get('format'))) };
  const i = IDS.indexOf(u.pathname.slice(1).replace(/\.json$/, ''));
  return i < 0 ? { status: 404, body: 'Not found' } : { status: 200, body: JSON.stringify({ id: IDS[i], formatid: FORMAT, players: ['Alice', 'Bob'], uploadtime: END[i], log: gameLog(i, WINNERS[i]) }) };
}

if (process.env.STUB_REPLAYS) {
  const real = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const url = String(input?.url ?? input);
    if (!url.startsWith('https://replay.pokemonshowdown.com/')) return real(input, init);
    const { status, body } = answer(url);
    return new Response(body, { status });
  };
}
