/**
 * A whole best-of-three from one of its games, or from the link of the match room.
 *
 * Showdown keeps a replay of each game and none of the match. Each game's log names its match and says which game it is.
 * The first game's number is the one after the match's (756 of 763 matches looked at; two or three after in 5 more).
 * The others are looked for in the replay search by format and time only, so no player's name is sent: a game's replay is
 * uploaded as it ends, and the next game starts right after.
 */
import { loadReplaySource, MATCH_LINK, REPLAY_LINK } from './replay.ts';

const SHOWDOWN = 'https://replay.pokemonshowdown.com';

/** What a log says about the match it belongs to. */
export interface GameHead {
  /** The match room, like game-bestof3-gen9championsvgc2026regmdbo3-2733711832; none for a single battle. */
  match: string | null;
  /** Which game of the match, from 1. */
  no: number | null;
  /** How many it is the best of. */
  of: number;
  players: [string, string];
  teams: [string, string];
  winner: string | null;
  /** When it started and ended, in seconds. */
  start: number | null;
  end: number | null;
}

export interface MatchGame extends GameHead { source: string; id?: string }
export interface Match {
  match: string | null;
  of: number;
  /** In the order they were played. */
  games: MatchGame[];
  /** Games that were played, or may have been, and weren't found. */
  missing: number[];
  /** Whether a game after the found ones must have been played (or the match was left): nobody has won it yet. */
  open: boolean;
  /** Why some weren't found, when it isn't that they're not public. */
  trouble?: string;
}

type Raw = { log: string; id?: string };
export type Load = (source: string) => Promise<Raw>;
export interface Entry { id: string; uploadtime: number; players: string[]; private?: number | boolean; password?: string | null }
/** Public replays of a format uploaded before a time, newest first. */
export type Search = (format: string, before: number) => Promise<Entry[]>;

const user = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '');
const pair = (players: string[]) => players.map(user).sort().join('|');

export function gameHead(log: string): GameHead {
  const best = /^\|(?:uhtml|html)\|(?:bestof\|)?.*?Game (\d+)<\/strong> of <a href="[^"]*?\/?(game-bestof(\d+)-[a-z0-9-]+)"/m.exec(log);
  const players: [string, string] = ['', ''], teams: [string[], string[]] = [[], []];
  let winner: string | null = null, start: number | null = null, end: number | null = null;
  for (const line of log.split('\n')) {
    const [, cmd, a = '', b = ''] = line.trim().split('|');
    if (cmd === 'player' && b) players[a === 'p2' ? 1 : 0] = b;
    else if (cmd === 'poke') teams[a === 'p2' ? 1 : 0].push(user(b.split(',')[0]));
    else if (cmd === 'win') winner = a || null;
    else if (cmd === 't:' && Number(a)) { start ??= Number(a); end = Number(a); }
  }
  return { match: best?.[2] ?? null, no: best ? Number(best[1]) : null, of: best ? Number(best[3]) : 3, players, teams: teams.map(t => t.sort().join(',')) as [string, string], winner, start, end };
}

/** The links and ids in the box, or the one log. */
export function splitSources(text: string): string[] {
  const t = text.trim();
  if (t.includes('\n|') || t.startsWith('|')) return [t];
  const found = t.split(/[\s,]+/).filter(x => MATCH_LINK.test(x) || REPLAY_LINK.test(x));
  return found.length ? [...new Set(found)] : [t];
}

/** The first game of a match room, by its number. Null when it has no public replay. */
export async function firstGame(link: string, load: Load): Promise<(Raw & { source: string }) | null> {
  const m = MATCH_LINK.exec(link)!;
  for (let n = 1; n <= 3; n++) {
    const id = `${m[2]}-${Number(m[3]) + n}`;
    const raw = await load(id).catch(gone);
    // On a side server the ids start with its name, and the links in the logs don't.
    if (raw && sameRoom(gameHead(raw.log).match, m[1])) return { ...raw, source: id };
  }
  return null;
}
const sameRoom = (a: string | null, b: string) => !!a && a.replace(/^game-bestof\d+-/, '') === b.replace(/^game-bestof\d+-(?:[a-z0-9]+-(?=gen))?/, '');
/** Not there is an answer; anything else is trouble. */
const gone = (e: any): null => { if (e?.status === 404) return null; throw e; };

export const search: Search = async (format, before) => {
  const r = await fetch(`${SHOWDOWN}/search.json?format=${format}&before=${Math.ceil(before)}`);
  if (!r.ok) throw new Error(`Showdown's replay search failed (HTTP ${r.status}).`);
  return r.json() as Promise<Entry[]>;
};

/** Who has won it, once someone has enough wins in the games up to `upTo`. */
function decided(games: Map<number, MatchGame>, of: number): boolean {
  const wins = new Map<string, number>();
  for (const g of games.values()) if (g.winner) wins.set(user(g.winner), (wins.get(user(g.winner)) || 0) + 1);
  return Math.max(0, ...wins.values()) > of / 2;
}

const MIN = 60;
/** How long after a game the next one's end is looked for, and how many searches one match may take. */
const LATER = 45 * MIN, SEARCHES = 12;

/** All the games that can be found of the match these belong to. */
export async function findMatch(sources: string[], load: Load = loadReplaySource, find: Search = search, now = Date.now() / 1000): Promise<Match> {
  const given: MatchGame[] = [];
  for (const source of sources) {
    const raw = MATCH_LINK.test(source) ? await firstGame(source, load) : { ...await load(source), source };
    if (!raw) throw new Error(NOT_PUBLIC);
    given.push({ ...gameHead(raw.log), source: raw.source, id: raw.id });
  }
  const lead = given[0];
  if (!given.every(g => pair(g.players) === pair(lead.players))) throw new Error('Those games aren’t all between the same two players. Paste the games of one match.');
  if (!lead.match) {
    // Single battles, played as a set: in the order they were played, and there's nothing to look for.
    const games = given.length > 1 ? [...given].sort((a, b) => (a.start || 0) - (b.start || 0)).map((g, i) => ({ ...g, no: i + 1 })) : given;
    return { match: null, of: 3, games, missing: [], open: false };
  }
  if (!given.every(g => g.match === lead.match)) throw new Error('Those games are from different matches. Paste the games of one match.');

  const { match, of } = lead, games = new Map(given.map(g => [g.no!, g]));
  const done = (trouble?: string): Match => {
    const last = Math.max(...games.keys()), missing = Array.from({ length: last }, (_, i) => i + 1).filter(n => !games.has(n)), open = !missing.length && last < of && !decided(games, of);
    return { match, of, games: [...games.keys()].sort((a, b) => a - b).map(n => games.get(n)!), missing: open ? [last + 1] : missing, open, ...(trouble ? { trouble } : {}) };
  };
  const [, format, tail] = /^((?:[a-z0-9]+-)?gen[a-z0-9]+)-\d+(-[a-z0-9]+)?$/.exec(lead.id || '') || [, MATCH_LINK.exec(match!)![2]];
  // A private game has a password in its link, and the match's other games have their own: the search doesn't list them.
  if (tail) return done();

  const room = Number(MATCH_LINK.exec(match!)![3]), tried = new Set<string>();
  let searches = 0;
  const add = (raw: Raw, source: string) => {
    const g = { ...gameHead(raw.log), source, id: raw.id };
    if (g.match !== match || !g.no || games.has(g.no)) return false;
    games.set(g.no, g);
    return true;
  };
  /** Look through what was uploaded between two times (seconds), latest first, for game `no`. */
  const walk = async (no: number, from: number, to: number) => {
    for (let before = to; searches < SEARCHES;) {
      searches++;
      const page = await find(format!.replace(/^.*-/, ''), before);
      const near = page.filter(e => e.uploadtime >= from && !e.private && !e.password && pair(e.players) === pair(lead.players) && Number(/-(\d+)$/.exec(e.id)?.[1]) > room && !tried.has(e.id));
      // Two people who play match after match: the search can list several of theirs, so the earliest first.
      for (const e of near.reverse()) {
        tried.add(e.id);
        const raw = await load(e.id).catch(gone);
        if (raw) add(raw, e.id);
        if (games.has(no)) return true;
      }
      const oldest = page.at(-1)?.uploadtime;
      if (!oldest || oldest < from || oldest >= before) return false;
      before = oldest;
    }
    return false;
  };
  try {
    if (!games.has(1)) { const raw = await firstGame(`game-bestof${of}-${format}-${room}`, load); if (raw) add(raw, raw.source); }
    for (let no = 1; no <= of && !(games.size === no - 1 && decided(games, of)); no++) {
      if (games.has(no)) continue;
      const after = games.get(no - 1), next = [...games.values()].filter(g => g.no! > no).sort((a, b) => a.no! - b.no!)[0];
      if (next) {
        // It ended just before the next one started, unless more than one is missing between.
        if (next.start) await walk(no, after?.end ?? next.start - LATER / 3, next.start + MIN);
        continue;
      }
      if (!after?.end) break;
      let found = false;
      for (let from = after.end; !found && from < Math.min(now, after.end + LATER); from += 10 * MIN) found = await walk(no, from, from + 10 * MIN);
      if (!found) break;
    }
  } catch (e) { return done((e as Error).message); }
  return done();
}

export const NOT_PUBLIC = 'That match has no public replay of its first game. If its games are private, paste the link of each one here, one per line.';
