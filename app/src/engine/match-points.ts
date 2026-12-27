/**
 * What a best-of-three has given away about the opponent's stat points, for the Battle Assistant.
 *
 * Open team sheets hide the points. spread-evidence.ts weighs the spreads people run by how well they explain the hits and
 * turn orders of the games so far; this turns that into a range per stat to show, and one spread for the engines to play with.
 */
import { Battle, STATS, type PokemonSet, type PSBattle, type StatID, type StatsTable } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import { samePokemon } from './replay-board.ts';
import type { Board } from './types.ts';
import { about, MatchEvidence, type Sight, type SpreadWeight } from './spread-evidence.ts';

/** A game of the match: its log and which player you were, or what was told or watched of it (`flipped`: with the sides the other way round). */
export type PlayedGame = { log: string; side?: 0 | 1 } | { sights: Sight[]; flipped?: boolean };
export interface StatRange { stat: StatID; /** Points, lowest and highest likely. */ points: [number, number]; /** The same before the match. */ usual: [number, number]; /** The stat at level 50 those points give. */ value: [number, number] }
export interface MonPoints {
  species: string; nature: string;
  /** The points on the sheet you gave, so nothing to work out. */
  known: boolean;
  /** Hits and orders it took part in. */
  hits: number; orders: number;
  ranges: StatRange[];
  /** The stats the match has said something about, the most telling first. */
  learned: StatID[];
  /** What to play with: the usual spread nearest to all that's likely. Without facts, null. */
  evs: StatsTable | null;
  /** The same for the search, which can play more than one: a few spreads that stand for all that's likely, with their weights. */
  spreads?: { w: number; evs: StatsTable }[];
}
export interface MatchPoints { mons: MonPoints[]; /** The first team's, if asked for: whoever watches a match knows neither side's points. */ mine?: MonPoints[]; /** Per game: for told games, '' or why a sight doesn't count. */ told: string[][]; /** Hits and orders that counted. */ facts: number; /** Games of other teams, or that can't be read. */ unread: number; ms: number }

/** How many spreads of a Pokémon the engines get (docs/BENCHMARKS.md, "What the engine does with them"). */
const SPREADS = 3;
/** The share of the weight left out at either end of a range. */
const TAIL = 0.05;

/** Points that are only the usual ones may have been filled in, by the app or a team builder: they count as unknown. */
function asGiven(set: PokemonSet, f: SetFactory): PokemonSet {
  const usual = f.likelySpread(set.species, { item: set.item, nature: set.nature });
  return set.evs && STATS.every(s => (set.evs[s] || 0) === (usual[s] || 0)) ? { ...set, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } } : set;
}

function range(list: { v: number; w: number }[]): [number, number] {
  const s = [...list].sort((a, b) => a.v - b.v);
  let sum = 0, lo = s[0].v, hi = s[s.length - 1].v;
  for (const x of s) {
    if (sum <= TAIL) lo = x.v;
    sum += x.w;
    if (sum >= 1 - TAIL - 1e-9) { hi = x.v; break; }
  }
  return [lo, hi];
}

const far = (a: StatsTable, b: StatsTable) => STATS.reduce((d, k) => d + Math.abs(a[k] - b[k]), 0);
/**
 * The `k` spreads with the fewest points between all that's likely and the nearest of them, each with the weight of those
 * it stands for, the heaviest first. One alone is the middle: a little nearer the truth than the likeliest spread.
 */
export function fewSpreads(all: SpreadWeight[], k: number): { w: number; evs: StatsTable }[] {
  // The unlikeliest don't move it, and there can be hundreds.
  const list = [...all].sort((a, b) => b.weight - a.weight).slice(0, 80);
  const nearest = (picks: SpreadWeight[], s: SpreadWeight) => picks.reduce((b, p, i) => (far(p.evs, s.evs) < far(picks[b].evs, s.evs) ? i : b), 0);
  const cost = (picks: SpreadWeight[]) => list.reduce((t, s) => t + s.weight * far(picks[nearest(picks, s)].evs, s.evs), 0);
  let picks: SpreadWeight[] = [], least = Infinity;
  const take = (next: SpreadWeight[]) => { const c = cost(next); if (c < least - 1e-9) { least = c; picks = next; return true; } return false; };
  while (picks.length < Math.min(k, list.length)) { const had = picks; least = Infinity; for (const s of list) if (!had.includes(s)) take([...had, s]); }
  for (let moved = true, round = 0; moved && round < 4 && picks.length > 1; round++) {
    moved = false;
    for (let i = 0; i < picks.length; i++) for (const s of list) if (!picks.includes(s) && take(picks.map((p, j) => (j === i ? s : p)))) moved = true;
  }
  const w = picks.map(() => 0), whole = list.reduce((t, s) => t + s.weight, 0);
  for (const s of list) w[nearest(picks, s)] += s.weight / whole;
  return picks.map((p, i) => ({ w: Math.round(w[i] * 1000) / 1000, evs: p.evs })).filter(x => x.w > 0).sort((a, b) => b.w - a.w);
}

/** The same thing seen from the other side of the table. */
function flip(s: Sight): Sight {
  const turned = (b: Board): Board => ({ ...b, mine: b.opp, opp: b.mine }), seat = <T extends { side: 0 | 1 }>(x: T): T => ({ ...x, side: (1 - x.side) as 0 | 1 });
  if (s.kind === 'double') return { ...s, target: seat(s.target), hits: s.hits.map(h => ({ ...h, board: turned(h.board), user: seat(h.user) })) as typeof s.hits };
  const board = turned(s.board);
  return s.kind === 'hit' ? { ...s, board, user: seat(s.user), target: seat(s.target) } : { ...s, board, first: seat(s.first), second: seat(s.second) };
}

/** `mine` and `opp`: the sheets, points or none. `games`: the match so far, in order. `both`: say what's known of the first team, too. */
export function matchPoints(f: SetFactory, mine: PokemonSet[], opp: PokemonSet[], games: PlayedGame[], both = false): MatchPoints {
  const t0 = Date.now(), sets = [mine, opp].map(t => t.map(s => asGiven(s, f))) as [PokemonSet[], PokemonSet[]];
  // Two teams of the same six: only the side you gave tells whose is whose.
  const mirror = mine.length === opp.length && mine.every(a => opp.some(b => samePokemon(a.species, b.species)));
  const logs = games.map(g => 'sights' in g ? (g.flipped ? g.sights.map(flip) : g.sights) : mirror && g.side === 1 ? g.log.replace(/(?<=^\|.*)\bp([12])(?=[ab]?\b)/gm, (_, n) => `p${3 - Number(n)}`) : g.log);
  const ev = new MatchEvidence(logs, sets, f), start = ev.seen({ upTo: { game: 0, turn: 0 } }), end = ev.seen();
  // Usual spreads are often a few points off the real one.
  const slack = f.champions ? 2 : 16, most = f.champions ? 32 : 252, widen = ([lo, hi]: [number, number]): [number, number] => [Math.max(0, lo - slack), Math.min(most, hi + slack)];
  const calc: PSBattle = new Battle({ formatid: f.formatId });
  const team = (side: 0 | 1) => [mine, opp][side].map((set, i): MonPoints => {
    const before = start[side], after = end[side], id = ev.mons.findIndex(m => m.side === side && m.index === i), facts = ev.facts.filter(x => about(x).includes(id)), known = after[i].spreads.length === 1 && STATS.some(s => (sets[side][i].evs?.[s] || 0) > 0);
    const base = f.dex.species.get(set.species).baseStats, value = (stat: StatID, points: number) => calc.spreadModify(base, { ...set, level: 50, evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, [stat]: points } })[stat] as number;
    const ranges = STATS.map((stat): StatRange => {
      const [points, usual] = [after, before].map(w => widen(range(w[i].spreads.map(x => ({ v: x.evs[stat], w: x.weight })))));
      return { stat, points, usual, value: [value(stat, points[0]), value(stat, points[1])] };
    });
    // What the match has taken off a range, and only if it's worth a word.
    const gain = (r: StatRange) => (r.usual[1] - r.usual[0]) - (r.points[1] - r.points[0]), uses = new Set(set.moves.map(m => f.dex.moves.get(m).category));
    const matters = (s: StatID) => s === 'atk' ? uses.has('Physical') : s === 'spa' ? uses.has('Special') : true;
    const learned = known ? [] : ranges.filter(r => matters(r.stat) && gain(r) >= most / 5).sort((a, b) => gain(b) - gain(a)).map(r => r.stat);
    return { species: set.species, nature: set.nature, known, hits: facts.filter(x => x.kind === 'hit').length, orders: facts.filter(x => x.kind === 'order').length, ranges, learned, ...(known || !facts.length ? { evs: null } : { evs: fewSpreads(after[i].spreads, 1)[0].evs, spreads: fewSpreads(after[i].spreads, SPREADS) }) };
  });
  const told: string[][] = [];
  let at = 0;
  for (const g of games) told.push('sights' in g ? ev.told.slice(at, at += g.sights.length).map(plain) : []);
  return { mons: team(1), ...(both ? { mine: team(0) } : {}), told, facts: ev.facts.length, unread: (ev.skipped['other teams'] || 0) + (ev.skipped.Illusion || 0), ms: Date.now() - t0 };
}

/** Why a sight doesn't count, for the page. */
const PLAIN: Record<string, string> = {
  unlikely: 'doesn’t fit any usual stat points: check Mega Evolution, boosts, weather, items and Tailwind on the board',
  'hit: move': 'this move’s damage hangs on more than the board shows',
  'no damage': 'this move does no damage',
  'no HP lost': 'the target’s HP has to go down',
  'not on the field': 'both have to be on the field',
  Substitute: 'it hit a Substitute',
  'Supreme Overlord': 'Supreme Overlord’s boost can’t be read from the board',
  'power depends on the spread': 'this move’s power depends on the stat points themselves',
};
const plain = (why: string) => !why ? '' : PLAIN[why] || (/^an item|^the same/.test(why) ? why : 'it can’t be worked out');
