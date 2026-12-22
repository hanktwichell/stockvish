/**
 * What tournament players really brought: every item, move, nature and set from the full team lists of a regulation's
 * online tournaments (src/data/lists/<format>.json, collected by scripts/fetch-lists.ts).
 *
 * A new regulation has no usage stats of its own for a month or more, and the ones it borrows don't know its new items:
 * in Reg M-D 742 of 830 Rillaboom hold Assault Vest, which Reg M-C didn't have. On 21,000 opposing Pokémon from Reg M-D
 * ladder games, these lists predict the moves and items they showed better than the borrowed stats (docs/BENCHMARKS.md).
 */
import type { Dist, UsageData, UsageEntry } from './usage.ts';

export interface ListedSet { item: string; moves: string[]; ability: string; nature: string; n: number }
export interface ListedPokemon {
  /** Megas are listed as the Mega: "Staraptor-Mega". */
  name: string;
  /** Teams it was on. The counts below are of those. */
  n: number;
  items: Record<string, number>;
  abilities: Record<string, number>;
  natures: Record<string, number>;
  moves: Record<string, number>;
  mates: Record<string, number>;
  /** Item and moves together, the most common first. */
  sets: ListedSet[];
}
export interface Lists {
  regulation: string;
  /** Date of the newest event. */
  latest: string;
  events: number;
  teams: number;
  pokemon: Record<string, ListedPokemon>;
  /** The exact lists of top cuts, by event file and placing (lists don't give stat points: those are the usual ones). */
  top: Record<string, Record<string, string>>;
}

type Evs = { hp: number; atk: number; def: number; spa: number; spd: number; spe: number };
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
const read = (s: string): Evs => { const v = s.split(':')[1].split('/').map(Number); return Object.fromEntries(STATS.map((k, i) => [k, v[i] || 0])) as Evs; };

/** The likeliest stat points for a nature: the usual spread with it, or one made to fit it (Champions points). */
export function spreadFor(nature: string, spreads: Dist, categories: string[], info: { plus?: string; minus?: string }): Evs {
  const known = spreads.find(([s]) => s.startsWith(`${nature}:`));
  if (known) return read(known[0]);
  const count = (c: string) => categories.filter(x => x === c).length, special = info.plus === 'spa' || (info.plus !== 'atk' && count('Special') > count('Physical'));
  const attack = special ? 'spa' : 'atk', none: Evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
  if (!count('Special') && !count('Physical')) return { ...none, hp: 32, def: info.plus === 'spd' ? 2 : 32, spd: info.plus === 'spd' ? 32 : 2 };
  if (info.plus === 'def' || info.plus === 'spd') return { ...none, hp: 32, [info.plus]: 32, [attack]: 2 };
  if (info.minus === 'spe') return { ...none, hp: 32, [attack]: 32, spd: 2 };
  return { ...none, hp: 2, [attack]: 32, spe: 32 };
}

/** The borrowed stats count for this many teams next to the lists. */
const BORROWED = 5;

/** Borrowed usage stats, corrected by what this regulation's players brought. */
export function withLists(usage: UsageData, lists: Lists): UsageData {
  const id = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const old = new Map(usage.entries.map(e => [id(e.species), e]));
  const entries: UsageEntry[] = [];
  for (const [key, l] of Object.entries(lists.pokemon)) {
    const e = old.get(key), k = e ? BORROWED : 0, total = l.n + k;
    old.delete(key);
    const mix = (counts: Record<string, number>, prior: Dist = []): Dist => {
      const p = new Map(prior), all = new Set([...Object.keys(counts), ...p.keys()]);
      return [...all].map(x => [x, ((counts[x] || 0) + k * (p.get(x) || 0)) / total] as [string, number]).filter(([, v]) => v >= 0.002).sort((a, b) => b[1] - a[1]);
    };
    const natures = new Map<string, number>();
    for (const [s, v] of e?.spreads || []) natures.set(s.split(':')[0], (natures.get(s.split(':')[0]) || 0) + v);
    const nature = new Map(mix(l.natures, [...natures]));
    // The lists say which natures, the stats how the points go with each.
    const spreads: Dist = (e?.spreads || []).map(([s, v]) => { const n = s.split(':')[0]; return [s, v / natures.get(n)! * (nature.get(n) || 0)] as [string, number]; });
    entries.push({
      species: l.name, usage: l.n / lists.teams,
      abilities: mix(l.abilities, e?.abilities), items: mix(l.items, e?.items), moves: mix(l.moves, e?.moves).slice(0, 40), teras: [],
      spreads: spreads.sort((a, b) => b[1] - a[1]), natures: [...nature], teammates: mix(l.mates, e?.teammates).slice(0, 40),
      sets: l.sets.map(s => ({ ...s, share: s.n / l.n })),
    });
  }
  // Pokémon nobody (or almost nobody) brought here stay, as rarities.
  for (const e of old.values()) entries.push({ ...e, usage: Math.min(e.usage, 1 / lists.teams) });
  entries.sort((a, b) => b.usage - a.usage);
  return { ...usage, entries, lists: { events: lists.events, teams: lists.teams, latest: lists.latest } };
}
