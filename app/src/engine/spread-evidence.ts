/**
 * What a match has shown about everyone's stat points.
 *
 * Open team sheets show all but the stat points. Players work those out from how much a hit took and who moved first,
 * and carry it into the next game of the match. This does the same: each Pokémon starts with the spreads people run
 * (the regulation's usage for its item and nature), and each of them is weighed by how well it explains the logs:
 *
 *  - a hit: Showdown's own damage formula gives the 16 rolls for every pair of attacker's and defender's spreads, and
 *    the log the target's HP before and after, rounded to a whole per cent;
 *  - an order: of two Pokémon in the same priority bracket, the one that acted first was at least as fast right then.
 *
 * Neither player's points are known, so a big hit may mean a strong attacker or a frail target. Every fact is
 * therefore a table over both Pokémon's spreads, and all are weighed together (belief propagation).
 *
 * A fact that can't be rebuilt with confidence is left out: a wrong one does more harm than ten right ones do good.
 */
import { toID, type PokemonSet, type PSBattle, type PSPokemon, type StatsTable } from '../ps.ts';
import { parseSpread, type SetFactory } from '../data/sets.ts';
import { parseReplay, type ReplayData, type ReplayMonState } from '../data/replay.ts';
import { boardFromReplay, samePokemon } from './replay-board.ts';
import { createBattle, orderForBattle, type ConcreteSide } from './state.ts';
import { isSpread, prepareMove } from './calc.ts';
import type { Board, SideBoard } from './types.ts';

export interface SpreadWeight { evs: StatsTable; weight: number }
export interface MonSpreads { species: string; /** Likeliest first; the weights add up to 1. */ spreads: SpreadWeight[] }
export interface SeenOptions {
  /** Only what was visible when this decision was made: earlier games (`game` counts from 1) and earlier turns of this one. */
  upTo?: { game: number; turn: number };
  /** Whose decision it is. A player knows their own points all along, so the limit then holds for the other team only. */
  player?: 0 | 1;
}

/** One thing the log shows: how likely it is under each pair of spreads of two Pokémon (rows: `a`'s, columns: `b`'s). */
export interface Fact {
  kind: 'hit' | 'order'; game: number; turn: number;
  /** Indices into MatchEvidence.mons. */
  a: number; b: number;
  like: Float64Array;
  /** Two hits on one target of which only the sum is known: who hit it second. `like` then has a number for each of `trio`'s groups. */
  c?: number; trio?: Trio;
  /** The same order under the same conditions says nothing new the second time. */
  key?: string;
  /** For people: "Garchomp Earthquake Incineroar 100-43". */
  text: string;
}
/**
 * Spreads that come to the same are taken together, or three Pokémon's would be hundreds of thousands: `group` has every
 * spread's group, for the first attacker, the target and the second attacker, and `n` how many groups there are. `like`
 * goes by the first's group, then the target's, then the second's.
 */
export interface Trio { group: [number[], number[], number[]]; n: [number, number, number] }
/** The Pokémon a fact is about. */
export const about = (f: Fact): number[] => (f.c === undefined ? [f.a, f.b] : [f.a, f.b, f.c]);
/** How likely a fact is when its Pokémon (as in `about`) have these of their spreads. */
export function likeOf(f: Fact, spreads: number[], cols: number): number {
  const [x, y, z] = f.trio ? spreads.map((k, i) => f.trio!.group[i][k]) : spreads;
  return f.like[f.trio ? (x * f.trio.n[1] + y) * f.trio.n[2] + z : x * cols + y];
}
/** One thing someone saw at the table, with the board as it stood right before. Side 0 is the match's first team ("mine" on the board). */
export type Sight =
  /** Two hits on one target in a turn, in order, each with its board. What the first one left isn't known, so the target's HP on the second board says nothing. */
  | { kind: 'double'; hits: [Strike, Strike]; target: Seat; /** After both. */ left: number }
  | { board: Board } & (
  | { kind: 'hit'; user: Seat; move: string; target: Seat; /** The target's HP afterwards, in per cent. */ left: number; crit?: boolean; helped?: boolean }
  | { kind: 'order'; first: Seat; second: Seat; /** What they used, to leave out the ones where priority decided. */ moves?: [string, string] });
export interface Seat { side: 0 | 1; species: string }
export interface Strike { board: Board; user: Seat; move: string; crit?: boolean; helped?: boolean }
interface Candidates { side: 0 | 1; index: number; set: PokemonSet; spreads: SpreadWeight[] }

/**
 * How far to trust a fact. The real points are often a few off every spread people commonly run, so a near miss must
 * count as one: `hp` (per cent of HP) and `speed` (share of the Speed) blur the comparison, and `wrong` is the chance
 * that a fact was misread altogether. Chosen by how well a match's earlier games predict the hits and orders of its later
 * ones, for people whose points nobody told us; half or double any of them does about as well.
 */
export const TRUST = { hp: 0.5, speed: 0.02, wrong: 0.03 };

/** Damage that hangs on something the board doesn't hold: the order of moves, earlier turns, exact HP, Speed or a dice roll. */
const SKIP_MOVES = new Set(['stompingtantrum', 'temperflare', 'lashout', 'retaliate', 'ficklebeam', 'payback', 'avalanche', 'revenge', 'assurance', 'boltbeak', 'fishiousrend', 'fusionflare', 'fusionbolt',
  'furycutter', 'echoedvoice', 'rollout', 'iceball', 'round', 'ragefist', 'gyroball', 'electroball', 'firepledge', 'grasspledge', 'waterpledge', 'magnitude', 'present', 'return', 'frustration', 'fling', 'naturalgift',
  'spitup', 'trumpcard', 'beatup', 'falseswipe', 'holdback', 'foulplay', 'photongeyser', 'shellsidearm', 'terastarstorm', 'dragondarts', 'futuresight', 'doomdesire', 'struggle', 'pursuit', 'skydrop']);
/** They act out of turn now and then, or always last in their bracket. */
const ODD_ORDER = new Set(['quickclaw', 'custapberry', 'laggingtail', 'fullincense', 'quickdraw', 'stall', 'myceliummight']);
/** Lasting effects that change neither damage nor Speed; after any other the Pokémon is left out until it leaves the field. */
const HARMLESS = new Set(['encore', 'throatchop', 'confusion', 'yawn', 'taunt', 'leechseed', 'saltcure', 'disable', 'substitute', 'curse', 'attract', 'healblock', 'torment', 'perish0', 'perish1', 'perish2', 'perish3', 'syrupbomb', 'partiallytrapped', 'magmastorm', 'whirlpool', 'infestation', 'firespin']);
const GUARDS = new Set(['protect', 'wideguard', 'quickguard', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark', 'matblock']);
const PINCH = new Set(['blaze', 'overgrow', 'torrent', 'swarm']);
const FIELDS = new Set(['trickroom', 'gravity', 'electricterrain', 'grassyterrain', 'mistyterrain', 'psychicterrain']);

/** What a Mega Evolution on the first turn does to the weather, when the board doesn't say. */
const MEGA_WEATHER: Record<string, string> = { drought: 'sunnyday', drizzle: 'raindance', sandstream: 'sandstorm', snowwarning: 'snowscape' };

const effect = (s: string | undefined) => toID((s || '').replace(/^(move|ability|item):\s*/, ''));
const hasPoints = (s: PokemonSet) => !!s.evs && Object.values(s.evs).some(v => v > 0);

/**
 * How much weight goes to the points people run with another nature. Usage lists only 30 spreads a Pokémon, so a rare
 * nature is left with a handful, and the real one is often listed next to another nature.
 */
const OTHER_NATURES = 0.1;

/** The spreads people run on this Pokémon with this item, by usage: with this nature as SetFactory.likelySpread and sampleSpread choose, and a few with another. */
export function usualSpreads(set: PokemonSet, factory: SetFactory, others = OTHER_NATURES): SpreadWeight[] {
  if (hasPoints(set)) return [{ evs: set.evs, weight: 1 }];
  const all = factory['chooseEntry'](set.species, { item: set.item }, null)?.spreads || [], fits = all.filter(([k]) => toID(k.split(':')[0]) === toID(set.nature)), rest = all.filter(x => !fits.includes(x));
  const share = (list: typeof all, part: number) => { const total = list.reduce((t, [, w]) => t + w, 0); return total > 0 && part ? list.map(([k, w]) => ({ evs: parseSpread(k, factory.champions).evs, weight: part * w / total })) : []; };
  const out = !fits.length ? share(rest, 1) : [...share(fits, rest.length ? 1 - others : 1), ...share(rest, others)];
  return out.length ? out : [{ evs: factory.likelySpread(set.species, { item: set.item, nature: set.nature }), weight: 1 }];
}

/** The normal distribution's share below z (a logistic curve is within 1% of it and cheap). */
const below = (z: number) => 1 / (1 + Math.exp(-1.702 * z));

/** What has happened to whoever stands in a position since it came in. */
interface Stint { nick: string; since: number; odd: boolean; flashFire: boolean; lostItem: boolean; fallen: number; helped: number; encored: number }
/** A move being carried out, until the next thing happens. */
interface Act { at: number; user: string; move: string; spread: boolean; crit: Set<string>; type: Map<string, number>; weak: Set<string>; held: Set<string>; hits: { pos: string; left: number; ok: boolean }[]; boost: Record<string, number>; bad: boolean; stints: Record<string, Stint>; /** Told by hand: no word on effectiveness or berries. */ told?: boolean }
/** A hit's damage: the attack of each of the attacker's spreads, the defence and HP of each of the target's, and the 16 rolls for a pair of the first two. */
interface Formula { att: number[]; def: number[]; hp: number[]; /** Its berry went on it. */ ate: boolean; rolls: (att: number, def: number) => number[] }
/** A Pokémon on the rebuilt field, and which of the match's it is. */
interface Who { p: PSPokemon; id: number; hp: number }

/** The facts of one match. Making it runs the damage formula for every hit; asking `seen` afterwards is quick. */
export class MatchEvidence {
  readonly mons: Candidates[];
  readonly facts: Fact[] = [];
  /** Hits and orders that were left out, by reason. */
  readonly skipped: Record<string, number> = {};

  /** What came of each thing told by hand, in the order given: '' when it counts, or why it doesn't. */
  readonly told: string[] = [];

  /** `logs`: the match's games in order, each a raw log or what someone saw of it (`Sight`). */
  constructor(logs: (string | Sight[])[], readonly sets: [PokemonSet[], PokemonSet[]], readonly factory: SetFactory, readonly trust = TRUST) {
    this.mons = sets.flatMap((team, s) => team.map((set, index) => ({ side: s as 0 | 1, index, set, spreads: usualSpreads(set, factory) })));
    let names: [string, string] | null = null;
    logs.forEach((log, g) => {
      if (typeof log !== 'string') { new SightReader(this, g + 1).read(log); return; }
      const reader = new GameReader(this, log, g + 1, names);
      names ??= reader.names;
      reader.read();
    });
  }

  skip(why: string): void { this.skipped[why] = (this.skipped[why] || 0) + 1; }

  /** Everyone's spreads, weighed by what had been seen. */
  seen(o: SeenOptions = {}): [MonSpreads[], MonSpreads[]] {
    const { upTo, player } = o, visible = (f: Fact) => !upTo || f.game < upTo.game || (f.game === upTo.game && f.turn < upTo.turn);
    const own = (i: number) => player !== undefined && this.mons[i].side === player, prior = this.mons.map(m => m.spreads.map(s => s.weight));
    let beliefs: number[][];
    if (upTo && player !== undefined) {
      // The player's own points come from the whole match, but what later hits say about the opponent mustn't leak in:
      // those only pass on their word about the player's own Pokémon.
      const late = (f: Fact) => !visible(f) && !about(f).every(own), all = weigh(this.once(() => true), prior);
      all.facts.forEach((f, k) => { if (late(f)) about(f).forEach((i, n) => { if (own(i)) prior[i] = normal(prior[i].map((p, x) => p * all.to[k][n][x])); }); });
      beliefs = weigh(this.once(f => !late(f)), prior).beliefs;
    } else beliefs = weigh(this.once(visible), prior).beliefs;
    return [0, 1].map(s => this.mons.flatMap((m, i) => m.side !== s ? [] : [{ species: m.set.species, spreads: m.spreads.map((x, k) => ({ evs: x.evs, weight: beliefs[i][k] })).sort((x, y) => y.weight - x.weight) }])) as [MonSpreads[], MonSpreads[]];
  }

  private once(fits: (f: Fact) => boolean): Fact[] {
    const had = new Set<string>();
    return this.facts.filter(f => fits(f) && (!f.key || (!had.has(f.key) && !!had.add(f.key))));
  }
}

/**
 * Each Pokémon's candidate spreads weighed by the games of one match between the same two teams, given as raw Showdown
 * logs in order (a parsed replay no longer has the hits). `sets`: both teams in the first game's order, points unknown
 * (all zero) or known. For several decisions of one match make one MatchEvidence and ask it each time.
 */
export function spreadsSeen(logs: string[], sets: [PokemonSet[], PokemonSet[]], factory: SetFactory, o: SeenOptions = {}): [MonSpreads[], MonSpreads[]] {
  return new MatchEvidence(logs, sets, factory).seen(o);
}

const normal = (p: number[]) => { const t = p.reduce((a, b) => a + b, 0); return t > 0 ? p.map(x => x / t) : p.map(() => 1 / p.length); };

/** Sum-product belief propagation. Two teams that keep hitting each other make loops, so it's damped and stops after a few rounds. */
function weigh(facts: Fact[], prior: number[][]): { facts: Fact[]; beliefs: number[][]; /** What each fact says to each of its Pokémon. */ to: number[][][] } {
  const who = facts.map(about), to = who.map(l => l.map(i => prior[i].map(() => 1 / prior[i].length)));
  // Each Pokémon's log weights with all messages in; a fact is sent them without its own.
  const sum = prior.map(p => p.map(x => Math.log(x)));
  who.forEach((l, k) => l.forEach((i, n) => to[k][n].forEach((m, x) => { sum[i][x] += Math.log(m); })));
  const belief = (i: number, but?: number[]) => { const p = but ? sum[i].map((x, k) => x - Math.log(but[k])) : sum[i], top = Math.max(...p); return normal(p.map(x => Math.exp(x - top))); };
  for (let round = 0, moved = 1; round < 25 && moved > 1e-3; round++) {
    moved = 0;
    facts.forEach((f, k) => {
      const fresh = says(f, who[k].map((i, n) => belief(i, to[k][n])));
      who[k].forEach((i, n) => { const old = to[k][n], now = normal(fresh[n]); for (let x = 0; x < old.length; x++) {
        const v = Math.max(1e-12, 0.3 * old[x] + 0.7 * now[x]);
        moved = Math.max(moved, Math.abs(v - old[x])); sum[i][x] += Math.log(v) - Math.log(old[x]); old[x] = v;
      } });
    });
  }
  return { facts, beliefs: prior.map((_, i) => belief(i)), to };
}
/** What a fact says to each of its Pokémon, going by what is believed about the others. */
function says(f: Fact, p: number[][]): number[][] {
  if (!f.trio) {
    const [pa, pb] = p, a = pa.map(() => 0), b = pb.map(() => 0);
    for (let x = 0, n = 0; x < a.length; x++) for (let y = 0; y < b.length; y++, n++) { a[x] += f.like[n] * pb[y]; b[y] += f.like[n] * pa[x]; }
    return [a, b];
  }
  const { group, n } = f.trio, q = n.map((size, i) => { const g = new Array<number>(size).fill(0); p[i].forEach((v, x) => { g[group[i][x]] += v; }); return g; }), out = n.map(size => new Array<number>(size).fill(0));
  for (let x = 0, k = 0; x < n[0]; x++) for (let y = 0; y < n[1]; y++) for (let z = 0; z < n[2]; z++, k++) {
    out[0][x] += f.like[k] * q[1][y] * q[2][z]; out[1][y] += f.like[k] * q[0][x] * q[2][z]; out[2][z] += f.like[k] * q[0][x] * q[1][y];
  }
  return group.map((g, i) => g.map(k => out[i][k]));
}

/** The formulas behind the facts, whatever the source. `turn` and `game` say when. */
class Measure {
  protected turn = 0;
  constructor(protected readonly ev: MatchEvidence, protected readonly game: number) {}

  /** `mon`'s stats in its present forme under each of its candidate spreads. */
  protected stats(b: PSBattle, id: number, p: PSPokemon): StatsTable[] {
    const { set, spreads } = this.ev.mons[id];
    return spreads.map(s => b.spreadModify(p.species.baseStats, { ...set, level: 50, evs: s.evs }));
  }

  /** `x` acted before `y` for no other reason than its Speed. */
  protected faster(b: PSBattle, x: Who, y: Who): Fact {
    const { ev } = this;
    const speeds = [x, y].map(m => { const was = m.p.storedStats; const all = this.stats(b, m.id, m.p).map(s => { m.p.storedStats = { ...was, spe: s.spe }; return m.p.getStat('spe', false, false) as number; }); m.p.storedStats = was; return all; });
    const sign = b.field.pseudoWeather.trickroom ? -1 : 1, { speed, wrong } = ev.trust, like = new Float64Array(speeds[0].length * speeds[1].length);
    let n = 0;
    for (const s of speeds[0]) for (const t of speeds[1]) like[n++] = wrong + (1 - 2 * wrong) * below(sign * Math.log(s / t) / speed);
    const fact: Fact = { kind: 'order', game: this.game, turn: this.turn, a: x.id, b: y.id, like, key: `${x.id} ${y.id} ${sign} ${speeds.map(s => s[0]).join(' ')}`, text: `${ev.mons[x.id].set.species} before ${ev.mons[y.id].set.species}${sign < 0 ? ' in Trick Room' : ''}` };
    ev.facts.push(fact);
    return fact;
  }

  /** Champions rounds HP down to a whole per cent (1 at least), the other games up (99 at most, unless it's full). */
  protected span(q: number): [number, number] { return this.ev.factory.champions ? [q > 1 ? q - 1e-9 : 0.01, q + 1 - 1e-9] : [q - 1, q === 99 ? 99.99 : q]; }
  /** The HP a per cent can stand for, lowest and highest. */
  protected range(q: number, max: number): [number, number] {
    const down = this.ev.factory.champions, [from, to] = this.span(q);
    if (q >= 100) return [max, max];
    const lo = down ? Math.max(1, Math.ceil(max * from / 100)) : Math.floor(max * from / 100) + 1, hi = Math.min(max - 1, down ? Math.ceil(max * to / 100) - 1 : Math.floor(max * to / 100));
    return [Math.min(lo, hi), hi];
  }

  /** How likely the hit is for each pair of spreads. */
  protected damage(b: PSBattle, x: Who, y: Who, act: Act, pos: string, left: number): Float64Array | string {
    const t = this.formula(b, x, y, act, pos);
    if (typeof t === 'string') return t;
    const { att, def, hp, rolls } = t, [begin, end] = this.span(left);
    // Focus Sash and Sturdy leave 1 HP of a hit that would have taken it all.
    const out = act.held.has(pos) || left <= 0, { hp: blur, wrong } = this.ev.trust, like = new Float64Array(att.length * def.length), had = new Map<string, number>();
    for (let i = 0, n = 0; i < att.length; i++) for (let j = 0; j < def.length; j++, n++) {
      const max = hp[j], key = `${att[i]} ${def[j]} ${max}`;
      let p = had.get(key);
      if (p === undefined) {
        // Every HP the log's per cent can stand for, each as likely.
        const ds = rolls(att[i], def[j]), [lo, hi] = this.range(y.hp, max);
        let sum = 0, count = 0;
        for (let h = lo; h <= hi; h++) for (const v of ds) {
          const rest = (h - v) / max * 100;
          sum += out ? below((0.25 - rest) / blur) : below((end - rest) / blur) - below((begin - rest) / blur);
          count++;
        }
        // Misread: any HP from none to what it had is as good as another.
        had.set(key, p = (1 - wrong) * sum / count + wrong / Math.max(2, y.hp));
      }
      like[n] = p;
    }
    return like;
  }

  /** The same for two hits on one target, `x`'s and then `z`'s, from the HP before both and after both: whatever the first can have left is gone through. */
  protected both(first: Formula, second: Formula, from: number, left: number): { like: Float64Array; trio: Trio } {
    const grouped = (keys: (number | string)[]) => { const all = [...new Set(keys)]; return { group: keys.map(k => all.indexOf(k)), all, at: all.map(k => keys.indexOf(k)) }; };
    const A = grouped(first.att), C = grouped(second.att), T = grouped(first.hp.map((hp, j) => `${hp} ${first.def[j]} ${second.def[j]}`)), { hp: blur, wrong } = this.ev.trust, [begin, end] = this.span(left);
    const n: Trio['n'] = [A.all.length, T.all.length, C.all.length], like = new Float64Array(n[0] * n[1] * n[2]);
    T.at.forEach((j, y) => {
      const max = first.hp[j], [lo, hi] = this.range(from, max);
      // How well each HP after both fits what was read, and with that how well each HP between them does.
      const fits = new Map<number, number>(), fit = (h: number) => { let v = fits.get(h); if (v === undefined) { const rest = 100 * h / max; fits.set(h, v = left <= 0 ? below((0.25 - rest) / blur) : below((end - rest) / blur) - below((begin - rest) / blur)); } return v; };
      const between = C.at.map(k => { const ds = second.rolls(second.att[k], second.def[j]); return Array.from({ length: max + 1 }, (_, h) => h ? ds.reduce((t, d) => t + fit(h - d), 0) / ds.length : 0); });
      A.at.forEach((i, x) => {
        const ds = first.rolls(first.att[i], first.def[j]), count = ds.length * (hi - lo + 1);
        C.at.forEach((_, z) => {
          let sum = 0;
          // One that fainted at the first hit takes no second.
          for (let h = lo; h <= hi; h++) for (const d of ds) if (h > d) sum += between[z][h - d];
          like[(x * n[1] + y) * n[2] + z] = (1 - wrong) * sum / count + wrong / Math.max(2, from);
        });
      });
    });
    return { like, trio: { group: [A.group, T.group, C.group], n } };
  }

  /**
   * What a hit can take for each pair of spreads. The formula is run once for each attacker's spread (its attack after
   * items and abilities), once for each defender's (its defence), and once for each base damage and roll that comes
   * up: a hundred or so runs instead of 16 for every pair.
   */
  protected formula(b: PSBattle, x: Who, y: Who, act: Act, pos: string): Formula | string {
    const a = x.p, d = y.p, A = this.stats(b, x.id, a), D = this.stats(b, y.id, d);
    let crit = act.crit.has(pos);
    const keep = (p: PSPokemon) => { const was = { storedStats: p.storedStats, maxhp: p.maxhp, hp: p.hp, item: p.item, itemState: p.itemState, lastItem: p.lastItem, usedItemThisTurn: p.usedItemThisTurn, ateBerry: p.ateBerry, volatiles: p.volatiles, boosts: p.boosts, abilityState: p.abilityState }; return () => { Object.assign(p, was, { volatiles: { ...was.volatiles }, boosts: { ...was.boosts } }); }; };
    const back = [keep(a), keep(d)], own = { randomizer: b.randomizer, randomChance: b.randomChance, runEvent: b.runEvent, activeMove: b.activeMove, activePokemon: b.activePokemon, activeTarget: b.activeTarget, event: b.event, effect: b.effect, effectState: b.effectState, eventDepth: b.eventDepth, log: b.log.length };
    const wear = (p: PSPokemon, s: StatsTable, hp: number) => { p.storedStats = { ...s }; p.maxhp = s.hp; p.hp = hp >= 100 ? s.hp : Math.max(1, Math.min(s.hp - 1, Math.round(s.hp * hp / 100))); };
    try {
      let attack = 0, defence = 0, power = 0, rolled = 0, roll: number | null = null;
      b.randomChance = () => false;
      b.randomizer = (v: number) => { rolled = v; return roll ?? v; };
      const run = b.runEvent;
      b.runEvent = function (this: PSBattle, id: string, ...rest: unknown[]) {
        const v = run.call(this, id, ...rest);
        if (id === 'ModifyAtk' || id === 'ModifySpA') attack = v; else if (id === 'ModifyDef' || id === 'ModifySpD') defence = v; else if (id === 'BasePower') power = v;
        return v;
      };
      // Set first: Mega Sol's own sun makes Weather Ball a Fire move only for whoever is acting.
      b.activePokemon = a; b.activeTarget = d;
      const move = prepareMove(b, a, d, act.move, act.spread);
      if (act.told && move.willCrit) crit = true;
      move.willCrit = crit;
      b.activeMove = move;
      const reset = () => { for (const f of back) f(); };
      let first = NaN, uneven = false;
      const run1 = (s: StatsTable, t: StatsTable) => {
        reset(); wear(a, s, x.hp); wear(d, t, y.hp); attack = defence = power = 0;
        const v = b.actions.getDamage(a, d, move, true);
        if (typeof v !== 'number' || !attack || !defence) uneven = true;
        if (Number.isNaN(first)) first = power; else if (power !== first) uneven = true;
      };
      const held = d.item, att = A.map(s => { run1(s, D[0]); return attack; });
      const ate = !!held && !d.item;
      if (uneven) return 'power depends on the spread';
      const def = D.map(t => { run1(A[0], t); return defence; });
      if (uneven) return 'power depends on the spread';
      if (!act.told && Math.sign(d.getMoveHitData(move).typeMod) !== (act.type.get(pos) || 0)) return 'type doesn\'t fit';
      if (!!d.getMoveHitData(move).crit !== crit) return 'critical hit doesn\'t fit';
      if (!act.told && ate !== act.weak.has(pos)) return 'berry doesn\'t fit';
      const tr = b.trunc, bp = b.clampIntRange(power, 1), after = new Map<number, number>(), rolls = new Map<number, number[]>();
      const finish = (base: number) => { reset(); wear(a, A[0], x.hp); wear(d, D[0], y.hp); return b.actions.modifyDamage(base, a, d, move, true) as number; };
      const damages = (base: number) => {
        let out = rolls.get(base);
        if (!out) {
          roll = null; finish(base);
          const top = rolled;
          rolls.set(base, out = Array.from({ length: 16 }, (_, k) => { const v = tr(tr(top * (100 - k)) / 100); if (!after.has(v)) { roll = v; after.set(v, finish(base)); } return after.get(v)!; }));
        }
        return out;
      };
      // All worked out now, while the battle is set up for it.
      const table = new Map<string, number[]>(), at = (p: number, q: number) => `${p} ${q}`;
      for (const p of new Set(att)) for (const q of new Set(def)) table.set(at(p, q), damages(tr(tr(tr(tr(2 * 50 / 5 + 2) * bp * p) / q) / 50)));
      return { att, def, hp: D.map(t => t.hp), ate, rolls: (p, q) => table.get(at(p, q))! };
    } catch (e) {
      if (process.env.VGC_DEBUG) console.error('spread-evidence', act.move, e);
      return 'formula failed';
    } finally {
      for (const f of back) f();
      const { log, ...rest } = own;
      Object.assign(b, rest);
      if (b.log.length > log) b.log.length = log;
    }
  }
}

/** Focus Sash or Sturdy. */
const holdsOn = (p: PSPokemon) => p.item === 'focussash' || p.ability === 'sturdy';
/** A move's priority for this Pokémon as it stands: Prankster, Grassy Glide and the like. */
const priority = (b: PSBattle, p: PSPokemon, id: string): number => { const m = b.dex.getActiveMove(id); return b.runEvent('ModifyPriority', p, null, m, b.singleEvent('ModifyPriority', m, null, p, null, null, m.priority)); };

/** Reads one game's log into facts. */
class GameReader extends Measure {
  readonly names: [string, string];
  private readonly r: ReplayData;
  private readonly lines: string[];
  /** Which of the match's teams p1 has in this game, or null when the teams aren't the match's. */
  private readonly flip: 0 | 1 | null;
  /** For each side of this game, the match's Pokémon (index into evidence.mons) in the order of the log's team. */
  private readonly who: number[][] = [[], []];
  private readonly battles = new Map<number, PSBattle | null>();
  private readonly pos: Record<string, Stint> = {};
  /** Pokémon holding something other than the sheet says. */
  private readonly swapped = new Set<string>();

  constructor(ev: MatchEvidence, log: string, game: number, first: [string, string] | null) {
    super(ev, game);
    // The replay reader takes a picture of the board at every new turn. A made-up new turn before every move gives one
    // right then, with the boosts, weather and HP of that moment. Turns are numbered by picture: `at` below.
    let n = 0;
    this.lines = [];
    for (const l of log.split('\n')) {
      if (l.startsWith('|move|')) this.lines.push(`|turn|${++n}|picture`);
      this.lines.push(l.startsWith('|turn|') ? `|turn|${++n}|${l.slice(6)}` : l);
    }
    this.r = parseReplay(this.lines.join('\n'), { formatId: ev.factory.formatId });
    this.names = this.r.players;
    const same = (s: number, t: number) => this.r.teams[s].length === ev.sets[t].length && this.r.teams[s].every(x => ev.sets[t].some(y => samePokemon(x, y.species)));
    const straight = same(0, 0) && same(1, 1), crossed = same(0, 1) && same(1, 0);
    this.flip = straight && crossed ? (first && toID(first[0]) === toID(this.names[1]) ? 1 : 0) : straight ? 0 : crossed ? 1 : null;
    if (this.flip === null) return;
    for (const s of [0, 1]) this.who[s] = this.r.teams[s].map(x => ev.mons.findIndex(m => m.side === (s ^ this.flip!) && samePokemon(m.set.species, x)));
  }

  /** The replay's Pokémon in a position ("p1a") when picture `at` was taken, and which of the match's it is. */
  private mon(at: number, pos: string): { state: ReplayMonState; id: number } | null {
    const s = pos[1] === '2' ? 1 : 0, mons = this.r.turns[at - 1]?.sides[s].mons, k = mons?.findIndex(m => m.slot === (pos[2] === 'b' ? 1 : 0) && !m.fainted) ?? -1;
    if (k < 0) return null;
    const id = this.who[s][this.r.teams[s].indexOf(mons![k].species)] ?? -1;
    return id < 0 ? null : { state: mons![k], id };
  }

  read(): void {
    if (this.flip === null) return this.ev.skip('other teams');
    const { pos } = this, illusion = this.ev.sets.some(t => t.some(s => toID(s.ability) === 'illusion'));
    if (illusion) return this.ev.skip('Illusion');
    let at = 0, start = 0, act: Act | null = null, moved = false, over = true, oddField = false;
    let movers: { pos: string; nick: string; at: number; move: string; stints: Record<string, Stint> }[] = [], leaving: string[] = [], megas: string[] = [], jumbled = false, startStints: Record<string, Stint> = {};
    const copy = () => Object.fromEntries(Object.entries(pos).map(([k, v]) => [k, { ...v }]));
    const endAct = () => { if (act && !oddField) this.hits(act); act = null; };
    const endTurn = () => {
      if (!jumbled && !oddField) {
        for (const list of [leaving, megas]) list.forEach((p, i) => { for (const q of list.slice(i + 1)) this.order(start, startStints, p, q); });
        movers.forEach((m, i) => { if (m.move) for (const l of movers.slice(i + 1)) if (l.move && m.stints[l.pos]?.nick === l.nick && !(pos[l.pos]?.encored === this.turn)) this.order(m.at, m.stints, m.pos, l.pos, m.move, l.move); });
      }
      movers = []; leaving = []; megas = []; jumbled = false;
    };
    for (const line of this.lines) {
      if (!line.startsWith('|')) continue;
      const [cmd, ...args] = line.slice(1).split('|'), p = args[0]?.slice(0, 3), nick = args[0]?.replace(/^(p\d)[ab]/, '$1'), tags = args.filter(a => a.startsWith('['));
      const from = tags.find(t => t.startsWith('[from]'))?.slice(6).trim(), here = pos[p];
      switch (cmd) {
        case 'turn': {
          at = Number(args[0]);
          if (args[1] === 'picture') break;
          endAct(); endTurn();
          this.turn = Number(args[1]); start = at; moved = false; over = false; startStints = copy();
          for (const s of Object.values(pos)) s.helped = 0;
          break;
        }
        case '': case 'upkeep': endAct(); if (cmd) over = true; break;
        case 'switch': case 'drag': case 'replace':
          endAct();
          if (cmd === 'switch' && !moved && !over && here && this.mon(at, p)) leaving.push(p);
          pos[p] = { nick, since: this.turn, odd: false, flashFire: false, lostItem: false, fallen: 0, helped: 0, encored: -1 };
          break;
        case 'swap': { const s = p.slice(0, 2), a = pos[s + 'a'], b = pos[s + 'b']; if (a && b) { pos[s + 'a'] = b; pos[s + 'b'] = a; } endAct(); jumbled = true; break; }
        case '-mega': if (!moved) megas.push(p); break;
        case 'cant': endAct(); moved = true; movers.push({ pos: p, nick, at, move: '', stints: {} }); break;
        case 'move': {
          endAct(); moved = true;
          const id = toID(args[1]), called = !!from && !/lockedmove/i.test(from), stints = copy();
          // Whoever is made to act out of turn spoils the order for all.
          if (called || ['afteryou', 'quash', 'instruct', 'round'].includes(id)) jumbled = true;
          movers.push({ pos: p, nick, at, move: called ? '' : id, stints });
          act = { at, user: p, move: id, spread: tags.some(t => t.startsWith('[spread]')), crit: new Set(), type: new Map(), weak: new Set(), held: new Set(), hits: [], boost: {}, bad: called, stints };
          break;
        }
        case '-supereffective': act?.type.set(p, 1); break;
        case '-resisted': act?.type.set(p, -1); break;
        case '-crit': act?.crit.add(p); break;
        case '-damage': {
          if (from || !act) break;
          const m = /^(\d+)(?:\/(\d+))?/.exec(args[1] || ''), twice = act.hits.find(h => h.pos === p);
          if (twice) { twice.ok = false; break; }
          act.hits.push({ pos: p, left: m ? Number(m[1]) : 0, ok: !act.bad && !!m && (m[1] === '0' || m[2] === '100') });
          break;
        }
        case '-hitcount': act?.hits.forEach(h => { h.ok = false; }); break;
        case '-enditem': {
          if (here) here.lostItem = true;
          if (!act) break;
          const item = effect(args[1]);
          if (!from && (item === 'focussash' || item === 'focusband')) act.held.add(p);
          else if (tags.includes('[weaken]')) act.weak.add(p);
          else if (!tags.includes('[eat]')) act.bad = true;
          break;
        }
        case '-item': if (!/Frisk/.test(from || '')) this.swapped.add(nick); if (act) act.bad = true; break;
        case '-ability':
          if (effect(args[1]) === 'sturdy') act?.held.add(p);
          else { if (from && here && !/^ability: (Intimidate)/.test(from)) here.odd = true; if (act) act.bad = true; }
          break;
        case '-endability': case '-transform': if (here) here.odd = true; if (act) act.bad = true; break;
        case '-singleturn': if (effect(args[1]) === 'helpinghand' && here) here.helped++; break;
        case '-start': {
          const what = effect(args[1]), fallen = /^fallen(\d)$/.exec(what);
          if (!here) break;
          if (what === 'flashfire') here.flashFire = true;
          else if (fallen) here.fallen = Number(fallen[1]);
          else { if (!HARMLESS.has(what)) here.odd = true; if (what === 'encore') here.encored = this.turn; if (act) act.bad = true; }
          break;
        }
        case '-activate': {
          const what = effect(args[1]);
          if (GUARDS.has(what)) break;
          if (['skillswap', 'mummy', 'lingeringaroma', 'wanderingspirit', 'doodle', 'powersplit', 'guardsplit', 'speedswap', 'electromorphosis', 'windpower'].includes(what)) for (const s of Object.values(pos)) s.odd = true;
          if (['afteryou', 'quash'].includes(what)) jumbled = true;
          if (act) act.bad = true;
          break;
        }
        // Electro Shot and Meteor Beam raise Sp. Atk before they hit.
        case '-boost': if (act && !act.hits.length && p === act.user) act.boost[args[1]] = (act.boost[args[1]] || 0) + Number(args[2]); else if (act) act.bad = true; break;
        case '-fieldstart': if (!FIELDS.has(effect(args[0]))) oddField = true; if (act) act.bad = true; break;
        case '-fieldend': if (!FIELDS.has(effect(args[0]))) oddField = false; if (act) act.bad = true; break;
        case 'win': case 'tie': endAct(); endTurn(); break;
        case '-miss': case '-immune': case '-fail': case '-anim': case '-prepare': case '-hint': case '-message': case 't:': case 'j': case 'l': case 'n': case 'c': case 'raw': case 'html': case 'uhtml': case 'inactive': case 'inactiveoff': case 'debug': break;
        default: if (act) (act as Act).bad = true;
      }
    }
    endAct(); endTurn();
  }

  /** A battle as it stood in picture `at`. The points in it mean nothing: each candidate's stats are written in later. */
  private battle(at: number, stints: Record<string, Stint>): PSBattle | null {
    if (this.battles.has(at)) return this.battles.get(at)!;
    let b: PSBattle | null = null;
    try {
      const sets = [0, 1].map(s => this.who[s].map(id => ({ ...this.ev.mons[id].set, evs: this.ev.mons[id].spreads[0].evs, level: 50 }))) as [PokemonSet[], PokemonSet[]];
      const board: Board = boardFromReplay(this.r, at, 0, sets, 'open');
      const last = this.r.turns[this.r.turns.length - 1];
      const side = (c: SideBoard, s: 0 | 1): ConcreteSide => {
        const came = new Set(last.sides[s].mons.filter(m => m.brought).map(m => m.species)), mons = c.mons.map((m, i) => ({ board: m, set: sets[s][i] }));
        const four = [...mons.filter(m => came.has(m.board.species) || m.board.slot !== null && m.board.slot !== undefined), ...mons.filter(m => !came.has(m.board.species))].slice(0, 4);
        return { mons: orderForBattle(four), conditions: c };
      };
      b = createBattle({ formatId: this.r.formatId, leadTurn: false, turn: this.r.turns[at - 1].turn, field: board.field, sides: [side(board.mine, 0), side(board.opp, 1)] });
      for (const s of [0, 1]) for (const p of b.sides[s].active as PSPokemon[]) {
        if (!p || p.fainted) continue;
        const name = `p${s + 1}${p.position ? 'b' : 'a'}`, stint = stints[name], here = this.mon(at, name);
        if (!stint || !here) continue;
        // The start of the battle set off abilities of its own: only what the log shows stays.
        const ability = toID(p.species.isMega || p.species.isPrimal ? p.species.abilities['0'] : this.ev.mons[here.id].set.ability);
        if (p.ability !== ability) { p.ability = ability; p.abilityState = b.initEffectState({ id: ability, target: p }); }
        if (stint.fallen) p.abilityState.fallen = stint.fallen; else delete p.abilityState.fallen;
        p.volatiles = {};
        const put = (id: string, extra: object = {}) => { p.volatiles[id] = b!.initEffectState({ id, target: p, ...extra }); };
        if (stint.lostItem && ability === 'unburden') put('unburden');
        if (stint.flashFire) put('flashfire');
        if (stint.helped) put('helpinghand', { multiplier: 1.5 ** stint.helped });
        p.activeTurns = stint.since === this.turn ? 0 : 1;
      }
    } catch (e) { b = null; if (process.env.VGC_DEBUG) console.error('spread-evidence', e); }
    this.battles.set(at, b);
    return b;
  }

  /** The Pokémon in a position in the rebuilt battle, or why it can't be trusted. */
  private find(b: PSBattle, at: number, pos: string, stints: Record<string, Stint>): { p: PSPokemon; id: number; hp: number; nick: string } | string {
    const m = this.mon(at, pos), p: PSPokemon | undefined = b.sides[pos[1] === '2' ? 1 : 0].active[pos[2] === 'b' ? 1 : 0], stint = stints[pos];
    if (!m || !p || p.fainted || !stint) return 'not on the field';
    if (stint.odd) return 'changed by an effect';
    if (this.swapped.has(stint.nick)) return 'item changed';
    if (toID(p.species.name) !== toID(m.state.forme) && toID(p.species.baseSpecies) !== toID(m.state.forme)) return 'another forme';
    return { p, id: m.id, hp: m.state.hp, nick: stint.nick };
  }

  /** `first` acted before `second`, both ready to: it was faster (or slower, in Trick Room). Without moves, they were switching out or Mega Evolving. */
  private order(at: number, stints: Record<string, Stint>, first: string, second: string, move1 = '', move2 = ''): void {
    const { ev } = this;
    if (first === second) return;
    const b = this.battle(at, stints);
    if (!b) return ev.skip('no battle');
    const x = this.find(b, at, first, stints), y = this.find(b, at, second, stints);
    if (typeof x === 'string' || typeof y === 'string') return ev.skip(`order: ${typeof x === 'string' ? x : y}`);
    if ([x, y].some(m => ODD_ORDER.has(m.p.item) || ODD_ORDER.has(m.p.ability))) return ev.skip('order: Quick Claw and the like');
    if (move1) {
      if (priority(b, x.p, move1) !== priority(b, y.p, move2)) return;
    }
    this.faster(b, x, y);
  }

  private hits(act: Act): void {
    const { ev } = this, dexMove = ev.factory.dex.moves.get(act.move);
    if (!act.hits.length || !dexMove.exists || dexMove.category === 'Status') return;
    if (SKIP_MOVES.has(act.move) || dexMove.multihit || dexMove.damage || dexMove.damageCallback || dexMove.ohko) return ev.skip('hit: move');
    for (const h of act.hits) {
      if (!h.ok) { ev.skip('hit: something else going on'); continue; }
      const b = this.battle(act.at, act.stints);
      if (!b) { ev.skip('no battle'); continue; }
      const x = this.find(b, act.at, act.user, act.stints), y = this.find(b, act.at, h.pos, act.stints);
      if (typeof x === 'string' || typeof y === 'string') { ev.skip(`hit: ${typeof x === 'string' ? x : y}`); continue; }
      if (x.id === y.id) continue;
      // Rounded, this may be just above or below the third at which Blaze sets in.
      if (PINCH.has(x.p.ability) && x.hp === (ev.factory.champions ? 33 : 34)) { ev.skip('hit: Blaze or not'); continue; }
      const boosts = x.p.boosts;
      x.p.boosts = { ...boosts };
      for (const [s, n] of Object.entries(act.boost)) x.p.boosts[s] = Math.min(6, (x.p.boosts[s] || 0) + n);
      const like = this.damage(b, x, y, act, h.pos, h.left);
      x.p.boosts = boosts;
      if (typeof like === 'string') { ev.skip(`hit: ${like}`); continue; }
      ev.facts.push({ kind: 'hit', game: this.game, turn: this.turn, a: x.id, b: y.id, like, text: `${ev.mons[x.id].set.species} ${dexMove.name} ${ev.mons[y.id].set.species} ${y.hp}-${h.left}${act.crit.has(h.pos) ? ' (critical)' : ''}` });
    }
  }
}

/** Reads what someone at the table told of a game: hits and orders, each with its board. */
class SightReader extends Measure {
  read(list: Sight[]): void {
    let last = null as { sight: Extract<Sight, { kind: 'hit' }>; spread: boolean } | null;
    for (const s of list) {
      this.turn = (s.kind === 'double' ? s.hits[0].board : s.board).turn || 1;
      const from: number = this.ev.facts.length;
      let why = '';
      try {
        if (s.kind === 'double') { this.ev.told.push(this.double(s)); continue; }
        const b = this.battle(s.board);
        if (s.kind === 'order') {
          const x = this.find(b, s.board, s.first), y = this.find(b, s.board, s.second);
          if (typeof x === 'string' || typeof y === 'string') why = typeof x === 'string' ? x : y as string;
          else if (x.id === y.id) why = 'the same Pokémon twice';
          else if ([x, y].some(m => ODD_ORDER.has(m.p.item) || ODD_ORDER.has(m.p.ability))) why = 'an item or ability can change the order';
          else if (s.moves && priority(b, x.p, s.moves[0]) !== priority(b, y.p, s.moves[1])) why = 'priority';
          // Even the slowest usual points against the fastest wouldn't do it.
          else if (Math.max(...this.faster(b, x, y).like) < 0.2) why = 'unlikely';
        } else {
          // The second target of a move that hit two is still hit by a spread move, even when the first has fainted.
          const again: boolean = !!last && (last.sight.board.turn || 1) === this.turn && last.sight.move === s.move && last.sight.user.side === s.user.side && last.sight.user.species === s.user.species;
          const spread: boolean = again && last!.spread || this.spreads(b, s);
          last = { sight: s, spread };
          why = this.hit(b, s, spread);
        }
      } catch (e) { why = 'no battle'; if (process.env.VGC_DEBUG) console.error('spread-evidence', e); }
      if (why) this.ev.facts.length = from;
      this.ev.told.push(why);
    }
  }

  /** What a move does to its target there, or why that can't be said. */
  private strike(b: PSBattle, s: Strike & { target: Seat }, spread: boolean, sash = false): { x: Who; y: Who; name: string; act: Act } | string {
    const { ev } = this, x = this.find(b, s.board, s.user), y = this.find(b, s.board, s.target), move = ev.factory.dex.moves.get(s.move);
    if (typeof x === 'string') return x;
    if (typeof y === 'string') return y;
    if (x.id === y.id) return 'the same Pokémon twice';
    if (!move.exists || move.category === 'Status') return 'no damage';
    if (SKIP_MOVES.has(move.id) || move.multihit || move.damage || move.damageCallback || move.ohko) return 'hit: move';
    if (y.p.volatiles.substitute) return 'Substitute';
    // It counts whoever had fainted when it came in, which a board doesn't tell.
    if (x.p.ability === 'supremeoverlord' && x.p.side.totalFainted) return 'Supreme Overlord';
    if (s.helped) x.p.volatiles.helpinghand = b.initEffectState({ id: 'helpinghand', target: x.p, multiplier: 1.5 });
    return { x, y, name: move.name, act: { at: 0, user: 'x', move: move.id, spread, crit: new Set(s.crit ? ['y'] : []), type: new Map(), weak: new Set(), held: new Set(sash ? ['y'] : []), hits: [], boost: {}, bad: false, stints: {}, told: true } };
  }

  private hit(b: PSBattle, s: Extract<Sight, { kind: 'hit' }>, spread: boolean): string {
    const { ev } = this, y = this.find(b, s.board, s.target), sash = typeof y !== 'string' && s.left > 0 && s.left <= 1 && y.hp >= 100 && holdsOn(y.p), t = this.strike(b, s, spread, sash);
    if (typeof t === 'string') return t;
    if (!(s.left < t.y.hp)) return 'no HP lost';
    const like = this.damage(b, t.x, t.y, t.act, 'y', s.left);
    if (typeof like === 'string') return like;
    // Under the right points a hit's exact per cent comes up a few times in a hundred at least.
    if (Math.max(...like) < 0.012) return 'unlikely';
    ev.facts.push({ kind: 'hit', game: this.game, turn: this.turn, a: t.x.id, b: t.y.id, like, text: `${ev.mons[t.x.id].set.species} ${t.name} ${ev.mons[t.y.id].set.species} ${t.y.hp}-${s.left}${s.crit ? ' (critical)' : ''}` });
    return '';
  }

  private double(s: Extract<Sight, { kind: 'double' }>): string {
    const { ev } = this, bs = s.hits.map(h => this.battle(h.board)), ts = s.hits.map((h, k) => this.strike(bs[k], { ...h, target: s.target }, this.spreads(bs[k], h)));
    const bad = ts.find(t => typeof t === 'string');
    if (typeof bad === 'string') return bad;
    const [one, two] = ts as Exclude<typeof ts[number], string>[], from = one.y.hp;
    if (one.x.id === two.x.id) return 'the same Pokémon twice';
    if (!(s.left < from)) return 'no HP lost';
    // Which of the two it held on against isn't known.
    if (from >= 100 && holdsOn(one.y.p)) return 'it may have held on';
    // Hurt by then, which is all the formula asks: Multiscale is over.
    two.y.hp = Math.max(1, Math.min(99, Math.round((from + s.left) / 2)));
    const f = this.formula(bs[0], one.x, one.y, one.act, 'y');
    if (typeof f === 'string') return f;
    if (one.act.move === 'knockoff' && two.y.p.item && !ev.factory.dex.items.get(two.y.p.item).megaStone) return 'Knock Off';
    if (f.ate) two.y.p.item = '';
    const g = this.formula(bs[1], two.x, two.y, two.act, 'y');
    if (typeof g === 'string') return g;
    const { like, trio } = this.both(f, g, from, s.left);
    if (like.reduce((a, p) => Math.max(a, p), 0) < 0.006) return 'unlikely';
    ev.facts.push({ kind: 'hit', game: this.game, turn: this.turn, a: one.x.id, b: one.y.id, c: two.x.id, like, trio, text: `${[one, two].map((t, k) => `${ev.mons[t.x.id].set.species} ${t.name}${s.hits[k].crit ? ' (critical)' : ''}`).join(' + ')} ${ev.mons[one.y.id].set.species} ${from}-${s.left}` });
    return '';
  }

  private spreads(b: PSBattle, s: Strike): boolean {
    const t = this.ev.factory.dex.moves.get(s.move).target, up = (side: number) => b.sides[side].active.filter((p: PSPokemon) => p && !p.fainted).length;
    return isSpread(t) && up(1 - s.user.side) + (t === 'allAdjacent' ? up(s.user.side) - 1 : 0) > 1;
  }

  /** Which of the match's Pokémon stands there, on the field of the rebuilt battle. */
  private find(b: PSBattle, board: Board, seat: Seat): Who | string {
    const id = this.ev.mons.findIndex(m => m.side === seat.side && samePokemon(m.set.species, seat.species)), m = (seat.side ? board.opp : board.mine).mons.find(x => samePokemon(x.species, seat.species));
    const p: PSPokemon | undefined = b.sides[seat.side].active.find((q: PSPokemon) => q && samePokemon(q.set.species, seat.species));
    return id < 0 || !m || !p || p.fainted || m.slot !== 0 && m.slot !== 1 ? 'not on the field' : { p, id, hp: m.hp };
  }

  private battle(board: Board): PSBattle {
    const side = (c: SideBoard, s: 0 | 1): ConcreteSide => {
      const mons = c.mons.flatMap(m => { const known = this.ev.mons.find(x => x.side === s && samePokemon(x.set.species, m.species)); return known ? [{ board: m, set: { ...known.set, evs: known.spreads[0].evs, level: 50 } }] : []; });
      const rank = (m: typeof mons[number]) => m.board.slot === 0 || m.board.slot === 1 ? 0 : m.board.fainted ? 1 : m.board.brought ? 2 : m.board.brought === false ? 4 : 3;
      return { mons: orderForBattle(mons.sort((x, y) => rank(x) - rank(y)).slice(0, 4)), conditions: c };
    };
    const make = (b: Board, leadTurn: boolean) => createBattle({ formatId: b.formatId, leadTurn, turn: b.turn || 1, field: b.field, sides: [side(b.mine, 0), side(b.opp, 1)] });
    if (!board.leadTurn) return make(board, false);
    // On the first turn the board leaves Intimidate, weather and the like to the engine. Here the turn is under way: what
    // the leads set off goes onto the board, and whatever was entered since stands.
    const start = make(board, true), { field } = start;
    const lead = (c: SideBoard, s: 0 | 1): SideBoard => ({ ...c, mons: c.mons.map(m => {
      const p = start.sides[s].active.find((q: PSPokemon) => q && samePokemon(q.set.species, m.species));
      return !p || Object.values(m.boosts || {}).some(Boolean) ? m : { ...m, boosts: { ...p.boosts } };
    }) });
    const mega = [...board.mine.mons, ...board.opp.mons].flatMap(m => { if (!m.mega) return []; const stone = this.ev.factory.dex.items.get(this.ev.mons.find(x => samePokemon(x.set.species, m.species))?.set.item || '').megaStone, forme = stone && Object.values(stone)[0]; return forme ? [toID(this.ev.factory.dex.species.get(forme).abilities['0'])] : []; });
    const weather = board.field.weather || mega.map(a => MEGA_WEATHER[a]).find(Boolean) || field.weather;
    return make({ ...board, leadTurn: false, field: { ...board.field, weather, terrain: board.field.terrain || field.terrain }, mine: lead(board.mine, 0), opp: lead(board.opp, 1) }, false);
  }
}
