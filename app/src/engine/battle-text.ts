/**
 * What the game writes on the screen during a turn ("The opposing Sneasler's Attack rose sharply!"), read off a video
 * and turned into what happened. The wording comes from the games' own text in every language (src/data/battle-text.json,
 * built by scripts/build-battle-text.ts). A line as read is close but rarely exact, so the Pokémon's names are found in
 * it first, then the message that fits the rest best, and last the stat, move or item in its gap.
 */
import { toID } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import { LANGS, likeness, plain, type Lang } from '../data/team-image.ts';
import NAMES from '../data/names.json' with { type: 'json' };
import TEXT from '../data/battle-text.json' with { type: 'json' };

export type Stat = 'atk' | 'def' | 'spa' | 'spd' | 'spe' | 'accuracy' | 'evasion';
export type Effect = 'taunt' | 'encore' | 'substitute' | 'leechseed' | 'yawn' | 'disable' | 'saltcure' | 'confusion';
type Kind = 'none' | 'move' | 'in' | 'out' | 'faint' | 'mega' | 'fail' | 'boost' | 'clear' | 'clearall' | 'copy' | 'invert' | 'maxatk' | 'item' | 'itemof' | 'gets' | 'steal' | 'on' | 'off' | 'perish' | 'perishall' | 'protect' | 'ability' | 'crit' | 'miss' | 'hit' | 'cant' | 'hurt' | 'end';
/** One message. `text` by language: {P} is the Pokémon it's about, {Q} another, {S} stats, {M} a move, {I} an item, {N} a number, {T} a player, {X} anything. */
export interface Rule { kind: Kind; /** boost: by how much. */ n?: number; item?: string; /** The item is used up. */ uses?: boolean; effect?: Effect; /** cant: what keeps it from moving. */ why?: string; text: Record<string, string[]> }
export interface TextFile { langs: Record<string, { ours: string[]; theirs: string[]; stats: Record<string, string[]> }>; rules: Rule[] }

/** A line as the page read it. `at`: an ability's banner on that side; otherwise the message at the bottom. `gap`: nothing was written just before. */
export interface Said { text: string; at?: 'left' | 'right'; gap?: boolean }
export interface Who { side: 0 | 1; i: number }
export interface Happened { kind: Kind; who?: Who; other?: Who; n?: number; stats?: Stat[]; move?: string; item?: string; ability?: string; uses?: boolean; effect?: Effect; why?: string; /** The player's name, as read. */ trainer?: string; /** Its side isn't written, and both have one. */ unsure?: boolean }
/** A Pokémon that may be named: every way its name can be written, ready to compare. */
export interface Named { side: 0 | 1; i: number; species: string; names: string[]; /** The moves on its sheet, if that's known. */ moves?: string[] }

const text = TEXT as unknown as TextFile;
const SCRIPT_LANGS: Record<string, Lang[]> = { eng: ['en', 'fr', 'de', 'es', 'it'], jpn: ['ja'], kor: ['ko'], chi_tra: ['zh-hant'], chi_sim: ['zh-hans'] };
/** How well a line must fit a message. */
const FITS = 0.74;

// ---- finding a name inside a line ----

/** Where a name fits a line best, and how well (0 to 1). */
export function spot(line: string, name: string): { score: number; start: number; end: number } {
  const n = name.length;
  let prev = new Array(n + 1), from = new Array(n + 1);
  for (let j = 0; j <= n; j++) { prev[j] = j; from[j] = 0; }
  let best = { cost: prev[n], start: 0, end: 0 };
  for (let i = 1; i <= line.length; i++) {
    const row = new Array(n + 1), at = new Array(n + 1);
    row[0] = 0; at[0] = i;
    for (let j = 1; j <= n; j++) {
      const swap = prev[j - 1] + (line[i - 1] === name[j - 1] ? 0 : alike(line[i - 1], name[j - 1])), extra = prev[j] + 1, less = row[j - 1] + 1;
      if (swap <= extra && swap <= less) { row[j] = swap; at[j] = from[j - 1]; } else if (extra <= less) { row[j] = extra; at[j] = from[j]; } else { row[j] = less; at[j] = at[j - 1]; }
    }
    if (row[n] < best.cost - 1e-9) best = { cost: row[n], start: at[n], end: i };
    prev = row; from = at;
  }
  return { score: Math.max(0, 1 - best.cost / Math.max(n, 3)), start: best.start, end: best.end };
}
const PAIRS = new Set(['2z', 'yv', 'o0', 'l1', 'i1', 'il', 'tf', 'ce', 'oe', 'ao', '5s', '0q', '8b', 'rn', 'uv']);
const alike = (a: string, b: string) => (PAIRS.has(a + b) || PAIRS.has(b + a) ? 0.4 : 1);

// ---- fitting a line to a message ----

type Token = string | { slot: string };
/** The Pokémon named in a line are put in as one mark each: \uE000 is the first. */
const MARK = 0xe000, isMark = (c: string) => c >= '\ue000' && c < '\ue010';
const tokens = (t: string): Token[] => t.split(/(\{\w\})/).flatMap((x): Token[] => (/^\{\w\}$/.test(x) ? [{ slot: x[1] }] : [...plain(x)]));

/** The cheapest way to lay a message over a line: what's in each gap, and how many letters are off. */
function lay(line: string, pattern: Token[]): { cost: number; gaps: [string, string][] } | null {
  const n = line.length, m = pattern.length, W = n + 1, cost = new Float64Array((m + 1) * W).fill(Infinity), back = new Int8Array((m + 1) * W);
  // Letters before the message starts are rare: the line's own left edge is known.
  for (let j = 0; j <= n; j++) { cost[j] = j; back[j] = 1; }
  for (let i = 1; i <= m; i++) {
    const p = pattern[i - 1];
    for (let j = 0; j <= n; j++) {
      const here = i * W + j;
      if (typeof p === 'string') {
        let best = cost[here - W] + 1, how = 2;
        if (j) {
          const c = line[j - 1], a = cost[here - W - 1] + (c === p ? 0 : isMark(c) ? 9 : alike(c, p)), b = cost[here - 1] + (isMark(c) ? 9 : 1);
          if (a <= best) { best = a; how = 3; }
          if (b < best) { best = b; how = 1; }
        }
        cost[here] = best; back[here] = how;
      } else if (j) {
        const mon = p.slot === 'P' || p.slot === 'Q', c = line[j - 1];
        // A gap for a Pokémon takes exactly one mark; any other at least one letter, or a name in it ("Charizardite Y").
        const price = isMark(c) ? 0.5 : 0, first = !mon ? cost[here - W - 1] + price : isMark(c) ? cost[here - W - 1] : Infinity, more = mon ? Infinity : cost[here - 1] + price;
        cost[here] = Math.min(first, more); back[here] = first <= more ? 4 : 5;
      }
    }
  }
  // What's left over at the end is mostly the scene behind, read as letters.
  let end = -1, best = Infinity, tail = 0;
  for (let j = n; j >= 0; j--) { const c = cost[m * W + j] + tail; if (c < best) { best = c; end = j; } if (j) tail += isMark(line[j - 1]) ? 9 : 0.35; }
  if (end < 0) return null;
  const gaps: [string, string][] = [];
  for (let i = m, j = end; i > 0;) {
    const how = back[i * W + j], p = pattern[i - 1];
    if (typeof p !== 'string') {
      let k = j;
      while (back[i * W + k] === 5) k--;
      gaps.unshift([p.slot, line.slice(k - 1, j)]);
      j = k - 1; i--;
    } else if (how === 2) i--; else if (how === 1) j--; else { i--; j--; }
  }
  return { cost: best, gaps };
}

interface Ready { rule: Rule; pattern: Token[]; letters: number }
const ready = new Map<string, Ready[]>();
function messages(lang: Lang): Ready[] {
  let out = ready.get(lang);
  if (!out) ready.set(lang, out = text.rules.flatMap(rule => (rule.text[lang] || []).map(t => { const pattern = tokens(t); return { rule, pattern, letters: pattern.filter(p => typeof p === 'string').length }; })));
  return out;
}
type Table = Record<string, string[]>;
const lists = new Map<string, [string, string][]>();
/** Every name of a kind in a language, ready to compare, by id. */
function named(kind: 'moves' | 'items' | 'abilities', lang: Lang): [string, string][] {
  const key = lang + kind;
  let out = lists.get(key);
  if (!out) {
    const at = [LANGS.indexOf(lang), ...(lang === 'es' ? [LANGS.indexOf('es-419')] : [])];
    lists.set(key, out = Object.entries((NAMES as unknown as Record<string, Table>)[kind]).flatMap(([id, row]) => [...new Set(at.map(i => plain(row[i] || row[0])))].map(n => [id, n] as [string, string])));
  }
  return out;
}
const closest = (read: string, from: [string, string][]) => {
  let best = { id: '', score: 0 };
  for (const [id, n] of from) { if (Math.abs(n.length - read.length) > 0.5 * n.length + 3) continue; const score = likeness(read, n); if (score > best.score) best = { id, score }; }
  return best;
};
/** The words before a name that agree with it ("l’Attaque", "la Baie"). */
const bare = (read: string) => [read, ...['las', 'los', 'der', 'die', 'das', 'les', 'l', 'la', 'le', 'el', 'il', 'the', 'its'].filter(a => read.startsWith(a) && read.length > a.length + 2).map(a => read.slice(a.length))];

function statsIn(read: string, lang: Lang): { stats: Stat[]; score: number } {
  const all = Object.entries(text.langs[lang].stats).flatMap(([id, row]) => row.map(n => [id, plain(n)] as [string, string]));
  const one = bare(read).map(r => closest(r, all)).reduce((a, b) => (b.score > a.score ? b : a));
  // Names of two letters differ by one, so a misread one is anybody's guess.
  const near = Math.max(0, ...bare(read).map(r => closest(r, all.filter(([id]) => id !== one.id)).score));
  if (one.score < 0.9 && near > one.score - 0.15) one.score = 0;
  if (one.score > 0.8) return { stats: [one.id as Stat], score: one.score };
  // Several at once: "Attack, Sp. Atk, and Speed".
  const stats: Stat[] = [];
  let rest = read, letters = 0;
  for (const [id, n] of all.sort((a, b) => b[1].length - a[1].length)) {
    const s = spot(rest, n);
    if (s.score < 0.8 || stats.includes(id as Stat)) continue;
    stats.push(id as Stat); letters += n.length;
    rest = rest.slice(0, s.start) + ' '.repeat(s.end - s.start) + rest.slice(s.end);
  }
  return stats.length > 1 ? { stats, score: Math.min(1, letters / Math.max(1, read.length) + 0.2) } : { stats: [one.id as Stat], score: one.score };
}

// ---- a line ----

/** The Pokémon named in a line, in order, and the line with a mark in the place of each. */
function mentions(line: string, mons: Named[], lang: Lang, most: number): { line: string; who: (Who & { marked: boolean; unsure: boolean; raw: string })[] } {
  const wrap = text.langs[lang].theirs.map(t => (n: string) => t.split('{P}').map(plain).join(n));
  const found: { start: number; end: number; weight: number; name: string; marked: boolean }[] = [];
  let rest = line;
  for (let k = 0; k < most; k++) {
    let best: (typeof found)[number] | null = null;
    for (const name of new Set(mons.flatMap(m => m.names))) {
      if (name.length < 2) continue;
      const s = spot(rest, name);
      if (s.score < (name.length < 6 ? 0.8 : 0.72)) continue;
      let hit = { start: s.start, end: s.end, weight: s.score * name.length, name, marked: false };
      for (const w of wrap) {
        const full = w(name), t = spot(rest, full);
        if (t.score > 0.72 && t.score * full.length > hit.weight + 0.4 * (full.length - name.length)) hit = { start: t.start, end: t.end, weight: t.score * full.length, name, marked: true };
      }
      if (!best || hit.weight > best.weight) best = hit;
    }
    if (!best) break;
    found.push(best);
    rest = rest.slice(0, best.start) + '\uffff'.repeat(best.end - best.start) + rest.slice(best.end);
  }
  found.sort((a, b) => a.start - b.start);
  let out = '', at = 0;
  const who = found.map((f, k) => {
    out += line.slice(at, f.start) + String.fromCharCode(MARK + k); at = f.end;
    const all = mons.filter(m => m.names.includes(f.name)), side = f.marked ? 1 : 0, m = all.find(x => x.side === side) || all[0];
    return { side: m.side, i: m.i, raw: line.slice(f.start, f.end), marked: f.marked, unsure: all.some(x => x.side !== m.side) && !f.marked };
  });
  return { line: out + line.slice(at), who };
}

interface Best { score: number; rule: Rule; happened: Happened }
function readIn(factory: SetFactory, lang: Lang, plainLine: string, mons: Named[]): Best | null {
  let best: Best | null = null, count = 0;
  // Pieces of other words can look like a name, so if all the names found don't lead anywhere, only the clearest are used.
  for (let most = 3; most >= 0; most = Math.min(most, count) - 1) {
    const { line, who } = mentions(plainLine, mons, lang, most);
    count = who.length;
    const b = fitted(factory, lang, line, who, mons);
    if (b && b.score > (best?.score || 0)) best = b;
    if (best && best.score > 0.9) break;
  }
  return best;
}
function fitted(factory: SetFactory, lang: Lang, line: string, who: ReturnType<typeof mentions>['who'], mons: Named[]): Best | null {
  const size = line.length, marks = who.length;
  let best: Best | null = null;
  for (const { rule, pattern, letters } of messages(lang)) {
    const gaps = pattern.filter(p => typeof p !== 'string').length, room = pattern.filter(p => typeof p !== 'string' && (p.slot === 'P' || p.slot === 'Q')).length;
    if (marks < room || (marks > room && gaps === room) || letters > size * 1.6 + 3) continue;
    const fit = lay(line, pattern);
    if (!fit || (letters > 3 && fit.cost > letters * 0.45 + 2)) continue;
    let total = letters + 3 * room, good = total - fit.cost, ok = true;
    const h: Happened = { kind: rule.kind, ...(rule.n !== undefined ? { n: rule.n } : {}), ...(rule.item ? { item: rule.item } : {}), ...(rule.uses ? { uses: true } : {}), ...(rule.effect ? { effect: rule.effect } : {}), ...(rule.why ? { why: rule.why } : {}) };
    const mon = (c: string) => who[c.charCodeAt(0) - MARK];
    for (const [slot, read] of fit.gaps) if (slot === 'P' || slot === 'Q') { const w = mon(read); h[slot === 'P' ? 'who' : 'other'] = { side: w.side, i: w.i }; if (slot === 'P' && w.unsure) h.unsure = true; }
    for (const [slot, gap] of fit.gaps) {
      if (slot === 'P' || slot === 'Q') continue;
      const read = [...gap].map(c => (isMark(c) ? mon(c).raw : c)).join('');
      let score = 0.6;
      if (slot === 'S') { const s = statsIn(read, lang); h.stats = s.stats; score = s.score; ok &&= score > 0.6; }
      else if (slot === 'M') {
        const w = mons.find(m => h.who && m.side === h.who.side && m.i === h.who.i), all = named('moves', lang);
        const sheet = w?.moves?.length ? closest(read, all.filter(([id]) => w.moves!.includes(id))) : { id: '', score: 0 };
        const any = sheet.score > 0.75 ? sheet : closest(read, w ? all.filter(([id]) => legal(factory, w.species).has(id)) : all);
        const got = sheet.score > any.score - 0.15 ? sheet : any;
        h.move = got.id; score = got.score; ok &&= score > (rule.kind === 'move' ? 0.6 : 0.5);
      } else if (slot === 'I') { const got = bare(read).map(r => closest(r, named('items', lang))).reduce((a, b) => (b.score > a.score ? b : a)); h.item = got.id; score = got.score; ok &&= score > 0.65; }
      else if (slot === 'T') { if (rule.kind === 'in' || rule.kind === 'out' || rule.kind === 'end') h.trainer = read; }
      else if (slot === 'N') h.n = Number(/\d/.exec(read)?.[0]) || undefined;
      total += read.length; good += score * read.length;
    }
    const score = good / total;
    if (ok && score > (best?.score || 0) + 1e-9) best = { score, rule, happened: h };
  }
  return best;
}
const learnable = new Map<string, Set<string>>();
const legal = (factory: SetFactory, species: string) => {
  let out = learnable.get(species);
  if (!out) learnable.set(species, out = new Set(factory.learnableMoves(factory.dex.species.get(species))));
  return out;
};

/** The abilities a Pokémon can show, and those only its Mega has. */
export function abilitiesOf(factory: SetFactory, species: string): { own: string[]; mega: Record<string, string> } {
  const sp = factory.dex.species.get(species), own = Object.values(sp.abilities).map(a => toID(a as string)), mega: Record<string, string> = {};
  for (const f of sp.otherFormes || []) { const x = factory.dex.species.get(f); if (x.isMega && x.requiredItem) for (const a of Object.values(x.abilities)) if (!own.includes(toID(a as string))) mega[toID(a as string)] = toID(x.requiredItem); }
  return { own, mega };
}
/** An ability's banner: whose it is, by its side, and which of its abilities. */
function banner(factory: SetFactory, line: string, side: 0 | 1, mons: Named[], langs: Lang[]): Happened | null {
  let best: { score: number; h: Happened } | null = null;
  for (const m of mons) {
    if (m.side !== side) continue;
    const name = Math.max(0, ...m.names.map(n => spot(line, n).score));
    if (name < 0.7) continue;
    const can = abilitiesOf(factory, m.species), ids = [...can.own, ...Object.keys(can.mega)];
    for (const lang of langs) for (const [id, n] of named('abilities', lang)) {
      if (!ids.includes(id)) continue;
      const score = spot(line, n).score;
      if (score > 0.7 && score + name > (best?.score || 0)) best = { score: score + name, h: { kind: 'ability', who: { side, i: m.i }, ability: id } };
    }
  }
  return best?.h || null;
}

/** Items that are gone once they do something. */
const ONCE = /berry$|herb$|seed$|gem$|^(focussash|weaknesspolicy|ejectbutton|ejectpack|redcard|throatspray|boosterenergy|roomservice|blunderpolicy|adrenalineorb|cellbattery|snowball|absorbbulb|luminousmoss)$/;
/** A line that fits no message but names a Pokémon and such an item: it was used. Not every wording is known. */
function itemNamed(line: string, mons: Named[], langs: Lang[]): Happened | null {
  let best: { weight: number; h: Happened } | null = null;
  for (const lang of langs) {
    const { line: rest, who } = mentions(line, mons, lang, 1);
    if (!who.length) continue;
    for (const [id, n] of named('items', lang)) {
      if (!ONCE.test(id) || n.length < 3) continue;
      const s = spot(rest, n), weight = s.score * n.length;
      if (s.score > 0.84 && weight > (best?.weight || 0)) best = { weight, h: { kind: 'item', who: { side: who[0].side, i: who[0].i }, item: id, uses: true } };
    }
  }
  return best?.h || null;
}

const cache = new Map<string, Happened | null>();
/** What one line says, or null if it's nothing known. */
export function readLine(factory: SetFactory, script: string, said: Said, mons: Named[]): Happened | null {
  const line = plain(said.text), langs = SCRIPT_LANGS[script] || SCRIPT_LANGS.eng;
  if (line.length < 3) return null;
  const key = JSON.stringify([script, line, said.at, mons.map(m => [m.side, m.i, m.species, m.names.length, m.moves])]);
  const had = cache.get(key);
  if (had !== undefined) return had;
  let out: Happened | null = null;
  if (said.at) out = banner(factory, line, said.at === 'left' ? 0 : 1, mons, langs);
  else {
    let best: Best | null = null;
    for (const lang of langs) {
      const b = readIn(factory, lang, line, mons);
      if (b && b.score > (best?.score || 0)) best = b;
      if (best && best.score > 0.93) break;
    }
    out = best && best.score >= FITS ? best.happened : itemNamed(line, mons, langs);
  }
  if (cache.size > 800) for (const k of [...cache.keys()].slice(0, 300)) cache.delete(k);
  cache.set(key, out);
  return out;
}

/**
 * What the lines say, in order, with several readings of one message counted once: it's caught half written, or read
 * twice. Two that differ by a word ("Sp. Atk fell!", "Sp. Def fell!") are two messages.
 */
const told = (h: Happened) => JSON.stringify({ ...h, trainer: undefined });
export function readLines(factory: SetFactory, script: string, said: Said[], mons: Named[]): Happened[] {
  const out: { at?: string; line: string; h: Happened | null }[] = [];
  for (const s of said) {
    const line = plain(s.text), h = readLine(factory, script, s, mons), last = out.filter(x => x.at === s.at).at(-1);
    if (!line) continue;
    if (last && !s.gap) {
      const n = Math.min(last.line.length, line.length), start = n > 2 ? likeness(last.line.slice(0, n), line.slice(0, n)) : 0;
      // The same, or the one before with more of it written.
      if (last.h && h && told(last.h) === told(h)) continue;
      if (start > 0.8 && last.line.length < line.length * 0.9) { last.line = line; if (h) last.h = h; continue; }
      if (start > 0.8 && !h) continue;
      if (start > 0.8 && !last.h) { last.line = line; last.h = h; continue; }
    }
    out.push({ at: s.at, line, h });
  }
  return out.flatMap(x => (x.h ? [x.h] : []));
}
