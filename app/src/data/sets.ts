/**
 * Turning usage statistics into concrete Pokémon sets: the most likely set for a species, random
 * sets drawn from the usage distribution (for closed team sheets), and fallback sets for species
 * with no usage data. Also parsing / exporting Showdown team pastes.
 */
import { Dex, Teams, TeamValidator, toID, type PokemonSet, type StatsTable, STATS } from '../ps.ts';
import { getFormat, formatDex } from './formats.ts';
import type { UsageData, UsageEntry, Dist } from './usage.ts';
import { spreadFor } from './lists.ts';
import { LEAST_GAIN, USUAL, setKey } from './tuned-sets.ts';
import { TeamBook, type TeamSet, type TeamsFile } from './teams.ts';

export type Rng = () => number;

/** Mulberry32: small seedable PRNG. */
export function makeRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(dist: Dist, rng: Rng, exclude?: (k: string) => boolean): string | undefined {
  const items = exclude ? dist.filter(([k]) => !exclude(k)) : dist;
  const total = items.reduce((a, [, p]) => a + p, 0);
  if (!total) return undefined;
  let r = rng() * total;
  for (const [k, p] of items) {
    r -= p;
    if (r <= 0) return k;
  }
  return items[items.length - 1][0];
}

const zeroStats = (v = 0): StatsTable => ({ hp: v, atk: v, def: v, spa: v, spd: v, spe: v });

export function parseSpread(spread: string, champions: boolean): { nature: string; evs: StatsTable } {
  const [nature, nums] = spread.split(':');
  const vals = (nums || '').split('/').map(Number);
  const evs = zeroStats();
  STATS.forEach((s, i) => { evs[s] = vals[i] || 0; });
  if (champions) for (const s of STATS) evs[s] = Math.min(32, evs[s]);
  return { nature: nature || 'Serious', evs };
}

/** What a user / opponent has revealed about a set; everything optional. */
export interface KnownInfo {
  item?: string;
  ability?: string;
  moves?: string[];
  teraType?: string;
  nature?: string;
  evs?: Partial<StatsTable>;
  /** The Pokémon isn't the team's Mega: a base species' name then means its non-Mega sets only. */
  noMega?: boolean;
  /** The six Pokémon of the team it's on: its set is then guessed from the teams most like it (teams.ts). */
  team?: string[];
}

/** One version of a Pokémon's set, against its most common one: see SetFactory.tunedSets. */
export interface TunedVersion { set: PokemonSet; gain: number; error: number; value: number }
/** A set with better stat points, and what they win over its usual ones (win rate in games it's brought to). */
export interface BetterPoints { set: PokemonSet; gain: number; error: number }

/** How much a set counts for each move, item, ability or nature it lacks that was seen. */
const UNSEEN = 0.02;

const books = new WeakMap<TeamsFile, TeamBook>();
/** Factories are made for every search: the teams are indexed once. */
function bookFor(file: TeamsFile): TeamBook {
  let b = books.get(file);
  if (!b) books.set(file, b = new TeamBook(file));
  return b;
}

export class SetFactory {
  readonly formatId: string;
  readonly dex: any;
  readonly champions: boolean;
  readonly tera: boolean;
  private validator: any;
  private bySpecies = new Map<string, UsageEntry[]>();
  private legalCache = new Map<string, boolean>();
  private tunedCache = new Map<string, TunedVersion[]>();
  private book: TeamBook | null;

  constructor(formatId: string, readonly usage: UsageData | null) {
    const f = getFormat(formatId);
    this.formatId = f.id;
    this.champions = f.champions;
    this.tera = f.tera;
    this.dex = formatDex(f.id);
    this.validator = new TeamValidator(f.id);
    this.book = usage?.teams ? bookFor(usage.teams) : null;
    for (const e of usage?.entries || []) {
      const base = this.baseSpeciesOf(e.species);
      const list = this.bySpecies.get(base) || [];
      list.push(e);
      this.bySpecies.set(base, list);
    }
  }

  /** Mega formes are listed separately in the stats; teams list the base species + stone. */
  baseSpeciesOf(name: string): string {
    const sp = this.dex.species.get(name);
    if (!sp.exists) return name;
    // battleOnly names the forme it changes from (Floette-Mega comes from Floette-Eternal, not Floette).
    if (typeof sp.battleOnly === 'string') return this.dex.species.get(sp.battleOnly).name;
    if (sp.isMega || sp.isPrimal) return this.dex.species.get(sp.baseSpecies).name;
    return sp.name;
  }

  /** Usage entries (base forme and any mega formes) for a team-sheet species, by usage. */
  entriesFor(species: string): UsageEntry[] {
    const sp = this.dex.species.get(species);
    return this.bySpecies.get(sp.exists ? this.baseSpeciesOf(sp.name) : species) || [];
  }

  isLegalSpecies(species: string): boolean {
    const sp = this.dex.species.get(species);
    if (!sp.exists) return false;
    const key = 's:' + sp.id;
    if (!this.legalCache.has(key)) {
      const set = this.blankSet(this.baseSpeciesOf(sp.name));
      set.moves = ['protect'];
      if (sp.isMega && sp.requiredItem) set.item = sp.requiredItem;
      const probs: string[] | null = this.validator.validateSet(set, {});
      const bad = (probs || []).some(p => /banned|not available|does not exist|unreleased|isn't|not obtainable|can't be/i.test(p) && !/move|EV|ability/i.test(p));
      this.legalCache.set(key, !bad);
    }
    return this.legalCache.get(key)!;
  }

  blankSet(species: string): PokemonSet {
    const sp = this.dex.species.get(species);
    return {
      name: sp.name,
      species: sp.name,
      item: '',
      ability: sp.abilities?.['0'] || '',
      moves: [],
      nature: 'Serious',
      gender: '',
      evs: zeroStats(),
      ivs: zeroStats(31),
      level: 50,
      teraType: this.tera ? sp.types[0] : undefined,
    };
  }

  /** Drop or replace anything Showdown's validator rejects (moves, items, abilities, EVs). */
  legalize(set: PokemonSet, backupMoves: string[] = []): PokemonSet {
    const s: PokemonSet = { ...set, moves: [...set.moves], evs: { ...set.evs } };
    for (let pass = 0; pass < 6; pass++) {
      const probs: string[] | null = this.validator.validateSet(s, {});
      if (!probs || !probs.length) return s;
      let changed = false;
      for (const p of probs) {
        const moveHit = s.moves.find(m => p.includes(this.dex.moves.get(m).name));
        if (moveHit && /learn|move|banned/i.test(p)) {
          s.moves = s.moves.filter(m => m !== moveHit);
          const next = backupMoves.find(m => !s.moves.includes(m) && toID(m) !== toID(moveHit));
          if (next) {
            s.moves.push(next);
            backupMoves = backupMoves.filter(m => m !== next);
          }
          changed = true;
        } else if (s.item && p.includes(this.dex.items.get(s.item).name)) {
          s.item = '';
          changed = true;
        } else if (/ability/i.test(p) && s.ability) {
          const sp = this.dex.species.get(s.species);
          if (sp.abilities['0'] !== s.ability) { s.ability = sp.abilities['0']; changed = true; }
        } else if (/EV|stat point/i.test(p)) {
          this.clampEvs(s);
          changed = true;
        }
      }
      if (!changed) return s;
    }
    return s;
  }

  private clampEvs(s: PokemonSet) {
    const cap = this.champions ? 32 : 252;
    const total = this.champions ? 66 : 510;
    let sum = 0;
    for (const st of STATS) {
      s.evs[st] = Math.max(0, Math.min(cap, s.evs[st] | 0));
      if (sum + s.evs[st] > total) s.evs[st] = total - sum;
      sum += s.evs[st];
    }
  }

  /** Default stat spread when we know nothing: max the better attacking stat and speed (or bulk). */
  defaultSpread(species: string): { nature: string; evs: StatsTable } {
    const sp = this.dex.species.get(species);
    const b = sp.baseStats;
    const cap = this.champions ? 32 : 252;
    const rest = this.champions ? 2 : 4;
    const evs = zeroStats();
    const physical = b.atk >= b.spa;
    const fast = b.spe >= 80;
    if (fast) {
      evs[physical ? 'atk' : 'spa'] = cap;
      evs.spe = cap;
      evs.hp = rest;
      return { nature: physical ? 'Jolly' : 'Timid', evs };
    }
    evs.hp = cap;
    evs[physical ? 'atk' : 'spa'] = cap;
    evs.spd = rest;
    return { nature: physical ? 'Adamant' : 'Modest', evs };
  }

  /**
   * The most likely stat spread for a species when everything else is known, e.g. from an open
   * team sheet (Showdown's sheets show the nature but not EVs / SP). Prefers spreads with the given
   * nature; the nature itself is never changed.
   */
  likelySpread(species: string, known: KnownInfo = {}): StatsTable {
    const entry = this.chooseEntry(species, { item: known.item }, null);
    const spreads = entry?.spreads || [];
    const natureId = toID(known.nature || '');
    const match = spreads.find(([k]) => toID(k.split(':')[0]) === natureId) || spreads[0];
    if (match) return parseSpread(match[0], this.champions).evs;
    return this.defaultSpread(this.dex.species.get(species).name).evs;
  }

  /** The single most likely set for a species (or a sensible generated one). */
  likelySet(species: string, known: KnownInfo = {}, forbiddenItems: Set<string> = new Set()): PokemonSet {
    return this.buildSet(species, known, forbiddenItems, null);
  }

  /** A random set drawn from the usage distribution, consistent with what has been revealed. */
  sampleSet(species: string, rng: Rng, known: KnownInfo = {}, forbiddenItems: Set<string> = new Set()): PokemonSet {
    return this.buildSet(species, known, forbiddenItems, rng);
  }

  private chooseEntry(species: string, known: KnownInfo, rng: Rng | null): UsageEntry | undefined {
    const sp = this.dex.species.get(species);
    let entries = this.entriesFor(species);
    // A specific forme was requested (e.g. "Charizard-Mega-Y"): use exactly that entry.
    if (sp.exists && (sp.isMega || sp.isPrimal)) {
      const exact = entries.find(e => toID(e.species) === sp.id);
      return exact;
    }
    if (known.item) {
      const it = this.dex.items.get(known.item);
      const megaEntry = it.megaStone ? entries.find(e => toID(e.species) === toID(Object.values(it.megaStone)[0] as string)) : undefined;
      if (megaEntry) return megaEntry;
      entries = entries.filter(e => !this.dex.species.get(e.species).isMega);
    }
    if (known.noMega) entries = entries.filter(e => !this.dex.species.get(e.species).isMega);
    // Exact species match preferred for non-mega formes (e.g. "Basculegion-F" vs "Basculegion").
    const exactNonMega = entries.filter(e => toID(e.species) === sp.id || this.dex.species.get(e.species).isMega);
    if (exactNonMega.length) entries = exactNonMega;
    if (!entries.length) return undefined;
    if (!rng) return entries[0];
    return entries.find(e => e.species === pick(entries.map(x => [x.species, x.usage] as [string, number]), rng)) || entries[0];
  }

  /**
   * The likeliest whole set for a Pokémon on `known.team` (or one drawn by likelihood), as teams like that one run it.
   * Moves and an item that were seen count strongly, but a set nobody else runs still gets its other moves from here.
   */
  private setFromTeams(species: string, known: KnownInfo, forbiddenItems: Set<string>, rng: Rng | null): KnownInfo | undefined {
    const sp = this.dex.species.get(species), asked = known.item ?? (sp.isMega ? sp.requiredItem : undefined), item = asked === undefined ? undefined : toID(asked);
    const seen = (known.moves || []).map(toID), ability = toID(known.ability || ''), nature = toID(known.nature || '');
    const stone = (i: string) => !!this.dex.items.get(i).megaStone;
    const sets: TeamSet[] = [];
    for (const s of this.book?.sets(this.baseSpeciesOf(species), known.team!) || []) {
      if (item === undefined ? forbiddenItems.has(s.item) || (known.noMega && stone(s.item)) : stone(item) !== stone(s.item)) continue;
      let weight = s.weight;
      for (const m of seen) if (!s.moves.includes(m)) weight *= UNSEEN;
      if (item !== undefined && s.item !== item) weight *= UNSEEN;
      if (ability && s.ability !== ability) weight *= UNSEEN;
      if (nature && toID(s.nature) !== nature) weight *= UNSEEN;
      sets.push({ ...s, weight });
    }
    if (!sets.length) return undefined;
    const total = sets.reduce((a, s) => a + s.weight, 0), move = new Map<string, number>(), held = new Map<string, number>();
    const add = (m: Map<string, number>, k: string, w: number) => m.set(k, (m.get(k) || 0) + w / total);
    for (const s of sets) { add(held, s.item, s.weight); for (const m of s.moves) add(move, m, s.weight); }
    let best = sets[0];
    if (rng) {
      let r = rng() * total;
      best = sets.find(s => (r -= s.weight) <= 0) || sets[0];
    } else {
      // The real set with the most in common with the others, not just the commonest: more of it is right.
      const common = (s: TeamSet) => held.get(s.item)! + s.moves.reduce((a, m) => a + move.get(m)!, 0) + s.weight / total;
      for (const s of sets) if (common(s) > common(best)) best = s;
    }
    const rest = best.moves.filter(m => !seen.includes(m)).sort((a, b) => move.get(b)! - move.get(a)!);
    return {
      ...known, item: asked ?? this.dex.items.get(best.item).name, ability: known.ability || best.ability, nature: known.nature || best.nature,
      moves: [...(known.moves || []), ...rest].slice(0, 4),
    };
  }

  private buildSet(species: string, known: KnownInfo, forbiddenItems: Set<string>, rng: Rng | null): PokemonSet {
    const spAsked = this.dex.species.get(species), fromTeams = known.team ? this.setFromTeams(species, known, forbiddenItems, rng) : undefined;
    if (fromTeams) known = fromTeams;
    const entry = this.chooseEntry(species, known, rng);
    const entrySpecies = entry ? this.dex.species.get(entry.species) : spAsked;
    const isMega = !!(entrySpecies.exists && entrySpecies.isMega);
    const baseName = spAsked.exists && spAsked.isMega ? this.baseSpeciesOf(spAsked.name)
      : isMega ? this.baseSpeciesOf(entrySpecies.name)
        : spAsked.exists ? this.baseSpeciesOf(spAsked.name) : species;
    const set = this.blankSet(baseName);
    const baseSp = this.dex.species.get(set.species);
    const listed = entry?.sets && !fromTeams ? this.listedSet(entry, isMega, known, forbiddenItems, rng) : undefined;
    if (listed) known = { ...known, item: known.item ?? this.dex.items.get(listed.item).name, moves: [...(known.moves || []), ...listed.moves.filter(m => !(known.moves || []).some(x => toID(x) === m))].slice(0, 4), ability: known.ability || listed.ability, nature: known.nature || listed.nature };
    const top = (d: Dist, filter?: (k: string) => boolean) =>
      rng ? pick(d, rng, filter ? (k => !filter(k)) : undefined) : d.find(([k]) => !filter || filter(k))?.[0];

    // Ability (must be one the base forme can have; megas change it on evolution anyway).
    const legalAbilities: string[] = Object.values(baseSp.abilities || {}).map(a => toID(a));
    // A revealed ability only counts if this species can have it (not As One's Grim Neigh, a Mega's or a Traced one).
    if (known.ability && legalAbilities.some(a => toID(a) === toID(known.ability))) set.ability = this.dex.abilities.get(known.ability).name;
    else if (entry) {
      const a = top(entry.abilities, k => legalAbilities.includes(k));
      if (a) set.ability = this.dex.abilities.get(a).name;
    }

    // Item.
    if (known.item !== undefined) set.item = known.item;
    else if (isMega && entrySpecies.requiredItem) set.item = entrySpecies.requiredItem;
    else if (entry) {
      const it = top(entry.items, k => k !== 'nothing' && !forbiddenItems.has(k) && !this.dex.items.get(k).megaStone);
      if (it) set.item = this.dex.items.get(it).name;
    }

    // Spread.
    if (entry?.natures && !known.nature) known = { ...known, nature: top(entry.natures) };
    const spreadStr = entry ? top(entry.spreads) : undefined;
    const spread = entry?.natures && known.nature
      ? { nature: known.nature, evs: spreadFor(known.nature, rng ? this.shuffled(entry.spreads.filter(([s]) => s.startsWith(`${known.nature}:`)), rng) : entry.spreads, (known.moves || []).map(m => this.dex.moves.get(m).category), this.dex.natures.get(known.nature)) }
      : spreadStr ? parseSpread(spreadStr, this.champions) : this.defaultSpread(baseSp.name);
    set.nature = known.nature || spread.nature;
    set.evs = { ...spread.evs, ...(known.evs || {}) } as StatsTable;

    // Moves: everything revealed, then the most likely / sampled rest.
    const moves: string[] = (known.moves || []).map(m => this.dex.moves.get(m).name).filter(Boolean);
    const pool: Dist = entry ? entry.moves.filter(([m]) => !moves.some(x => toID(x) === m)) : [];
    if (entry) {
      while (moves.length < 4 && pool.length) {
        const m = rng ? pick(pool, rng) : pool[0][0];
        if (!m) break;
        const idx = pool.findIndex(([k]) => k === m);
        pool.splice(idx, 1);
        moves.push(this.dex.moves.get(m).name);
      }
    }
    if (moves.length < 4) {
      for (const m of this.generatedMoves(baseSp.name)) {
        if (moves.length >= 4) break;
        if (!moves.some(x => toID(x) === toID(m))) moves.push(m);
      }
    }
    set.moves = moves.slice(0, 4);
    if (this.tera) {
      set.teraType = known.teraType || (entry && top(entry.teras)) || baseSp.types[0];
      set.teraType = set.teraType!.charAt(0).toUpperCase() + set.teraType!.slice(1);
    }
    const backups = pool.map(([m]) => this.dex.moves.get(m).name).concat(this.generatedMoves(baseSp.name));
    return this.legalize(set, backups);
  }

  /**
   * Other sets people run on it, next to `set`, the most common first: whole ones from tournament lists, or else `set` with
   * another common item or attack. `single`: also (or only) such one-step changes, whatever the lists have.
   */
  otherSets(species: string, set: PokemonSet, limit: number, single = false): PokemonSet[] {
    const mega = this.dex.species.get(species).isMega, entry = this.chooseEntry(species, mega ? {} : this.dex.items.get(set.item).megaStone ? { item: set.item } : { noMega: true }, null);
    if (!entry) return [];
    const stone = !!this.dex.items.get(set.item).megaStone, has = set.moves.map(toID), key = (s: PokemonSet) => `${toID(s.item)}|${s.moves.map(toID).sort()}`;
    const out: PokemonSet[] = [], seen = new Set([key(set)]);
    const add = (s: PokemonSet) => { if (!seen.has(key(s))) { seen.add(key(s)); out.push(s); } };
    if (entry.sets && !single) {
      for (const x of entry.sets) if (x.share >= 0.03 && x.n >= 3 && (!stone || x.item === toID(set.item))) add(this.likelySet(species, { item: this.dex.items.get(x.item).name, moves: x.moves, ability: x.ability, nature: x.nature }));
      return out.slice(0, limit);
    }
    const share = new Map(entry.moves);
    if (!stone) for (const [i, p] of entry.items) { const it = this.dex.items.get(i); if (p >= 0.08 && it.exists && !it.megaStone) add({ ...set, item: it.name }); }
    const alternatives = entry.moves.filter(([m, p]) => p >= 0.1 && !has.includes(m) && this.dex.moves.get(m).exists).slice(0, 3);
    const rare = [...set.moves].sort((a, b) => (share.get(toID(a)) || 0) - (share.get(toID(b)) || 0)).slice(0, 2);
    for (const [m] of alternatives) for (const old of rare) add({ ...set, moves: set.moves.map(x => (x === old ? this.dex.moves.get(m).name : x)) });
    return out.filter(s => !/^choice/i.test(s.item) && s.item !== 'Assault Vest' || s.moves.every(m => this.dex.moves.get(m).category !== 'Status')).slice(0, limit);
  }

  /** Every version worth trying of a set: the other sets people run on it, and it with another common item or attack. */
  variants(species: string, set: PokemonSet): PokemonSet[] {
    const seen = new Set<string>();
    return [...this.otherSets(species, set, 4), ...this.otherSets(species, set, 6, true)].filter(x => {
      const key = `${toID(x.item)} ${x.moves.map(toID).sort()}`, fresh = !seen.has(key);
      seen.add(key);
      return fresh;
    });
  }

  /**
   * Its most common set and the other versions of it, the best first: by what each wins over the most common one in
   * quick games (`gain`, with its standard error) and how usual its moves are (`value`, both together).
   */
  tunedSets(species: string): TunedVersion[] {
    let out = this.tunedCache.get(species);
    if (out) return out;
    const base = this.likelySet(species, this.dex.species.get(species).isMega ? {} : { noMega: true }), usual = this.usualness(species, base);
    out = [{ set: base, gain: 0, error: 0, value: 0 }];
    const known = this.usage?.tuned?.[toID(species)], key = setKey(base.item, base.moves);
    // Measured before the most common set changed? Then its own measurement is the one to compare with.
    const from = !known ? undefined : known.base === key ? 0 : known.sets.find(x => setKey(x.item, x.moves) === key)?.gain;
    if (from !== undefined) for (const x of known!.sets) {
      if (setKey(x.item, x.moves) === key) continue;
      const set = this.likelySet(species, { item: this.dex.items.get(x.item).name, moves: x.moves, ability: x.ability, nature: x.nature }), gain = x.gain - from, habit = USUAL / 6 * (this.usualness(species, set) - usual);
      // Usual moves alone are no reason to change a set, nor is a gain that rounds to nothing.
      out.push({ set, gain, error: x.error, value: gain >= LEAST_GAIN ? gain + habit : Math.min(0, gain) + Math.min(0, habit) });
    }
    this.tunedCache.set(species, out.sort((a, b) => b.value - a.value));
    return out;
  }

  /**
   * The set with the stat points that won the most for it, if any beat the usual ones, and by how much. `species`: the Mega,
   * for one holding its stone. `fits`: they were measured against the points it has now. Only for teams the app builds or
   * tests: what other people run stays the usual points.
   */
  betterPoints(species: string, set: PokemonSet): (BetterPoints & { fits: boolean }) | undefined {
    const x = this.usage?.spreads?.[toID(species)]?.[setKey(set.item, set.moves)], now = `${set.nature}:${STATS.map(s => set.evs?.[s] || 0).join('/')}`;
    if (!x || x.best === now) return undefined;
    return { set: { ...set, ...parseSpread(x.best, this.champions) }, gain: x.gain, error: x.error, fits: x.usual === now };
  }

  /** How usual its moves are: the average log of the share of its players who run each (0 if they all do). */
  usualness(species: string, set: PokemonSet): number {
    const entry = this.chooseEntry(species, this.dex.species.get(species).isMega ? {} : { item: set.item || undefined, noMega: !this.dex.items.get(set.item).megaStone }, null);
    if (!entry || !set.moves.length) return 0;
    const share = new Map(entry.moves);
    return set.moves.reduce((a, m) => a + Math.log(Math.max(0.01, Math.min(1, share.get(toID(m)) || 0))), 0) / set.moves.length;
  }

  /** One spread drawn by its share, in front. */
  private shuffled(spreads: Dist, rng: Rng): Dist {
    const s = spreads.length ? pick(spreads, rng) : undefined;
    return s ? [[s, 1]] : spreads;
  }

  /**
   * A whole set from the tournament lists that fits what's known: the likeliest item's most common one, or one drawn by
   * its share (nothing for the share of sets too rare to be listed). Item and moves go together, which separate averages miss.
   */
  private listedSet(entry: UsageEntry, isMega: boolean, known: KnownInfo, forbidden: Set<string>, rng: Rng | null) {
    const moves = (known.moves || []).map(toID), item = known.item === undefined ? undefined : toID(known.item);
    const fits = entry.sets!.filter(s => (isMega || (item === undefined ? !forbidden.has(s.item) : s.item === item)) && moves.every(m => s.moves.includes(m)) && (!known.ability || s.ability === toID(known.ability)));
    if (!fits.length) return undefined;
    if (rng) {
      let x = rng() * (moves.length || item !== undefined ? fits.reduce((a, s) => a + s.share, 0) : 1);
      return fits.find(s => (x -= s.share) < 0);
    }
    const best = entry.items.find(([i]) => fits.some(s => s.item === i))?.[0];
    return fits.find(s => isMega || s.item === best) || fits[0];
  }

  /** Heuristic moveset for species with no usage data: strongest STAB attacks + Protect. */
  generatedMoves(species: string): string[] {
    const sp = this.dex.species.get(species);
    const learnset = this.learnableMoves(sp);
    const physical = sp.baseStats.atk >= sp.baseStats.spa;
    const scored = learnset
      .map(id => this.dex.moves.get(id))
      .filter((m: any) => m.exists && m.category !== 'Status' && m.basePower > 0 && !m.flags?.charge && !m.selfdestruct && !m.flags?.recharge)
      .map((m: any) => {
        let score = m.basePower * ((m.accuracy === true ? 100 : m.accuracy) / 100);
        if (sp.types.includes(m.type)) score *= 1.5;
        if ((m.category === 'Physical') !== physical) score *= 0.5;
        if (m.target === 'allAdjacentFoes') score *= 1.1;
        if (m.self?.boosts || m.selfBoost) score *= 0.8;
        return { name: m.name, type: m.type, score };
      })
      .sort((a: any, b: any) => b.score - a.score);
    const out: string[] = [];
    const types = new Set<string>();
    for (const m of scored) {
      if (out.length >= 3) break;
      if (types.has(m.type)) continue;
      types.add(m.type);
      out.push(m.name);
    }
    if (learnset.includes('protect')) out.push('Protect');
    for (const m of scored) if (out.length < 4 && !out.includes(m.name)) out.push(m.name);
    return out;
  }

  learnableMoves(sp: any): string[] {
    const out = new Set<string>();
    let cur = sp;
    for (let i = 0; i < 4 && cur?.exists; i++) {
      const ls = this.dex.species.getLearnsetData(cur.id)?.learnset || (cur.baseSpecies !== cur.name ? this.dex.species.getLearnsetData(toID(cur.baseSpecies))?.learnset : null);
      if (ls) for (const id of Object.keys(ls)) out.add(id);
      cur = cur.prevo ? this.dex.species.get(cur.prevo) : null;
    }
    return [...out];
  }
}

/** Parse a Showdown team paste into sets (levels forced to 50). */
export function importTeam(paste: string): PokemonSet[] {
  const team: PokemonSet[] | null = Teams.import(paste.trim());
  if (!team || !team.length) throw new Error('Could not read that team. Paste it in Showdown export format.');
  for (const s of team) {
    s.level = 50;
    s.evs = { ...zeroStats(), ...(s.evs || {}) };
    s.ivs = { ...zeroStats(31), ...(s.ivs || {}) };
    if (!s.nature) s.nature = 'Serious';
  }
  return team;
}

export function exportTeam(team: PokemonSet[]): string {
  // Drop "nicknames" that are just the base species (Calyrex (Calyrex-Shadow) → Calyrex-Shadow).
  return Teams.export(team.map(s => {
    const sp = Dex.species.get(s.species);
    const plainName = !s.name || toID(s.name) === toID(s.species) || (sp.exists && toID(s.name) === toID(sp.baseSpecies));
    return { ...s, name: plainName ? '' : s.name, level: 50 };
  }));
}

export function validateTeam(formatId: string, team: PokemonSet[]): string[] {
  const v = new TeamValidator(getFormat(formatId).id);
  return v.validateTeam(team) || [];
}
