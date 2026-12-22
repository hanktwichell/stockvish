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
import { Dex, toID, type PokemonSet } from '../ps.ts';
import { getFormat, isRestricted } from '../data/formats.ts';
import { loadUsage, type UsageData, type UsageEntry } from '../data/usage.ts';
import { SetFactory, makeRng, exportTeam, type Rng } from '../data/sets.ts';
import { calcBattle, pairCalc, heuristicMatrix, matchupTable, type PickOption } from './preview.ts';
import { solveZeroSum } from './nash.ts';
import { race, pulled } from './race.ts';
import { getPool } from './pool.ts';
import type { ConcreteBoard } from './state.ts';
import type { GameItem } from './sim.ts';
import { loadCurated, type EventTop } from '../data/curated.ts';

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
  /** For measurement scripts: finalists, and games per finalist and metagame team (all of them, no race). */
  tune?: { seed?: number; top?: number; games?: number; q?: Record<string, unknown>; onGames?: (g: { t: number; o: number; g: number; v: number; model: number }[]) => void };
}
export interface Swap {
  out: string;
  in: string;
  /** Its set (the most common one). */
  paste: string;
  winRate: number;
  /** Win rate change against your team as it is, in points. */
  delta: number;
  /** How far luck could move that change either way (95%, in points). */
  margin: number;
  /** Which of the listed threats the newcomer beats one-on-one. */
  answers: string[];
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
  /** Games it played, and how far luck could move the win rate either way (95%, in points). */
  games?: number;
  margin?: number;
  /** The fast score from the damage and speed table. It picks which set tweaks to test; it says little about strength. */
  fitness: number;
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
  source: { month: string; rating: number; battles: number; borrowedFrom?: string };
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
  const Q = { ...{
    // `field`: teams that start. `generations` times the best `parents` get `changes` one-member changes each. The best `last` then race: `finals` games per metagame team in each round.
    // `top`: teams shown. `test`: games per metagame team for a tested team, `variants`: for its variants. `swaps`: how many to try.
    fast: { pool: 36, meta: 16, field: 20, generations: 3, parents: 2, changes: 3, last: 8, finals: [1, 1, 2], top: 8, test: 8, variants: 4, swaps: 10 },
    normal: { pool: 48, meta: 24, field: 32, generations: 5, parents: 3, changes: 3, last: 10, finals: [1, 1, 2], top: 8, test: 16, variants: 8, swaps: 18 },
    deep: { pool: 64, meta: 36, field: 64, generations: 6, parents: 4, changes: 5, last: 14, finals: [1, 2, 4], top: 12, test: 32, variants: 16, swaps: 30 },
  }[quality], ...opts.tune?.q };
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
  let events: EventTop[] = [];
  try { events = (await loadCurated(format.id))?.events || []; } catch { /* no teambuilder data */ }
  const eventTeams: { species: string[]; source: string; short: string }[] = [];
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
  for (const ev of [...events].sort((a, b) => b.date.localeCompare(a.date))) {
    for (const t of ev.teams) {
      // Each Pokémon as its Mega forme if it Mega Evolved in that run.
      const species = t.pokemon.map(n => t.megaForms.find(f => factory.baseSpeciesOf(f) === factory.baseSpeciesOf(n)) || n);
      if (species.length === 6 && species.every(addToPool)) {
        eventTeams.push({
          species,
          source: `${t.player}${t.place ? `, ${ordinal(t.place)}` : ''} at ${ev.name.replace(/\s*\|.*$/, '').trim()} (${ev.date})`,
          short: `${t.player}'s team${t.place ? ` (${ordinal(t.place)})` : ''}`,
        });
      }
    }
  }
  pool = pool.filter((p, i) => pool.findIndex(q => q.key === p.key) === i);
  const includeIdx = (opts.include || []).map(name => {
    const sp = factory.dex.species.get(name);
    return pool.findIndex(p => p.species === sp.name || (p.base === factory.baseSpeciesOf(sp.name) && !sp.isMega));
  }).filter(i => i >= 0);

  const rng = makeRng(opts.tune?.seed || 20261219);
  // Metagame: up to half recent tournament teams (newest first, no repeats), the rest sampled from
  // usage, interleaved so the test games (the first simMeta) cover both kinds.
  const real: number[][] = [], realSource: string[] = [], realShort: string[] = [];
  const seenTeam = new Set<string>();
  for (const t of eventTeams) {
    if (real.length >= Math.floor(Q.meta / 2)) break;
    const idx = t.species.map(n => pool.findIndex(p => p.species === n));
    const key = [...idx].sort((a, b) => a - b).join(',');
    if (idx.some(i => i < 0) || !legalTeam(pool, idx) || seenTeam.has(key)) continue;
    seenTeam.add(key);
    real.push(idx);
    realSource.push(t.source);
    realShort.push(t.short);
  }
  const sampled = sampleTeams(pool, Q.meta - real.length, rng);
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
  /** Pool entries a found team may use (not the tested or targeted teams' own sets). */
  const usable = (i: number) => !/^(mine|target|tweak):/.test(pool[i].key);

  onProgress?.('Calculating matchups across the metagame', 0.06);
  const { m } = poolTable(format.id, pool);

  // Fast score: average advantage in the table against the metagame teams + composition.
  const fitCache = new Map<number, number>();
  /** The same number for the same members in any order (six pool indices below 448 fit in a double). */
  const teamKey = (team: number[]): number => [...team].sort((a, b) => a - b).reduce((k, i) => k * 448 + i + 1, 0);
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
  const tweakPlans: { k: number; v: number; what: string; team: number[] }[] = [];
  if (testing) {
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
      return { k: x.k, v: first + n, what: x.what, team, f: fitness(team) };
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
  const eventKeys = new Map<number, string>();
  const entered = new Set<number>();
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
  // A swap keeps your sets and brings the newcomer's most common set, with another item if yours clash.
  const swapSet = (k: number, j: number): PokemonSet[] => {
    const used = new Set(mineSets.filter((_, i) => i !== k).map(x => toID(x.item)).filter(Boolean));
    let set = pool[j].set;
    if (set.item && used.has(toID(set.item))) set = usualSet(factory, pool[j].species, used);
    return mineSets.map((x, i) => (i === k ? { ...set, name: set.species } : x));
  };
  const finalistSets: PokemonSet[][] = testing
    ? [mineSets, ...swapPlans.map(x => swapSet(x.k, x.j)), ...tweakPlans.map(x => mineSets.map((y, i) => (i === x.k ? { ...pool[x.v].set, name: y.name } : y)))]
    : finalists.map(itemsFixed);
  const metaSets = simMeta.map(itemsFixed);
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
  const index: { t: number; o: number; g: number }[] = [];
  const results: number[] = [];
  const playOnly = (games: { t: number; o: number; g: number }[], from: number, to: number) =>
    getPool().run({ type: 'games', key: 'finder' }, games.map(x => gameItem(x.t, x.o, x.g)), (d, n) => onProgress?.('Playing test games against the metagame', 0.12 + 0.86 * (from + (to - from) * d / n)));
  const play = async (games: { t: number; o: number; g: number }[], from: number, to: number) => {
    const values = await playOnly(games, from, to);
    index.push(...games);
    results.push(...values);
  };
  /** Games lo..hi-1 of a finalist against every metagame team. */
  const block = (t: number, lo: number, hi: number) => simMeta.flatMap((_, o) => Array.from({ length: hi - lo }, (__, k) => ({ t, o, g: lo + k })));
  // Against one team there's one matchup per game, so each step plays as many games as against the metagame.
  const each = aiming ? meta.length : 1;
  /** How likely each team is to win, and the first game number that counts: the last race starts afresh, as the games before it chose who's in it and flatter them. */
  const rates = new Map<number, { rate: number; from: number }>();
  let order = finalists.map((_, t) => t);
  /** The swaps worth reporting, by place in swapPlans. */
  const goodSwaps: number[] = [];
  if (testing) {
    // A short race chooses the swaps. Its games don't count: the chosen ones play your team's games next.
    const contest = race(swapPlans.length, [1, 1, 2]);
    let next = contest.next();
    for (let k = 0; !next.done; k++) {
      const { teams: ids, lo, hi } = next.value, games = ids.flatMap(i => block(1 + i, 2048 + lo, 2048 + hi));
      const values = await playOnly(games, k * 0.12, (k + 1) * 0.12);
      next = contest.next(ids.map((_, i) => values.slice(i * games.length / ids.length, (i + 1) * games.length / ids.length)));
    }
    for (const { i } of next.value) {
      const x = swapPlans[i];
      if (goodSwaps.length < 3 && !goodSwaps.some(q => pool[swapPlans[q].j].base === pool[x.j].base)) goodSwaps.push(i);
    }
    const versions = [...goodSwaps.map(i => 1 + i), ...tweakPlans.map((_, i) => 1 + swapPlans.length + i)];
    await play([...block(0, 0, Q.test), ...versions.flatMap(t => block(t, 0, Q.variants))], 0.36, 1);
  } else if (opts.tune?.games) {
    await play(finalists.flatMap((_, t) => block(t, 0, opts.tune!.games!)), 0, 1);
  } else {
    const work = Q.field + (free ? Q.generations * Q.parents * (Q.changes + 1) : 0) + Q.last * (Q.finals.length + 1) / 2;
    let done = 0, game = 0;
    const step = async (ids: number[], lo: number, hi: number, cost = ids.length) => {
      await play(ids.flatMap(t => block(t, lo * each, hi * each)), done / work, Math.min(1, (done + cost) / work));
      done += cost;
    };
    const sum: number[] = [], count: number[] = [];
    const tally = (start: number) => {
      for (let q = start; q < results.length; q++) {
        const { t } = index[q];
        sum[t] ??= 0; count[t] ??= 0;
        if (!Number.isNaN(results[q])) { sum[t] += results[q]; count[t]++; }
      }
      pulled(sum, count).forEach((rate, t) => rates.set(t, { rate, from: 0 }));
      order = finalists.map((_, t) => t).sort((a, b) => rates.get(b)!.rate - rates.get(a)!.rate);
    };
    await step(order, 0, ++game);
    tally(0);
    // Better teams from the best ones: again and again, change one member of each (for someone seen
    // with the other five) and play one more game per metagame team, parents and changes alike.
    for (let gen = 0; gen < Q.generations && free > 0; gen++) {
      const parents: number[] = [];
      for (const t of order) if (parents.length < Q.parents && !parents.some(p => alike(finalists[p], finalists[t]))) parents.push(t);
      const first = finalists.length, start = results.length;
      for (const p of parents) {
        const want = finalists.length + Q.changes;
        for (let tries = 0; tries < Q.changes * 4 && finalists.length < want; tries++) {
          const gone = finalists[p][locked.length + Math.floor(rng() * free)];
          const [team] = sampleTeams(pool, 1, rng, finalists[p].filter(i => i !== gone), i => usable(i) && i !== gone);
          if (team) enter(team);
        }
      }
      for (let t = first; t < finalists.length; t++) finalistSets.push(itemsFixed(finalists[t]));
      await step([...parents, ...finalists.map((_, t) => t).slice(first)], game, ++game);
      tally(start);
    }
    // The last race, with at most two versions of a team.
    const last: number[] = [];
    for (const t of order) if (last.length < Q.last && last.filter(x => alike(finalists[x], finalists[t])).length < 2) last.push(t);
    const contest = race(last.length, Q.finals);
    let next = contest.next();
    while (!next.done) {
      const ids = next.value.teams.map(i => last[i]), start = results.length;
      await step(ids, game + next.value.lo, game + next.value.hi, Q.last / 2);
      const values = new Map(ids.map(t => [t, [] as number[]]));
      for (let q = start; q < results.length; q++) values.get(index[q].t)!.push(results[q]);
      next = contest.next(ids.map(t => values.get(t)!));
    }
    next.value.forEach(r => rates.set(last[r.i], { rate: r.rate, from: game * each }));
    // Only these are shown: a team left out could look better on its few games.
    order = next.value.map(r => last[r.i]);
  }
  opts.tune?.onGames?.(index.map((x, k) => ({ ...x, v: results[k], model: mixFor(x.t, x.o).model })));
  const report = (t: number[], ti: number): FoundTeam => {
    const rated = rates.get(ti);
    const per = simMeta.map((o, oi) => {
      const r = results.filter((_, k) => index[k].t === ti && index[k].o === oi && index[k].g >= (rated?.from || 0) && !Number.isNaN(results[k]));
      const sum = r.reduce((a, b) => a + b, 0);
      // `est` leans on the matchup model as if it were two games: a few games alone say 0% or 100%.
      return { o, n: r.length, w: r.length ? sum / r.length : 0.5, est: (sum + MODEL_GAMES * mixFor(ti, oi).model) / (r.length + MODEL_GAMES) };
    });
    const winRate = rated ? rated.rate : per.reduce((a, x) => a + x.w, 0) / per.length;
    const games = per.reduce((a, x) => a + x.n, 0);
    const spread = Math.max(0.1, Math.min(0.9, winRate));
    const sorted = [...per].sort((a, b) => b.est - a.est);
    const name = (o: number[]) => (o === targetIdx ? 'their team' : metaShort[meta.indexOf(o)] || o.map(i => pool[i].species).join(', '));
    const vsTeam = (x: { o: number[]; est: number }): VsTeam => ({ win: Math.round(x.est * 100), species: x.o.map(i => pool[i].species), label: x.o === targetIdx ? 'their team' : metaShort[meta.indexOf(x.o)] || '' });
    return {
      species: t.map(i => pool[i].species),
      paste: exportTeam(finalistSets[ti]),
      winRate: Math.round(winRate * 1000) / 10,
      games,
      margin: games ? Math.round(196 * Math.sqrt(spread * (1 - spread) / games)) : 50,
      fitness: Math.round(fitness(t) * 1000) / 1000,
      ...(eventKeys.has(teamKey(t)) ? { source: eventKeys.get(teamKey(t)) } : {}),
      highlights: composition(pool, t).notes,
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
  const paired = (ti: number) => {
    const d: number[] = [];
    results.forEach((v, k) => {
      if (index[k].t !== ti || Number.isNaN(v)) return;
      const mk = results.findIndex((w, q) => index[q].t === 0 && index[q].o === index[k].o && index[q].g === index[k].g);
      if (mk >= 0 && !Number.isNaN(results[mk])) d.push(v - results[mk]);
    });
    if (d.length < 2) return { delta: 0, margin: 50 };
    const mean = d.reduce((a, b) => a + b, 0) / d.length, sd = Math.sqrt(d.reduce((a, b) => a + (b - mean) ** 2, 0) / (d.length - 1));
    return { delta: Math.round(mean * 1000) / 10, margin: Math.round(196 * sd / Math.sqrt(d.length)) };
  };
  const tweaks: Tweak[] = tweakPlans.map((x, i) => {
    const ti = 1 + swapPlans.length + i;
    return { species: pool[mineIdx[x.k]].species, what: x.what, paste: exportTeam([finalistSets[ti][x.k]]), winRate: report(finalists[ti], ti).winRate, ...paired(ti) };
  }).sort((a, b) => b.delta - a.delta);
  const swaps: Swap[] = goodSwaps.map(i => ({ x: swapPlans[i], i })).map(({ x, i }) => ({
    out: pool[mineIdx[x.k]].species,
    in: pool[x.j].species,
    paste: exportTeam([finalistSets[i + 1][x.k]]),
    winRate: report(finalists[i + 1], i + 1).winRate,
    ...paired(i + 1),
    answers: threats.filter(t => { const ti = threatIdx(t.species); return ti >= 0 && m[x.j][ti] > 0.3; }).map(t => t.species),
  })).sort((a, b) => b.delta - a.delta);
  return {
    format: format.name,
    source: { month: usage.month, rating: usage.rating, battles: usage.battles, borrowedFrom: usage.borrowedFrom },
    teams: out,
    meta: meta.map(o => o.map(i => pool[i].species)),
    metaSource,
    ...(testing ? { threats, swaps, tweaks, swapsTried: swapPlans.length } : {}),
    ...(locked.length ? { locked: locked.length } : {}),
    ...(aiming ? { target: targetIdx.map(i => pool[i].species) } : {}),
    games: index.length,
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

/** How a given team does against the regulation's metagame (recent tournament teams included). */
export function testTeam(formatId: string, mine: PokemonSet[], quality: FinderOptions['quality'], onProgress?: (msg: string, frac: number) => void) {
  if (mine.length < 4) throw new Error('Paste at least four Pokémon to test a team.');
  return findTeams(formatId, { quality, mine }, onProgress);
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
