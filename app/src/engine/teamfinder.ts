/**
 * Team finder: search for strong 6-Pokémon teams for a regulation.
 *
 * 1. Candidate pool: the most-used Pokémon with their most common sets (usage stats).
 * 2. Metagame model: recent tournament top-cut teams (teambuilder/meta/events, up to half the
 *    model), plus representative opponent teams sampled from usage and teammate data.
 * 3. A starting field: recent tournament teams and teams drawn the way people build.
 * 4. Test games against the metagame decide. The best teams get one-member changes, those play too,
 *    and so on for a few generations; then the best of all race (race.ts).
 *
 * A pairwise table (damage and speed) over the whole pool says what each team brings and leads.
 */
import { Dex, STATS, toID, type PokemonSet } from '../ps.ts';
import { getFormat, isRestricted } from '../data/formats.ts';
import { loadUsage, type UsageData, type UsageEntry } from '../data/usage.ts';
import { SetFactory, makeRng, exportTeam, importTeam, type Rng } from '../data/sets.ts';
import { calcBattle, pairCalc, heuristicMatrix, matchupTable, type PickOption } from './preview.ts';
import { solveZeroSum } from './nash.ts';
import { race, pulled, type Round } from './race.ts';
import { getPool } from './pool.ts';
import { loadFastGames } from './games-file.ts';
import type { MatchItem } from './fast-games.ts';
import type { ConcreteBoard } from './state.ts';
import type { GameItem } from './sim.ts';
import { loadCurated, type EventTop, type Field, type FieldSetting } from '../data/curated.ts';
import { LEAST_GAIN, USUAL, setKey } from '../data/tuned-sets.ts';
import { expectedWinRate, ratingBonus, type Results } from '../data/results.ts';

const STAT_LABELS = { hp: 'HP', atk: 'Atk', def: 'Def', spa: 'SpA', spd: 'SpD', spe: 'Spe' };
/** Stat points in words: "Relaxed, 32 HP / 32 Def / 2 SpD". */
const pointsText = (s: PokemonSet) => `${s.nature}, ${STATS.filter(k => s.evs[k]).map(k => `${s.evs[k]} ${STAT_LABELS[k]}`).join(' / ') || 'no points'}`;

export interface FinderOptions {
  quality?: 'fast' | 'normal' | 'deep';
  /** Species that must be on every team. */
  include?: string[];
  /**
   * Sets that must be on every team, exactly as given (your own Pokémon): the search fills the rest.
   * A Pokémon named in both `keep` and `include` counts once, with the set in `keep`.
   */
  keep?: PokemonSet[];
  /** Species to leave out. */
  exclude?: string[];
  /**
   * Test this exact team instead of searching (testTeam()): it plays every metagame team, and the
   * result lists each matchup and the metagame Pokémon that threaten it most.
   */
  mine?: PokemonSet[];
  /**
   * Search for teams that beat this team (its exact sets): they play their test games only
   * against it.
   */
  target?: PokemonSet[];
  /** Who it plays: the field file's real teams (the forecast for the next major) where there is one, `field:day2:6` for one of its other settings (Field.views), or `recent`: recent top cuts and teams drawn from usage. */
  against?: 'field' | 'recent' | `field:${string}`;
  /** For measurement scripts: finalists, and games per finalist and metagame team (all of them, no race). */
  tune?: { seed?: number; slow?: boolean; noResults?: boolean; top?: number; games?: number; q?: Record<string, unknown>; onGames?: (g: { t: number; o: number; g: number; v: number; model: number }[]) => void };
}
export interface Swap {
  out: string;
  in: string;
  /** Its set (the best measured one that fits). */
  paste: string;
  winRate: number;
  /** Win rate change against your team as it is, in points. */
  delta: number;
  /** How far luck could move that change either way (95%, in points). */
  margin: number;
  /** Which of the listed threats the newcomer beats one-on-one. */
  answers: string[];
  /** With tournament records: the change in `expected` (see FoundTeam), in points. Swaps are ranked by it. */
  gain?: number;
}
/** One change to one of your sets: another item, or one attack swapped for another. */
export interface Tweak {
  species: string;
  /** "Choice Specs instead of Life Orb", "Draco Meteor instead of Dragon Pulse". */
  what: string;
  /** The changed set. */
  paste: string;
  winRate: number;
  /** Win rate change against your team as it is, over the same games (same seeds), in points. */
  delta: number;
  /** How far luck could move that change either way (95%, in points). */
  margin: number;
}
export interface Threat {
  species: string;
  /** Your Pokémon that lose the 1-on-1 to it / beat it. */
  beats: string[];
  answers: string[];
  /** Share of metagame teams that bring it (0-100). */
  share: number;
}
export interface FoundTeam {
  species: string[];
  paste: string;
  /** Simulated win rate against the metagame teams (0-100). */
  winRate: number;
  /** With tournament records: how often it should beat an average tournament team, by its games and those records (0-100). Teams are ranked by it. */
  expected?: number;
  /** Part of that from the records of its six, in points. */
  records?: number;
  /** Games it played, and how far luck could move the win rate either way (95%, in points). */
  games?: number;
  margin?: number;
  /** The fast score from the damage and speed table. It picks which set tweaks to test; it says little about strength. */
  fitness: number;
  /** Members with a better set than their most common one: what's different, and what that gained in games with real tournament teams (points, ± 95%). */
  tuned?: { species: string; what: string; gain: number; margin: number }[];
  /** Members whose stat points aren't the usual ones: what they are, what the usual ones were, and what that gained in games they were brought to (points, ± 95%). */
  points?: { species: string; now: string; was: string; gain: number; margin: number }[];
  /** Set when it's exactly a recent tournament team's six: whose, and where. */
  source?: string;
  highlights: string[];
  bestMatchups: string[];
  worstMatchups: string[];
  /** The same two best and two worst matchups, structured for the UI: species, and a label for named (tournament) teams. */
  bestVs?: VsTeam[];
  worstVs?: VsTeam[];
  /** Every metagame team played, worst first (testTeam() only). */
  matchups?: { species: string[]; source: string; win: number }[];
}
export interface VsTeam { win: number; species: string[]; label: string }
export interface FinderResult {
  format: string;
  source: { month: string; rating: number; battles: number; borrowedFrom?: string; lists?: UsageData['lists'] };
  teams: FoundTeam[];
  meta: string[][];
  /** Where each metagame team came from: "Tzegu, 1st at METAVGC ARENA #8 (2026-12-19)", or "" if sampled from usage. */
  metaSource?: string[];
  /** The metagame Pokémon your team handles worst (testTeam() only). */
  threats?: Threat[];
  /** How many swaps the test games chose from. */
  swapsTried?: number;
  /** The best single swaps, each played against the metagame like your team (testTeam() only). */
  swaps?: Swap[];
  /** Item and attack changes worth trying, played the same way (testTeam() only). */
  tweaks?: Tweak[];
  /** How many Pokémon were fixed in advance (`keep` + `include`): they come first on every team. */
  locked?: number;
  /** The team the search was asked to beat (its species), when there was one. */
  target?: string[];
  /** The field file it played, if it did: how many real teams, and the major they are a forecast for (none: a past regulation's top cuts). */
  field?: { teams: number; forecast?: string; date?: string; made?: string; setting?: FieldSetting };
  /** Played by Tyranitar's quick pilots (fast-games.ts), not the app's own simulator. */
  quick?: boolean;
  /** The tournament records behind `expected`. */
  results?: { events: number; teams: number; matches: number };
  games: number;
  ms: number;
}

interface PoolMon {
  key: string;
  species: string;
  base: string;
  set: PokemonSet;
  usage: number;
  entry: UsageEntry;
  mega: boolean;
  restricted: boolean;
  speed: number;
  /** Cached for the search, which scores hundreds of thousands of teams (see traitsOf, logLift, legalTeam). */
  traits?: Traits;
  logLift?: number[];
  num?: string | number;
}
/** What composition() needs to know about one set. */
interface Traits {
  speedControl: boolean[];
  fakeOut: boolean;
  intimidate: boolean;
  redirect: boolean;
  weather: string;
  abuses: Record<string, boolean>;
  weak: string[];
}

/** How much a set change's effect differs from team to team, and what's known of one nobody measured (the average of those measured): in win rate. */
const TEAM_SPREAD = 0.015, UNMEASURED = { gain: -0.01, error: 0.016 };
/** How much longer a game takes with the better player (MatchItem.wide). */
const WIDE_TIME = 5;
/** Test my team: how many set changes play, the likeliest first, before the best of them play on. */
const TWEAKS = 8;
/** Against one team, this many quick games per block first learn what each side should bring: that predicted ladder results best, but costs too much against a whole metagame. */
const AIM_SCOUT = 48;
/** How many games the matchup model counts for next to the played ones, in single matchups. */
const MODEL_GAMES = 2;
const SPEED_CONTROL = ['tailwind', 'trickroom', 'icywind', 'electroweb', 'thunderwave'];
const SETTERS: Record<string, string> = { drought: 'sun', drizzle: 'rain', sandstream: 'sand', snowwarning: 'snow', orichalcumpulse: 'sun' };
const ABUSERS: Record<string, string[]> = {
  sun: ['chlorophyll', 'solarpower', 'protosynthesis', 'harvest', 'flowergift'],
  rain: ['swiftswim', 'raindish', 'dryskin', 'hydration'],
  sand: ['sandrush', 'sandforce'],
  snow: ['slushrush', 'icebody'],
};

/** The usual set. "Dragonite" is one that doesn't Mega Evolve ("Dragonite-Mega" does), though most Dragonite may hold the stone. */
function usualSet(factory: SetFactory, name: string, used?: Set<string>): PokemonSet {
  return factory.likelySet(name, factory.dex.species.get(name).isMega ? {} : { noMega: true }, used);
}

function buildPool(factory: SetFactory, usage: UsageData, size: number, exclude: Set<string>): PoolMon[] {
  const out: PoolMon[] = [];
  const seenBase = new Map<string, number>();
  for (const e of usage.entries) {
    if (out.length >= size) break;
    const sp = factory.dex.species.get(e.species);
    if (!sp.exists || !factory.isLegalSpecies(e.species)) continue;
    const base = factory.baseSpeciesOf(e.species);
    if (exclude.has(toID(base)) || exclude.has(sp.id)) continue;
    // At most two formes per base species (e.g. Charizard-Mega-Y and Charizard-Mega-X).
    const n = seenBase.get(base) || 0;
    if (n >= 2) continue;
    seenBase.set(base, n + 1);
    let set: PokemonSet;
    try { set = usualSet(factory, e.species); } catch { continue; }
    if (!set.moves.length) continue;
    out.push({ key: e.species, species: e.species, base, set, usage: e.usage, entry: e, mega: !!sp.isMega, restricted: isRestricted(factory.dex, e.species), speed: 0 });
  }
  return out;
}

/** Full pairwise table over the pool, in blocks (custom games allow up to 24 per side). */
function poolTable(formatId: string, pool: PoolMon[]): { m: number[][]; dmg: number[][] } {
  const n = pool.length;
  const dmg = Array.from({ length: n }, () => new Array(n).fill(0));
  const faster = Array.from({ length: n }, () => new Array(n).fill(false));
  const B = 20;
  for (let i0 = 0; i0 < n; i0 += B) {
    for (let j0 = 0; j0 < n; j0 += B) {
      const A = pool.slice(i0, i0 + B), D = pool.slice(j0, j0 + B);
      const b = calcBattle(formatId, A.map(x => x.set), D.map(x => x.set));
      A.forEach((_, a) => {
        const pa = b.sides[0].pokemon[a];
        if (j0 === 0) pool[i0 + a].speed = pa.getStat('spe', false, false);
        D.forEach((__, d) => {
          const h = pairCalc(b, pa, b.sides[1].pokemon[d]);
          dmg[i0 + a][j0 + d] = h.dmg;
          faster[i0 + a][j0 + d] = h.faster;
        });
      });
    }
  }
  const hits = (x: number) => (x <= 0 ? 8 : Math.min(8, Math.ceil(0.98 / x)));
  const m = dmg.map((row, i) => row.map((d, j) => {
    const edge = hits(dmg[j][i]) - hits(d) + (faster[i][j] && !faster[j][i] ? 0.5 : !faster[i][j] && faster[j][i] ? -0.5 : 0);
    return Math.tanh(0.8 * edge);
  }));
  return { m, dmg };
}

function teammateLift(pool: PoolMon[], i: number, j: number): number {
  const tm = pool[i].entry.teammates.find(([s]) => s === pool[j].species)?.[1] || 0;
  return tm / Math.max(0.01, pool[j].usage);
}

/**
 * Teams drawn the way people build: each member by its usage and how often it's seen with the others.
 * `start` holds members every team has; `allow` limits the rest. `size` is less than six for a part team.
 */
function sampleTeams(pool: PoolMon[], count: number, rng: Rng, start: number[] = [], allow: (i: number) => boolean = () => true, size = 6): number[][] {
  const teams: number[][] = [];
  const seen = new Set<string>();
  // A tested team may already break the finder's own limits (three Mega Stones, say): then it just gets no more of those.
  const over = !legalTeam(pool, start);
  for (let t = 0; t < count * 4 && teams.length < count; t++) {
    const team = [...start];
    const pickW = (w: number[]) => {
      let r = rng() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < w.length; i++) if ((r -= w[i]) <= 0) return i;
      return w.length - 1;
    };
    if (!team.length) team.push(pickW(pool.map((p, i) => (allow(i) ? p.usage : 0))));
    while (team.length < size) {
      const w = pool.map((p, j) => {
        if (team.includes(j) || !allow(j)) return 0;
        if (team.some(i => pool[i].base === p.base)) return 0;
        if (over ? p.mega || p.restricted || team.some(i => dexNum(pool[i].species) === dexNum(p.species)) : !legalTeam(pool, [...team, j])) return 0;
        if (p.mega && team.filter(i => pool[i].mega).length >= 2) return 0;
        const lift = team.reduce((a, i) => a + teammateLift(pool, i, j), 0) / team.length;
        return p.usage * Math.pow(0.2 + lift, 2);
      });
      if (w.every(x => x <= 0)) break;
      team.push(pickW(w));
    }
    if (team.length < size) continue;
    const key = [...team].sort().join(',');
    if (seen.has(key)) continue;
    seen.add(key);
    teams.push(team);
  }
  return teams;
}

function weaknesses(set: PokemonSet): string[] {
  const sp = Dex.species.get(set.species);
  return Dex.types.names().filter((t: string) => Dex.getEffectiveness(t, sp.types) > 0 && Dex.getImmunity(t, sp.types));
}

function traitsOf(p: PoolMon): Traits {
  if (p.traits) return p.traits;
  const { set } = p, moves: string[] = set.moves.map(toID), ability: string = toID(set.ability);
  const some = (ids: string[]) => moves.some(id => ids.includes(id));
  return p.traits = {
    speedControl: SPEED_CONTROL.map(id => moves.includes(id)),
    fakeOut: some(['fakeout']),
    intimidate: ability === 'intimidate',
    redirect: some(['followme', 'ragepowder']),
    weather: SETTERS[ability] || (toID(set.item) === 'charizarditey' ? 'sun' : ''),
    abuses: Object.fromEntries(Object.keys(ABUSERS).map(w => [w, ABUSERS[w].includes(ability) ||
      (w === 'sun' && some(['weatherball', 'solarbeam', 'hydrosteam'])) ||
      (w === 'rain' && some(['weatherball', 'thunder', 'hurricane']))])),
    weak: weaknesses(set),
  };
}

function composition(pool: PoolMon[], team: number[], withNotes = true): { score: number; notes: string[] } {
  const traits = team.map(i => traitsOf(pool[i]));
  const names = (has: (t: Traits) => boolean) => team.filter((_, k) => has(traits[k])).map(i => pool[i].set.species).join(', ');
  let s = 0;
  const notes: string[] = [];
  const sc = SPEED_CONTROL.filter((_, k) => traits.some(t => t.speedControl[k]));
  s += Math.min(2, sc.length) * 0.03;
  if (withNotes && sc.length) notes.push('Speed control: ' + sc.map(id => Dex.moves.get(id).name).join(', '));
  let fo = 0, intim = 0, redirect = 0, megas = 0;
  for (const [k, t] of traits.entries()) {
    if (t.fakeOut) fo++;
    if (t.intimidate) intim++;
    if (t.redirect) redirect++;
    if (pool[team[k]].mega) megas++;
  }
  if (fo) { s += 0.03 + (fo > 1 ? 0.01 : 0); if (withNotes) notes.push('Fake Out: ' + names(t => t.fakeOut)); }
  if (intim) { s += 0.03; if (withNotes) notes.push('Intimidate: ' + names(t => t.intimidate)); }
  if (redirect) { s += 0.02; if (withNotes) notes.push('Redirection: ' + names(t => t.redirect)); }
  if (megas === 0) s -= 0.03;
  if (megas > 2) s -= 0.08 * (megas - 2);
  // Weather cores. A Pokémon that sets another weather works against this one, whatever its moves.
  for (const [k, { weather }] of traits.entries()) {
    const uses = (t: Traits, q: number) => q !== k && t.abuses[weather] && (!t.weather || t.weather === weather);
    if (!weather || !traits.some(uses)) continue;
    s += 0.04;
    if (withNotes) notes.push(`${weather[0].toUpperCase() + weather.slice(1)} core: ${pool[team[k]].set.species} + ${team.filter((_, q) => uses(traits[q], q)).map(i => pool[i].set.species).join(', ')}`);
  }
  // Shared weaknesses.
  const weak = new Map<string, number>();
  for (const t of traits) for (const type of t.weak) weak.set(type, (weak.get(type) || 0) + 1);
  for (const [t, n] of weak) if (n >= 3) { s -= 0.025 * (n - 2); if (withNotes) notes.push(`Watch out: ${n} Pokémon weak to ${t}`); }
  // Proven partnerships from the stats.
  let lift = 0, pairs = 0;
  for (let a = 0; a < team.length; a++) {
    const row = pool[team[a]].logLift ||= [];
    for (let b = a + 1; b < team.length; b++) { lift += row[team[b]] ??= Math.log(0.25 + teammateLift(pool, team[a], team[b])); pairs++; }
  }
  s += 0.02 * (lift / pairs);
  return { score: s, notes };
}

let restrictedLimit: number | null = null;
let dexNum: (species: string) => string | number = name => name;
function legalTeam(pool: PoolMon[], team: number[]): boolean {
  let megas = 0, restricted = 0;
  for (let a = 0; a < team.length; a++) {
    const p = pool[team[a]];
    // Species Clause is by Pokédex number: Basculegion and Basculegion-F count as the same Pokémon.
    p.num ??= dexNum(p.species);
    for (let b = 0; b < a; b++) if (pool[team[b]].base === p.base || pool[team[b]].num === p.num) return false;
    if (p.mega) megas++;
    if (p.restricted) restricted++;
  }
  return megas <= 2 && (restrictedLimit === null || restricted <= restrictedLimit);
}

export async function findTeams(formatId: string, opts: FinderOptions = {}, onProgress?: (msg: string, frac: number) => void): Promise<FinderResult> {
  const t0 = Date.now();
  const format = getFormat(formatId);
  restrictedLimit = format.restrictedLimit;
  const quality = opts.quality || 'normal';
  // `field`: teams that start. `generations` times the best `parents` get `changes` one-member changes each; these
  // steps play `per` games per metagame team. The best `last` then race: `finals` is the same for each round. `race`:
  // the same for the race between a tested team's swaps.
  // `top`: teams shown. `test`: games per metagame team for a tested team, `variants`: for its variants. `swaps`: how many to try.
  const slowQ = {
    fast: { pool: 36, meta: 16, field: 20, generations: 3, parents: 2, changes: 3, per: 1, last: 8, finals: [1, 1, 2] as Round[], race: [1, 1, 2], top: 8, test: 8, variants: 4, swaps: 10, scout: 0 },
    normal: { pool: 48, meta: 24, field: 32, generations: 5, parents: 3, changes: 3, per: 1, last: 10, finals: [1, 1, 2] as Round[], race: [1, 1, 2], top: 8, test: 16, variants: 8, swaps: 18, scout: 0 },
    deep: { pool: 64, meta: 36, field: 64, generations: 6, parents: 4, changes: 5, per: 1, last: 14, finals: [1, 2, 4] as Round[], race: [1, 2, 4], top: 12, test: 32, variants: 16, swaps: 30, scout: 0 },
  }[quality];
  // With Tyranitar's games (fast-games.ts), about 15 times as many fit in the same time. `scout`: see MatchItem.
  // `wide` rounds have the better player: only worth its time in the long search, where teams play enough games that luck
  // no longer hides what the quick one misjudges (docs/BENCHMARKS.md).
  const fastQ: typeof slowQ = {
    fast: { pool: 36, meta: 30, field: 40, generations: 4, parents: 3, changes: 5, per: 2, last: 14, finals: [2, 4, 8], race: [2, 4, 8], top: 8, test: 48, variants: 32, swaps: 16, scout: 0 },
    normal: { pool: 48, meta: 40, field: 64, generations: 8, parents: 4, changes: 6, per: 2, last: 16, finals: [2, 6, 16], race: [2, 6, 16], top: 8, test: 96, variants: 64, swaps: 24, scout: 0 },
    deep: { pool: 64, meta: 64, field: 128, generations: 20, parents: 6, changes: 8, per: 2, last: 24, finals: [4, 16, { wide: 8 }, { wide: 8 }], race: [4, 8, 16, 32], top: 12, test: 256, variants: 192, swaps: 80, scout: 0 },
  }[quality];
  const fastGames = format.champions && !opts.tune?.slow ? await loadFastGames().catch(() => null) : null;
  const Q = { ...(fastGames ? fastQ : slowQ), ...opts.tune?.q };
  onProgress?.('Loading usage statistics', 0.02);
  const usage = await loadUsage(format.id);
  if (!usage) throw new Error(`No usage statistics are available for ${format.name}.`);
  const factory = new SetFactory(format.id, usage);
  dexNum = name => factory.dex.species.get(name).num || name;
  const exclude = new Set((opts.exclude || []).map(toID));
  let pool = buildPool(factory, usage, Q.pool, exclude);
  // Make sure requested Pokémon are present.
  for (const name of opts.include || []) {
    const sp = factory.dex.species.get(name);
    if (!sp.exists) throw new Error(`Unknown Pokémon: ${name}`);
    if (!pool.some(p => p.base === factory.baseSpeciesOf(sp.name) || p.species === sp.name)) {
      const entry = factory.entriesFor(sp.name)[0];
      const set = usualSet(factory, sp.name);
      pool.push({ key: sp.name, species: sp.name, base: factory.baseSpeciesOf(sp.name), set, usage: entry?.usage || 0.001,
        entry: entry || { species: sp.name, usage: 0.001, abilities: [], items: [], spreads: [], moves: [], teras: [], teammates: [] }, mega: !!sp.isMega, restricted: isRestricted(factory.dex, sp.name), speed: 0 });
    }
  }
  // Recent tournament top cuts: their Pokémon join the pool (as Megas when they Mega Evolved).
  let events: EventTop[] = [], results: Results | null = null, field: Field | null = null;
  try { const c = await loadCurated(format.id); events = c?.events || []; results = c?.results || null; if (opts.against !== 'recent') field = fieldAs(c?.field, opts.against); } catch { /* no teambuilder data */ }
  if (opts.tune?.noResults) results = null;
  const eventTeams: { species: string[]; source: string; short: string; paste?: string }[] = [];
  const addToPool = (name: string): boolean => {
    const sp = factory.dex.species.get(name);
    if (!sp.exists || !factory.isLegalSpecies(sp.name)) return false;
    if (exclude.has(toID(factory.baseSpeciesOf(sp.name))) || exclude.has(sp.id)) return false;
    if (pool.some(p => p.species === sp.name)) return true;
    let set: PokemonSet;
    try { set = usualSet(factory, sp.name); } catch { return false; }
    if (!set.moves.length) return false;
    const entry = factory.entriesFor(sp.name)[0];
    pool.push({ key: sp.name, species: sp.name, base: factory.baseSpeciesOf(sp.name), set, usage: entry?.usage || 0.001,
      entry: entry || { species: sp.name, usage: 0.001, abilities: [], items: [], spreads: [], moves: [], teras: [], teammates: [] }, mega: !!sp.isMega, restricted: isRestricted(factory.dex, sp.name), speed: 0 });
    return true;
  };
  const ordinal = (n: number | null) => n === null ? '' : n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `top ${n <= 4 ? 4 : 8}`;
  const place = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'}`;
  for (const ev of [...events].sort((a, b) => b.date.localeCompare(a.date))) {
    for (const t of ev.teams) {
      // Each Pokémon as its Mega forme if it Mega Evolved in that run.
      const species = t.pokemon.map(n => t.megaForms.find(f => factory.baseSpeciesOf(f) === factory.baseSpeciesOf(n)) || n);
      if (species.length === 6 && species.every(addToPool)) {
        eventTeams.push({
          species,
          paste: t.paste,
          source: `${t.player}${t.place ? `, ${ordinal(t.place)}` : ''} at ${ev.name.replace(/\s*\|.*$/, '').trim()} (${ev.date})`,
          short: `${t.player}'s team${t.place ? ` (${ordinal(t.place)})` : ''}`,
        });
      }
    }
  }
  // The field file's teams are drawn so that any number of the first ones is a fair sample of it.
  const fieldTeams = (field?.teams || []).filter(t => t.species.every(addToPool)).map(t => ({ species: t.species, paste: t.paste, source: `${t.place ? `${place(t.place)} at ` : ''}${t.event} (${t.date})`, short: `${t.event}${t.place ? ` (${place(t.place)})` : ''}` }));
  // And everyone who did better than average in this regulation's tournaments.
  for (const [id, r] of Object.entries(results?.ratings || {})) if (r.rating > 0) addToPool(id);
  pool = pool.filter((p, i) => pool.findIndex(q => q.key === p.key) === i);
  const includeIdx = (opts.include || []).map(name => {
    const sp = factory.dex.species.get(name);
    return pool.findIndex(p => p.species === sp.name || (p.base === factory.baseSpeciesOf(sp.name) && !sp.isMega));
  }).filter(i => i >= 0);

  const rng = makeRng(opts.tune?.seed || 20261219);
  // Metagame: the field file's teams, all of them real; else up to half recent tournament teams (newest first, no repeats), the rest sampled from
  // usage, interleaved so the test games (the first simMeta) cover both kinds.
  const real: number[][] = [], realSource: string[] = [], realShort: string[] = [];
  /** Their exact lists, by team. */
  const sheets = new Map<number[], PokemonSet[]>();
  const seenTeam = new Set<string>();
  for (const t of fieldTeams.length >= 40 ? fieldTeams : eventTeams) {
    if (real.length >= (fieldTeams.length >= 40 ? Q.meta : Math.floor(Q.meta / 2))) break;
    const idx = t.species.map(n => pool.findIndex(p => p.species === n));
    const key = [...idx].sort((a, b) => a - b).join(',');
    if (idx.some(i => i < 0) || !legalTeam(pool, idx) || seenTeam.has(key)) continue;
    seenTeam.add(key);
    real.push(idx);
    if (t.paste) {
      const sets = importTeam(t.paste), own = idx.map(i => sets.find(s => dexNum(s.species) === dexNum(pool[i].species))!);
      if (own.every(Boolean)) sheets.set(idx, own.map(s => ({ ...s, name: s.species })));
    }
    realSource.push(t.source);
    realShort.push(t.short);
  }
  const sampled = sampleTeams(pool, Q.meta - real.length, rng);
  // With tournament lists, the drawn teams run sets drawn from them too.
  if (usage.lists) for (const t of sampled) {
    const used = new Set<string>();
    sheets.set(t, t.map(i => {
      const set = factory.sampleSet(pool[i].species, rng, pool[i].mega ? {} : { noMega: true }, used);
      if (set.item) used.add(toID(set.item));
      return { ...set, name: set.species };
    }));
  }
  const meta: number[][] = [], metaSource: string[] = [], metaShort: string[] = [];
  for (let i = 0; i < Math.max(real.length, sampled.length); i++) {
    if (i < real.length) { meta.push(real[i]); metaSource.push(realSource[i]); metaShort.push(realShort[i]); }
    if (i < sampled.length) { meta.push(sampled[i]); metaSource.push(''); metaShort.push(''); }
  }
  // Testing a given team: its exact sets join the pool (after the metagame is drawn, so they're not in it).
  const mineIdx: number[] = [];
  for (const [k, set] of (opts.mine || []).entries()) {
    const sp = factory.dex.species.get(set.species);
    if (!sp.exists) throw new Error(`Unknown Pokémon: ${set.species}`);
    const entry = factory.entriesFor(sp.name)[0];
    pool.push({ key: `mine:${k}`, species: set.species, base: factory.baseSpeciesOf(sp.name), set, usage: entry?.usage || 0.001,
      entry: entry || { species: sp.name, usage: 0.001, abilities: [], items: [], spreads: [], moves: [], teras: [], teammates: [] }, mega: !!sp.isMega || !!(set.item && factory.dex.items.get(set.item).megaStone), restricted: isRestricted(factory.dex, sp.name), speed: 0 });
    mineIdx.push(pool.length - 1);
  }
  // Your own sets that every team must keep, likewise. One pasted without moves gets its usual set.
  const keepIdx: number[] = [];
  for (const [k, given] of (opts.keep || []).entries()) {
    const sp = factory.dex.species.get(given.species);
    if (!sp.exists) throw new Error(`Unknown Pokémon: ${given.species}`);
    const set = given.moves?.length ? given : factory.likelySet(sp.name, given.item ? { item: given.item } : {});
    const entry = factory.entriesFor(sp.name)[0];
    pool.push({ key: `keep:${k}`, species: given.species, base: factory.baseSpeciesOf(sp.name), set, usage: entry?.usage || 0.001,
      entry: entry || { species: sp.name, usage: 0.001, abilities: [], items: [], spreads: [], moves: [], teras: [], teammates: [] }, mega: !!sp.isMega || !!(set.item && factory.dex.items.get(set.item).megaStone), restricted: isRestricted(factory.dex, sp.name), speed: 0 });
    keepIdx.push(pool.length - 1);
  }
  const locked = [...keepIdx];
  for (const i of includeIdx) if (!locked.some(j => dexNum(pool[j].species) === dexNum(pool[i].species))) locked.push(i);
  if (locked.length > 6) throw new Error(`A team has six Pokémon; ${locked.length} are locked in.`);
  if (locked.length && !legalTeam(pool, locked)) {
    const names = locked.map(i => pool[i].species).join(', ');
    const megas = locked.filter(i => pool[i].mega).length;
    throw new Error(megas > 2 ? `The finder builds teams with at most two Mega Evolutions, and ${megas} of these have one: ${names}.`
      : restrictedLimit !== null && locked.filter(i => pool[i].restricted).length > restrictedLimit ? `This regulation allows ${restrictedLimit} restricted Pokémon per team: ${names}.`
        : `These can't be on one team (two of the same Pokémon): ${names}.`);
  }
  const targetIdx: number[] = [];
  for (const [k, set] of (opts.target || []).entries()) {
    const sp = factory.dex.species.get(set.species);
    if (!sp.exists) throw new Error(`Unknown Pokémon: ${set.species}`);
    const entry = factory.entriesFor(sp.name)[0];
    pool.push({ key: `target:${k}`, species: set.species, base: factory.baseSpeciesOf(sp.name), set, usage: entry?.usage || 0.001,
      entry: entry || { species: sp.name, usage: 0.001, abilities: [], items: [], spreads: [], moves: [], teras: [], teammates: [] }, mega: !!sp.isMega || !!(set.item && factory.dex.items.get(set.item).megaStone), restricted: isRestricted(factory.dex, sp.name), speed: 0 });
    targetIdx.push(pool.length - 1);
  }
  const aiming = targetIdx.length > 0;
  /** What the tournament records of a team's Pokémon add to its win rate (nothing when it only has to beat one team). */
  const megaOf = (p: PoolMon): string => { const stone = p.set.item && factory.dex.items.get(p.set.item).megaStone; return stone ? stone[factory.dex.species.get(p.species).name] || Object.values(stone)[0] : p.species; };
  const recordsOf = (team: number[]) => (aiming ? 0 : ratingBonus(results, team.map(i => megaOf(pool[i]))));
  /** Players with the usual moves win more than games say (docs/BENCHMARKS.md): what a member's unusual ones take off its team's win rate. */
  const unusualOf = new Map<PokemonSet, number>();
  const unusual = (i: number, set: PokemonSet): number => {
    let x = unusualOf.get(set);
    if (x === undefined) { const name = megaOf(pool[i]); unusualOf.set(set, x = USUAL / 6 * (factory.usualness(name, set) - factory.usualness(name, usualSet(factory, name)))); }
    return x;
  };
  const bonusOf = (team: number[], sets: PokemonSet[]) => recordsOf(team) + (aiming ? 0 : team.reduce((a, i, k) => a + unusual(i, sets[k]), 0));
  /** Pool entries a found team may use (not the tested or targeted teams' own sets). */
  const usable = (i: number) => !/^(mine|target|tweak):/.test(pool[i].key);
  /** A set the finder gives out, with stat points that beat the usual ones where some were found (tuned-sets.ts). */
  const respreads = new Map<string, NonNullable<FoundTeam['points']>[number]>();
  const withBetterPoints = (i: number, set: PokemonSet): PokemonSet => {
    const species = megaOf(pool[i]), x = factory.betterPoints(species, set);
    if (!x?.fits) return set;
    respreads.set(`${species} ${pointsText(x.set)}`, { species: pool[i].species, now: pointsText(x.set), was: pointsText(set), gain: Math.round(x.gain * 1000) / 10, margin: Math.round(1960 * x.error) / 10 });
    return x.set;
  };
  /**
   * The best sets for a team's members together: versions people run, by what they gained in thousands of games (tuned-sets.ts),
   * no item twice. Your own sets stay as they are. Against one team the measurements, made against the whole metagame, don't count.
   */
  const bestSets = (team: number[]): PokemonSet[] => {
    const own = team.map(i => pool[i].key.startsWith('keep:')), taken = new Set(team.filter((_, k) => own[k]).map(i => toID(pool[i].set.item)));
    const versions = team.map((i, k) => (own[k] ? [{ set: pool[i].set, value: 0 }] : aiming ? [{ set: pool[i].set, value: 0 }] : factory.tunedSets(pool[i].species).slice(0, 5)));
    let best: PokemonSet[] = [], top = -Infinity;
    const place = (k: number, sets: PokemonSet[], used: Set<string>, value: number) => {
      if (value <= top) return;
      if (k === team.length) { best = sets; top = value; return; }
      let any = false;
      for (const { set, value: v } of versions[k]) {
        const item = toID(set.item);
        if (item && used.has(item) && !own[k]) continue;
        any = true;
        place(k + 1, [...sets, set], new Set(used).add(item), value + v);
      }
      // All its items are taken: its next most common one.
      if (!any) { const set = usualSet(factory, pool[team[k]].species, used); place(k + 1, [...sets, set], new Set(used).add(toID(set.item)), value - 0.03); }
    };
    place(0, [], taken, 0);
    return best.map((x, k) => ({ ...(own[k] ? x : withBetterPoints(team[k], x)), name: x.species }));
  };

  onProgress?.('Calculating matchups across the metagame', 0.06);
  const { m } = poolTable(format.id, pool);

  // Fast score: average advantage in the table against the metagame teams + composition.
  const fitCache = new Map<string, number>();
  /** The same for the same members in any order. */
  const teamKey = (team: number[]): string => [...team].sort((a, b) => a - b).join();
  const fitness = (team: number[], key = teamKey(team)): number => {
    const c = fitCache.get(key);
    if (c !== undefined) return c;
    let v = 0;
    for (const o of meta) {
      let answer = 0, exposed = 0;
      for (const j of o) { let b = -1; for (const i of team) if (m[i][j] > b) b = m[i][j]; answer += b; }
      for (const i of team) {
        // Expected exposure: average of the worst two matchups each of our Pokémon faces.
        const row = m[i];
        let lo = Infinity, lo2 = Infinity;
        for (const j of o) { const x = row[j]; if (x < lo) { lo2 = lo; lo = x; } else if (x < lo2) lo2 = x; }
        exposed += (lo + lo2) / 2;
      }
      v += (answer / o.length + exposed / team.length) / 2;
    }
    v /= meta.length;
    v += composition(pool, team, false).score;
    fitCache.set(key, v);
    return v;
  };
  const testing = mineIdx.length > 0;
  // Tyranitar can't read a set or two of some rarer team: then everything is played in the slower simulator.
  const readable = !!fastGames && pool.every(p => fastGames.team(exportTeam([p.set])) >= 0) && [...sheets.values()].every(s => fastGames.team(exportTeam(s)) >= 0);
  /**
   * Every set worth trying on the tested team, one change each: the other sets people run on its members, and theirs with
   * another common item or attack. Their nature, points and ability stay. `gain`: what's known of it from other teams (less surely if those had another nature).
   */
  interface SetOption { k: number; set: PokemonSet; gain: number; error: number }
  const setOptions = (team: number[], sets: PokemonSet[]): SetOption[] => team.flatMap((i, k) => {
    const taken = new Set(sets.filter((_, q) => q !== k).map(x => toID(x.item)).filter(Boolean)), species = megaOf(pool[i]), own = setKey(sets[k].item, sets[k].moves);
    const known = new Map(factory.tunedSets(species).map(x => [setKey(x.set.item, x.set.moves), x])), now = known.get(own) || UNMEASURED;
    const all = new Map([...[...known.values()].map(x => x.set), ...factory.variants(species, sets[k])].map(x => [setKey(x.item, x.moves), x]));
    all.delete(own);
    // Better stat points for the set as it is. Measured against the usual ones, they say little about ones you chose yourself.
    const points = factory.betterPoints(species, sets[k]);
    const respread: SetOption[] = points && fastGames!.team(exportTeam([points.set])) >= 0 ? [{ k, set: points.set, gain: points.fits ? points.gain : 0, error: Math.hypot(points.error, TEAM_SPREAD, points.fits ? 0 : UNMEASURED.error) }] : [];
    return [...respread, ...[...all].flatMap(([key, x]): SetOption[] => {
      const set = { ...sets[k], item: x.item, moves: x.moves }, then = known.get(key) || UNMEASURED;
      return taken.has(toID(x.item)) || fastGames!.team(exportTeam([set])) < 0 ? [] : [{ k, set, gain: then.gain - now.gain, error: Math.hypot(then.error, now.error, TEAM_SPREAD, x.nature === sets[k].nature ? 0 : UNMEASURED.error) }];
    })];
  });
  /** What one set does differently from another: "Life Orb instead of Assault Vest; U-turn instead of Protect". */
  const setChange = (from: PokemonSet, to: PokemonSet): string => {
    const name = (x: string) => factory.dex.moves.get(x).name, less = from.moves.filter(x => !to.moves.some(y => toID(y) === toID(x))).map(name), more = to.moves.filter(x => !from.moves.some(y => toID(y) === toID(x))).map(name);
    return [...(toID(to.item) !== toID(from.item) ? [`${to.item || 'no item'} instead of ${from.item || 'no item'}`] : []), ...(more.length ? [`${more.join(', ')} instead of ${less.join(', ') || 'an empty slot'}`] : [])].join('; ');
  };
  const pointsChange = (from: PokemonSet, to: PokemonSet) => (pointsText(from) === pointsText(to) ? '' : `${pointsText(to)} instead of ${pointsText(from)}`);
  // Testing a team: also try single swaps, so the result can say what to change, not just what's
  // wrong. The newcomers are ones seen with the other members; test games choose among them.
  const swapPlans: { k: number; j: number; team: number[] }[] = [];
  if (testing) {
    for (let tries = 0; tries < Q.swaps * 4 && swapPlans.length < Q.swaps; tries++) {
      const k = tries % mineIdx.length, old = pool[mineIdx[k]];
      const [t] = sampleTeams(pool, 1, rng, mineIdx.filter((_, i) => i !== k), i => usable(i) && dexNum(pool[i].species) !== dexNum(old.species), mineIdx.length);
      const j = t?.[t.length - 1];
      if (j === undefined || swapPlans.some(x => x.k === k && x.j === j)) continue;
      swapPlans.push({ k, j, team: mineIdx.map((i, q) => (q === k ? j : i)) });
    }
  }
  // And the best single-set changes: another common item, or one of its attacks for another common
  // one. Only what the damage table can see changes (attacks for attacks, items other than Mega
  // Stones); status moves, Fake Out and speed-control attacks stay.
  // With quick games, games choose instead (below).
  const tweakPlans: { k: number; set: PokemonSet; what: string; team: number[]; before?: SetOption }[] = [];
  if (testing && !readable) {
    const dex = factory.dex;
    const fixed = (id: string) => { const mv = dex.moves.get(id); return !mv.exists || mv.category === 'Status' || mv.id === 'fakeout' || SPEED_CONTROL.includes(mv.id); };
    const variants: { k: number; set: PokemonSet; what: string }[] = [];
    for (const [k, i] of mineIdx.entries()) {
      const set = pool[i].set, entry = pool[i].entry;
      const others = new Set(mineIdx.filter(x => x !== i).map(x => toID(pool[x].set.item)).filter(Boolean));
      const item = dex.items.get(set.item);
      if (!item.megaStone) {
        let n = 0;
        for (const [id] of entry.items) {
          const it = dex.items.get(id);
          if (n >= 3 || !it.exists || it.megaStone || it.id === item.id || others.has(it.id)) continue;
          variants.push({ k, set: { ...set, item: it.name }, what: `${it.name} instead of ${item.exists ? item.name : 'no item'}` });
          n++;
        }
      }
      const has = new Set(set.moves.map(toID));
      const alts = entry.moves.map(([id]) => dex.moves.get(id)).filter(mv => mv.exists && !fixed(mv.id) && !has.has(mv.id)).slice(0, 5);
      for (const [slot, old] of set.moves.entries()) {
        if (fixed(old)) continue;
        for (const mv of alts) {
          const moves = [...set.moves]; moves[slot] = mv.name;
          variants.push({ k, set: { ...set, moves }, what: `${mv.name} instead of ${dex.moves.get(old).name}` });
        }
      }
    }
    // Their rows of the matchup table, against every metagame Pokémon.
    const opp = [...new Set(meta.flat())];
    const first = pool.length;
    for (const [n, x] of variants.entries()) pool.push({ ...pool[mineIdx[x.k]], key: `tweak:${n}`, set: x.set, traits: undefined });
    // Small blocks: both directions are calculated in one battle, whose log must stay under the
    // simulator's 1000-line limit.
    // Blocks under four Pokémon are padded with repeats (the simulator needs a full side).
    const B = 12;
    const pad = <T,>(xs: T[]) => [...xs, ...Array.from({ length: Math.max(0, 4 - xs.length) }, (_, i) => xs[i % xs.length])];
    for (let a = 0; a < variants.length; a += B) {
      for (let b = 0; b < opp.length; b += B) {
        const A = variants.slice(a, a + B), D = opp.slice(b, b + B);
        const t = matchupTable(format.id, pad(A.map(x => x.set)), pad(D.map(j => pool[j].set)));
        A.forEach((_, ai) => {
          const row = m[first + a + ai] ||= new Array(pool.length).fill(0);
          D.forEach((j, di) => { row[j] = t.m[ai][di]; });
        });
      }
    }
    const base = fitness(mineIdx);
    const cands = variants.map((x, n) => {
      const team = [...mineIdx]; team[x.k] = first + n;
      return { k: x.k, set: x.set, what: x.what, team, f: fitness(team) };
    }).filter(c => c.f > base + 1e-4).sort((a, b) => b.f - a.f);
    for (const c of cands) {
      if (tweakPlans.length >= 3) break;
      if (tweakPlans.filter(x => x.k === c.k).length >= 2) continue;
      tweakPlans.push(c);
    }
  }
  const finalists: number[][] = testing ? [mineIdx, ...swapPlans.map(x => x.team), ...tweakPlans.map(x => x.team)] : [];
  // The teams the games start from: recent tournament ones and ones drawn the way people build. A search
  // by the fast score used to choose them, and did no better than such draws (docs/BENCHMARKS.md).
  const free = 6 - locked.length;
  const tooMany = Math.max(1, Math.ceil(free * 0.6));
  /** No two of these share 4 of 6 members, or that share of the places left to fill. */
  const alike = (a: number[], b: number[]) => free > 0 && a.filter(x => b.includes(x) && !locked.includes(x)).length >= tooMany;
  const eventKeys = new Map<string, string>();
  const entered = new Set<string>();
  const enter = (t: number[]) => { const k = teamKey(t); if (!entered.has(k)) { entered.add(k); finalists.push(t); } };
  if (!testing) {
    const size = opts.tune?.top || Q.field;
    // Tournament teams with your fixed members, those in their exact sets and in front.
    for (const t of eventTeams) {
      const idx = t.species.map(n => pool.findIndex(p => p.species === n));
      if (!idx.includes(-1) && !eventKeys.has(teamKey(idx))) eventKeys.set(teamKey(idx), t.source);
      const rest = idx.filter(i => i < 0 || !locked.some(j => dexNum(pool[j].species) === dexNum(pool[i].species)));
      const team = [...locked, ...rest];
      if (finalists.length < size / 2 && team.length === 6 && !rest.some(i => i < 0) && legalTeam(pool, team)) enter(team);
    }
    for (const t of sampleTeams(pool, size, rng, locked, usable)) if (finalists.length < size) enter(t);
  }

  // Simulated games against the metagame, with both sides picking by the preview heuristic.
  onProgress?.('Playing test games against the metagame', 0.12);
  const simMeta = aiming ? [targetIdx] : meta;
  const itemsFixed = (team: number[]) => fixItems(factory, pool, team);
  const mineSets = (opts.mine || []).map(x => ({ ...x, name: x.name || x.species }));
  // A swap keeps your sets and brings the newcomer's best set that doesn't hold an item of yours.
  const swapSet = (k: number, j: number): PokemonSet[] => {
    const used = new Set(mineSets.filter((_, i) => i !== k).map(x => toID(x.item)).filter(Boolean));
    const set = factory.tunedSets(pool[j].species).find(x => !x.set.item || !used.has(toID(x.set.item)))?.set || usualSet(factory, pool[j].species, used);
    return mineSets.map((x, i) => (i === k ? { ...withBetterPoints(j, set), name: set.species } : x));
  };
  const finalistSets: PokemonSet[][] = testing
    ? [mineSets, ...swapPlans.map(x => swapSet(x.k, x.j)), ...tweakPlans.map(x => mineSets.map((y, i) => (i === x.k ? { ...x.set, name: y.name } : y)))]
    : finalists.map(bestSets);
  const metaSets = simMeta.map(o => sheets.get(o) || itemsFixed(o));
  /** Both sides' bring-and-lead mixes for finalist ti against metagame team oi. */
  const mixes = new Map<string, { myOpts: PickOption[]; theirOpts: PickOption[]; row: number[]; col: number[]; model: number }>();
  const mixFor = (ti: number, oi: number) => {
    const key = `${ti}:${oi}`;
    let x = mixes.get(key);
    if (!x) {
      const t = finalists[ti], o = simMeta[oi];
      const speed = new Map<PokemonSet, number>();
      finalistSets[ti].forEach((s, k) => speed.set(s, pool[t[k]].speed));
      metaSets[oi].forEach((s, k) => speed.set(s, pool[o[k]].speed));
      const { myOpts, theirOpts, heur } = heuristicMatrix(t.map(i => o.map(j => m[i][j])), finalistSets[ti], metaSets[oi], s => speed.get(s) || 100, format.pickedTeamSize);
      const nash = solveZeroSum(heur, 100);
      mixes.set(key, x = { myOpts, theirOpts, row: nash.row, col: nash.col, model: (Math.tanh(nash.value * 2) + 1) / 2 });
    }
    return x;
  };
  // Every finalist plays game g against a metagame team with the same seed, so the differences
  // between teams (or versions of a team) aren't drowned by luck.
  const gameItem = (ti: number, oi: number, g: number): GameItem => {
    const { myOpts, theirOpts, row, col } = mixFor(ti, oi);
    const r = makeRng((oi * 4096 + g + 1) * 31);
    const pickIdx = (probs: number[]) => { let x = r(); let i = 0; while (i < probs.length - 1 && (x -= probs[i]) > 0) i++; return i; };
    const mo = myOpts[pickIdx(row)], po = theirOpts[pickIdx(col)];
    const side = (sets: PokemonSet[], pick: PickOption) => ({ mons: [...pick.lead, ...pick.back].map((i, k) => ({ set: sets[i], board: { species: sets[i].species, hp: 100, slot: k < 2 ? k as 0 | 1 : null } })), conditions: { mons: [] } });
    const board: ConcreteBoard = { formatId: format.id, leadTurn: true, turn: 1, field: {}, sides: [side(finalistSets[ti], mo), side(metaSets[oi], po)] };
    return { board, seed: (oi * 4096 + g + 1) * 104729 };
  };
  /** Games lo..hi-1 of a finalist against a metagame team. */
  interface Block { t: number; o: number; lo: number; hi: number }
  const pastes = new Map<PokemonSet[], string>();
  const pasteOf = (sets: PokemonSet[]) => { let x = pastes.get(sets); if (!x) pastes.set(sets, x = exportTeam(sets)); return x; };
  /** The results of each block's games. */
  const playOnly = async (blocks: Block[], from: number, to: number, wide = false): Promise<number[][]> => {
    const progress = (d: number, n: number) => onProgress?.('Playing test games against the metagame', 0.12 + 0.86 * (from + (to - from) * d / n));
    const flat = readable
      ? await getPool().run<MatchItem>({ type: 'matches', key: 'finder' }, blocks.map(x => ({ a: pasteOf(finalistSets[x.t]), b: pasteOf(metaSets[x.o]), seed: x.o + 1, lo: x.lo, hi: x.hi, scout: aiming ? AIM_SCOUT : Q.scout, ...(wide ? { wide } : {}) })), progress)
      : await getPool().run<GameItem>({ type: 'games', key: 'finder' }, blocks.flatMap(x => Array.from({ length: x.hi - x.lo }, (_, k) => gameItem(x.t, x.o, x.lo + k))), progress);
    let at = 0;
    return blocks.map(x => flat.slice(at, at += x.hi - x.lo));
  };
  /** Every counted game, by finalist and metagame team: its number and result. */
  const record: { g: number; v: number }[][][] = [];
  let gamesPlayed = 0;
  const play = async (blocks: Block[], from: number, to: number, wide = false): Promise<number[][]> => {
    const values = await playOnly(blocks, from, to, wide);
    blocks.forEach(({ t, o, lo }, i) => {
      const r = (record[t] ||= simMeta.map(() => []))[o];
      values[i].forEach((v, k) => { gamesPlayed++; if (!Number.isNaN(v)) r.push({ g: lo + k, v }); });
    });
    return values;
  };
  /** Games lo..hi-1 of a finalist against every metagame team. */
  const block = (t: number, lo: number, hi: number): Block[] => simMeta.map((_, o) => ({ t, o, lo, hi }));
  /** The values of `block`s played for several teams, by team. */
  const byTeam = (n: number, values: number[][]) => Array.from({ length: n }, (_, i) => values.slice(i * simMeta.length, (i + 1) * simMeta.length).flat());
  // Against one team there's one matchup per game, so each step plays as many games as against the metagame.
  const each = aiming ? meta.length : 1;
  /** How likely each team is to win, and the first game number that counts: the last race starts afresh, as the games before it chose who's in it and flatter them. */
  const rates = new Map<number, { rate: number; from: number }>();
  let order = finalists.map((_, t) => t);
  /** The average difference between two versions' results in the same games, and its standard error. */
  const difference = (a: number[], b: number[]) => {
    const d = a.map((v, i) => v - b[i]).filter(x => !Number.isNaN(x)), mean = d.reduce((x, y) => x + y, 0) / (d.length || 1);
    return { mean, error: d.length > 1 ? Math.sqrt(d.reduce((x, y) => x + (y - mean) ** 2, 0) / (d.length - 1) / d.length) : 1 };
  };
  /** What was known of a change and what new games say of it, each by how sure it is. */
  const believed = (known: { gain: number; error: number }, games: { mean: number; error: number }) => {
    const a = 1 / known.error ** 2, b = 1 / Math.max(1e-3, games.error) ** 2;
    return { gain: (known.gain * a + games.mean * b) / (a + b), error: 1 / Math.sqrt(a + b) };
  };
  /** The swaps worth reporting, by place in swapPlans. */
  const goodSwaps: number[] = [];
  if (testing) {
    // A short race chooses the swaps. Its games don't count: the chosen ones play your team's games next.
    const contest = race(swapPlans.length, Q.race, swapPlans.map((x, i) => bonusOf(x.team, finalistSets[1 + i])));
    let next = contest.next();
    for (let k = 0; !next.done; k++) {
      const { teams: ids, lo, hi } = next.value;
      const values = await playOnly(ids.flatMap(i => block(1 + i, 2048 + lo, 2048 + hi)), k * 0.12, (k + 1) * 0.12);
      next = contest.next(byTeam(ids.length, values));
    }
    for (const { i } of next.value) {
      const x = swapPlans[i];
      if (goodSwaps.length < 3 && !goodSwaps.some(q => pool[swapPlans[q].j].base === pool[x.j].base)) goodSwaps.push(i);
    }
    // The same for your sets. Which changes play, and which of them are reported, also goes by what they were worth in other teams.
    if (readable) {
      const value = (o: SetOption) => o.gain + unusual(mineIdx[o.k], o.set) - unusual(mineIdx[o.k], mineSets[o.k]);
      const options = setOptions(mineIdx, mineSets).sort((a, b) => value(b) - value(a)).slice(0, TWEAKS), at = finalists.length;
      const enterAll = (xs: SetOption[]) => { finalists.push(...xs.map(() => mineIdx)); finalistSets.push(...xs.map(o => mineSets.map((s, k) => (k === o.k ? o.set : s)))); };
      enterAll(options);
      const values = byTeam(options.length + 1, await playOnly([0, ...options.map((_, i) => at + i)].flatMap(t => block(t, 4096, 4096 + Q.variants / 4)), 0.36, 0.5));
      const played = options.map((o, i) => { const { gain, error } = believed(o, difference(values[i + 1], values[0])); return { ...o, gain, error }; }).sort((a, b) => value(b) - value(a));
      for (const o of played) if (tweakPlans.length < 3 && value(o) > 0 && tweakPlans.filter(x => x.k === o.k).length < 2) tweakPlans.push({ ...o, what: [setChange(mineSets[o.k], o.set), pointsChange(mineSets[o.k], o.set)].filter(Boolean).join('; '), team: mineIdx, before: o });
      finalists.length = finalistSets.length = at;
      enterAll(tweakPlans.map(x => x.before!));
      mixes.clear();
    }
    const versions = [...goodSwaps.map(i => 1 + i), ...tweakPlans.map((_, i) => 1 + swapPlans.length + i)];
    await play([...block(0, 0, Q.test), ...versions.flatMap(t => block(t, 0, Q.variants))], readable ? 0.5 : 0.36, 1);
  } else if (opts.tune?.games) {
    await play(finalists.flatMap((_, t) => block(t, 0, opts.tune!.games!)), 0, 1);
  } else {
    // In quick games per opponent.
    const work = Q.per * (Q.field + (free ? Q.generations * Q.parents * (Q.changes + 1) : 0))
      + Q.finals.reduce<number>((t, r, k) => t + Math.max(2, Math.ceil(Q.last / 2 ** k)) * (typeof r === 'number' ? r : r.wide * WIDE_TIME), 0);
    let done = 0, game = 0;
    const sum: number[] = [], count: number[] = [];
    const step = async (ids: number[], lo: number, hi: number, wide = false): Promise<number[][]> => {
      const cost = ids.length * (hi - lo) * (wide ? WIDE_TIME : 1);
      const values = byTeam(ids.length, await play(ids.flatMap(t => block(t, lo * each, hi * each)), done / work, (done + cost) / work, wide));
      done += cost;
      return values;
    };
    const tally = (ids: number[], values: number[][]) => {
      ids.forEach((t, i) => {
        sum[t] ??= 0; count[t] ??= 0;
        for (const v of values[i]) if (!Number.isNaN(v)) { sum[t] += v; count[t]++; }
      });
      pulled(sum, count).forEach((rate, t) => rates.set(t, { rate, from: 0 }));
      const value = finalists.map((t, i) => rates.get(i)!.rate + bonusOf(t, finalistSets[i]));
      order = finalists.map((_, t) => t).sort((a, b) => value[b] - value[a]);
    };
    tally(order, await step(order, game, game += Q.per));
    // Better teams from the best ones: again and again, change one member of each (for someone seen
    // with the other five) and play new games against the metagame, parents and changes alike.
    for (let gen = 0; gen < Q.generations && free > 0; gen++) {
      const parents: number[] = [];
      for (const t of order) if (parents.length < Q.parents && !parents.some(p => alike(finalists[p], finalists[t]))) parents.push(t);
      const first = finalists.length;
      for (const p of parents) {
        const want = finalists.length + Q.changes;
        for (let tries = 0; tries < Q.changes * 4 && finalists.length < want; tries++) {
          const gone = finalists[p][locked.length + Math.floor(rng() * free)];
          const [team] = sampleTeams(pool, 1, rng, finalists[p].filter(i => i !== gone), i => usable(i) && i !== gone);
          // In the same place, so it's brought whenever the one it replaces was.
          if (team) enter(finalists[p].map(i => (i === gone ? team[5] : i)));
        }
      }
      for (let t = first; t < finalists.length; t++) finalistSets.push(bestSets(finalists[t]));
      const ids = [...parents, ...finalists.map((_, t) => t).slice(first)];
      tally(ids, await step(ids, game, game += Q.per));
    }
    // The last race, with at most two versions of a team.
    const last: number[] = [];
    for (const t of order) if (last.length < Q.last && last.filter(x => alike(finalists[x], finalists[t])).length < 2) last.push(t);
    const contest = race(last.length, Q.finals, last.map(t => bonusOf(finalists[t], finalistSets[t])));
    let next = contest.next();
    while (!next.done) {
      const ids = next.value.teams.map(i => last[i]);
      next = contest.next(await step(ids, game + next.value.lo, game + next.value.hi, next.value.wide));
    }
    next.value.forEach(r => rates.set(last[r.i], { rate: r.rate, from: game * each }));
    // Only these are shown: a team left out could look better on its few games.
    order = next.value.map(r => last[r.i]);
  }
  if (opts.tune?.onGames) opts.tune.onGames(record.flatMap((r, t) => r.flatMap((games, o) => games.map(x => ({ t, o, ...x, model: mixFor(t, o).model })))));
  const points = (x: number) => Math.round(x * 1000) / 10;
  const report = (t: number[], ti: number): FoundTeam => {
    const rated = rates.get(ti);
    const per = simMeta.map((o, oi) => {
      const r = record[ti][oi].filter(x => x.g >= (rated?.from || 0));
      const sum = r.reduce((a, x) => a + x.v, 0);
      // `est` leans on the matchup model as if it were two games: a few games alone say 0% or 100%.
      return { o, n: r.length, w: r.length ? sum / r.length : 0.5, est: (sum + MODEL_GAMES * mixFor(ti, oi).model) / (r.length + MODEL_GAMES) };
    });
    const bonus = bonusOf(t, finalistSets[ti]);
    const winRate = rated ? rated.rate : per.reduce((a, x) => a + x.w, 0) / per.length;
    const games = per.reduce((a, x) => a + x.n, 0);
    const spread = Math.max(0.1, Math.min(0.9, winRate));
    const sorted = [...per].sort((a, b) => b.est - a.est);
    const name = (o: number[]) => (o === targetIdx ? 'their team' : metaShort[meta.indexOf(o)] || o.map(i => pool[i].species).join(', '));
    // With the sets it has here, not the usual ones.
    const asPlayed = t.map((i, k) => ({ ...pool[i], set: finalistSets[ti][k], traits: undefined, logLift: undefined }));
    const changes = testing || aiming ? [] : t.flatMap((i, k) => {
      const set = finalistSets[ti][k], known = factory.tunedSets(pool[i].species).find(x => x.gain >= LEAST_GAIN && setKey(x.set.item, x.set.moves) === setKey(set.item, set.moves));
      return known && !pool[i].key.startsWith('keep:') ? [{ species: pool[i].species, what: setChange(usualSet(factory, pool[i].species), set), gain: points(known.gain), margin: points(1.96 * known.error) }] : [];
    });
    const respread = testing ? [] : t.flatMap((i, k) => { const x = respreads.get(`${megaOf(pool[i])} ${pointsText(finalistSets[ti][k])}`); return x && !pool[i].key.startsWith('keep:') ? [x] : []; }).sort((a, b) => b.gain - a.gain);
    const vsTeam = (x: { o: number[]; est: number }): VsTeam => ({ win: Math.round(x.est * 100), species: x.o.map(i => pool[i].species), label: x.o === targetIdx ? 'their team' : metaShort[meta.indexOf(x.o)] || '' });
    return {
      species: t.map(i => pool[i].species),
      paste: exportTeam(finalistSets[ti]),
      winRate: Math.round(winRate * 1000) / 10,
      ...(results && !aiming ? { expected: points(expectedWinRate(winRate, bonus)), records: points(expectedWinRate(winRate, bonus) - expectedWinRate(winRate, bonus - recordsOf(t))) } : {}),
      games,
      margin: games ? Math.round(196 * Math.sqrt(spread * (1 - spread) / games)) : 50,
      fitness: Math.round(fitness(t) * 1000) / 1000,
      ...(eventKeys.has(teamKey(t)) ? { source: eventKeys.get(teamKey(t)) } : {}),
      ...(changes.length ? { tuned: changes } : {}),
      ...(respread.length ? { points: respread } : {}),
      highlights: composition(asPlayed, t.map((_, k) => k)).notes,
      bestMatchups: sorted.slice(0, 2).map(x => `${Math.round(x.est * 100)}% vs ${name(x.o)}`),
      worstMatchups: sorted.slice(-2).reverse().map(x => `${Math.round(x.est * 100)}% vs ${name(x.o)}`),
      bestVs: sorted.slice(0, 2).map(vsTeam),
      worstVs: sorted.slice(-2).reverse().map(vsTeam),
      ...(testing ? { matchups: [...per].sort((a, b) => a.w - b.w).map(x => ({ species: x.o.map(i => pool[i].species), source: metaSource[meta.indexOf(x.o)] || '', win: Math.round(x.w * 1000) / 10 })) } : {}),
    };
  };
  // The best teams that aren't near copies of a better one.
  const shown: number[] = [];
  if (!testing) for (const t of order) {
    if (shown.length >= Q.top && !opts.tune?.games) break;
    if (opts.tune?.games || !shown.some(x => alike(finalists[x], finalists[t]))) shown.push(t);
  }
  const out = testing ? [report(mineIdx, 0)] : shown.map(t => report(finalists[t], t));
  const threats = testing ? threatsTo(pool, m, mineIdx, meta) : [];
  const threatIdx = (name: string) => pool.findIndex((p, i) => p.species === name && usable(i));
  // A version against your team over the same games (seeds) only.
  const paired = (ti: number, known?: { gain: number; error: number }) => {
    const mine: number[] = [], theirs: number[] = [];
    record[ti].forEach((games, o) => {
      const own = new Map(record[0][o].map(x => [x.g, x.v]));
      for (const { g, v } of games) { const w = own.get(g); if (w !== undefined) { theirs.push(v); mine.push(w); } }
    });
    if (mine.length < 2) return { delta: 0, margin: 50 };
    const games = difference(theirs, mine), { gain, error } = known ? believed(known, games) : { gain: games.mean, error: games.error };
    return { delta: points(gain), margin: Math.round(196 * error) };
  };
  const tweaks: Tweak[] = tweakPlans.map((x, i) => {
    const ti = 1 + swapPlans.length + i;
    return { species: pool[mineIdx[x.k]].species, what: x.what, paste: exportTeam([finalistSets[ti][x.k]]), winRate: report(finalists[ti], ti).winRate, ...paired(ti, x.before) };
  }).sort((a, b) => b.delta - a.delta);
  const swaps: Swap[] = goodSwaps.map(i => ({ x: swapPlans[i], i, d: paired(i + 1) })).map(({ x, i, d }) => ({
    out: pool[mineIdx[x.k]].species,
    in: pool[x.j].species,
    paste: exportTeam([finalistSets[i + 1][x.k]]),
    winRate: report(finalists[i + 1], i + 1).winRate,
    ...d,
    ...(results ? { gain: points(expectedWinRate(out[0].winRate / 100 + d.delta / 100, bonusOf(x.team, finalistSets[i + 1])) - expectedWinRate(out[0].winRate / 100, bonusOf(mineIdx, mineSets))) } : {}),
    answers: threats.filter(t => { const ti = threatIdx(t.species); return ti >= 0 && m[x.j][ti] > 0.3; }).map(t => t.species),
  })).sort((a, b) => (b.gain ?? b.delta) - (a.gain ?? a.delta));
  return {
    format: format.name,
    source: { month: usage.month, rating: usage.rating, battles: usage.battles, borrowedFrom: usage.borrowedFrom, ...(usage.lists ? { lists: usage.lists } : {}) },
    teams: out,
    meta: meta.map(o => o.map(i => pool[i].species)),
    metaSource,
    ...(testing ? { threats, swaps, tweaks, swapsTried: swapPlans.length } : {}),
    ...(locked.length ? { locked: locked.length } : {}),
    ...(aiming ? { target: targetIdx.map(i => pool[i].species) } : {}),
    ...(results && !aiming ? { results: { events: results.events, teams: results.teams, matches: results.matches } } : {}),
    ...(field && fieldTeams.length >= 40 && !aiming ? { field: { teams: real.length, forecast: field.forecast, date: field.date, made: field.made, setting: field.setting } } : {}),
    ...(readable ? { quick: true } : {}),
    games: gamesPlayed,
    ms: Date.now() - t0,
  };
}

/**
 * The metagame Pokémon a team handles worst: for each one the metagame brings, which of the team's
 * Pokémon lose the 1-on-1 to it and which beat it (from the damage and speed table), ranked by
 * losers minus answers, weighted by how often the metagame brings it.
 */
function threatsTo(pool: PoolMon[], m: number[][], team: number[], meta: number[][]): Threat[] {
  const count = new Map<number, number>();
  for (const o of meta) for (const j of new Set(o)) count.set(j, (count.get(j) || 0) + 1);
  const out = [...count.entries()].map(([j, n]) => {
    const beats = team.filter(i => m[i][j] < -0.3).map(i => pool[i].species);
    const answers = team.filter(i => m[i][j] > 0.3).map(i => pool[i].species);
    return { species: pool[j].species, beats, answers, share: Math.round(n / meta.length * 100), danger: (beats.length - answers.length) * Math.sqrt(n / meta.length) };
  });
  return out.filter(t => t.beats.length > t.answers.length).sort((a, b) => b.danger - a.danger).slice(0, 8)
    .map(({ danger, ...t }) => t);
}

/** The field file as one of its settings, `field:<teams>:<weight>`, draws it; as it is where it has no such setting. */
export function fieldAs(field: Field | null | undefined, against?: string): Field | null {
  const view = field?.views?.find(v => against === `field:${v.teams}:${v.weight}`);
  if (!field || !view) return field || null;
  const all = [...field.teams, ...(field.more || [])];
  return { ...field, setting: { teams: view.teams, weight: view.weight }, teams: view.order.map(i => all[i]) };
}

/** How a given team does against the regulation's metagame (recent tournament teams included). */
export function testTeam(formatId: string, mine: PokemonSet[], quality: FinderOptions['quality'], onProgress?: (msg: string, frac: number) => void, against?: FinderOptions['against']) {
  if (mine.length < 4) throw new Error('Paste at least four Pokémon to test a team.');
  return findTeams(formatId, { quality, mine, against }, onProgress);
}

/** Resolve Item Clause conflicts by giving later members their next most common item. */
function fixItems(factory: SetFactory, pool: PoolMon[], team: number[]): PokemonSet[] {
  const used = new Set<string>();
  return team.map(i => {
    let set = pool[i].set;
    const id = toID(set.item);
    // Your own sets stay as they are: they come first, so the newcomers give way.
    if (id && used.has(id) && !pool[i].key.startsWith('keep:')) set = usualSet(factory, pool[i].species, used);
    if (set.item) used.add(toID(set.item));
    return { ...set, name: set.species };
  });
}
