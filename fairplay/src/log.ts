/**
 * Battle logs come from outside: keep only what a battle is made of. Chat, joins, links, ratings and avatars are
 * dropped before anything is stored, and a log too big to be a battle is refused.
 */
import { createHash } from 'node:crypto';

export const MAX_RAW = 2_000_000, MAX_CLEAN = 400_000, MAX_LINE = 4_000, MAX_TURNS = 150;
const KEEP = new Set(['', 'player', 'teamsize', 'gametype', 'gen', 'tier', 'rule', 'clearpoke', 'poke', 'teampreview', 'showteam', 'start', 'turn', 't:', 'upkeep',
  'move', 'switch', 'drag', 'replace', 'detailschange', 'swap', 'cant', 'faint', 'win', 'tie']);
/** Lines that say something to people, not about the battle: they can hold names. */
const DROP = new Set(['-message', '-hint', '-center', '-notarget']);

/** Letters and digits only, as Showdown tells accounts apart. */
export const toId = (s: unknown) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 40);
/** One line of text from outside: no control or direction-changing characters, not too long. */
export const line = (s: unknown, max = 200) => String(s ?? '').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').trim().slice(0, max);

/** The log inside a saved replay page, or the text itself. */
export function unwrap(text: string): string {
  const page = /<script[^>]*class="battle-log-data"[^>]*>([\s\S]*?)<\/script>/i.exec(text);
  return page ? page[1].replaceAll('<\\/', '</') : text;
}

/** The battle in a log, and nothing else. Throws in words a person can use. */
export function cleanLog(raw: string): string {
  if (raw.length > MAX_RAW) throw new Error('that file is too big to be a battle log');
  const out: string[] = [];
  let turns = 0;
  for (const l of unwrap(raw).split(/\r?\n/)) {
    if (!l.startsWith('|')) continue;
    if (l.length > MAX_LINE) throw new Error('a line in that log is too long to be part of a battle');
    const [, kind, ...rest] = l.split('|');
    if (!(KEEP.has(kind) || (kind.startsWith('-') && !DROP.has(kind)))) continue;
    if (kind === 'turn' && ++turns > MAX_TURNS) throw new Error(`the battle has more than ${MAX_TURNS} turns`);
    if (kind === '' && out.at(-1) === '|') continue;
    // Name only: no avatar, no rating. A line without a name says that the player left.
    if (kind === 'player') { if (line(rest[1])) out.push(`|player|${rest[0] === 'p2' ? 'p2' : 'p1'}|${line(rest[1], 40)}||`); continue; }
    out.push(l.replace(/[\p{Cc}]/gu, ''));
  }
  const text = out.join('\n');
  if (!turns || !out.some(l => l.startsWith('|player|'))) throw new Error('that is not a Showdown battle log');
  if (text.length > MAX_CLEAN) throw new Error('that battle is too long to check');
  return text;
}

/** The same battle gets the same mark, whichever way it came in. */
export const mark = (clean: string) => createHash('sha256').update(clean).digest('hex').slice(0, 24);

/** Put another name in place of a player's, everywhere the cleaned log has it. */
export const rename = (clean: string, from: string, to: string) =>
  clean.split('\n').map(l => { const p = l.split('|'); if (p[1] === 'player' && toId(p[3]) === from) p[3] = to; else if (p[1] === 'win' && toId(p[2]) === from) p[2] = to; else return l; return p.join('|'); }).join('\n');

const LINK = /(?:https?:\/\/)?replay\.pokemonshowdown\.com\/((?:[a-z0-9]+-)?[a-z0-9]+-\d+(?:-[a-z0-9]+pw)?)/gi;
/** Every replay link in any text: a list, a spreadsheet, a chat. */
export const replayIds = (text: string) => [...new Set([...text.matchAll(LINK)].map(m => m[1].toLowerCase()))];
