/**
 * What happened in a turn of a match on video: from the two screens around it (who lost HP, who fainted, what went up)
 * and the lines the game wrote in between (who used what on whom, critical hits, misses). Two things come out of it:
 * a few words for each thing that mattered, and what each Pokémon did, as far as it's known, to grade the play.
 */
import type { SetFactory } from '../data/sets.ts';
import type { Stat } from './battle-text.ts';

export interface Ref { side: 0 | 1; species: string }
/** One line of the game's, kept with the state. Pokémon by name, so that a changed team doesn't mix them up. */
export interface Told { kind: string; who?: Ref; other?: Ref; move?: string; n?: number; stats?: Stat[]; why?: string; effect?: string; item?: string; uses?: boolean }
/** A Pokémon at the start of a turn. */
export interface Before { hp: number; status: string; fainted: boolean; slot: 0 | 1 | null; mega: boolean; /** For its stat points (watch-hits.ts): stat changes, whether its item was gone, a Substitute, and whether the HP is only as near as the bar shows. */ boosts?: Partial<Record<Stat, number>>; gone?: boolean; substitute?: boolean; /** Leech Seed, Salt Cure or the like takes HP each turn. */ ails?: boolean; rough?: boolean }
export interface MonTurn extends Ref { was?: Before; now: Before }
export interface TimerTurn { key: string; side: 0 | 1 | null; what: string }

/** Something that happened: whose Pokémon (or side), which side it helped, and how much it matters (0 to 100). */
export interface Clause { side: 0 | 1 | null; good: 0 | 1 | null; weight: number; text: string }
/** What a Pokémon did with its turn. `target`: who was hit, when a line or the HP says so. */
export interface Did extends Ref { kind: 'move' | 'switch' | 'cant' | 'unknown'; move?: string; to?: string; target?: Ref; mega?: boolean }
export interface Story { clauses: Clause[]; did: Did[] }

const same = (a?: Ref, b?: Ref) => !!a && !!b && a.side === b.side && a.species === b.species;
const ABOUT_TARGET = new Set(['crit', 'miss', 'hit', 'protect', 'faint', 'on']);
const STAT: Record<Stat, string> = { atk: 'Attack', def: 'Defense', spa: 'Sp. Atk', spd: 'Sp. Def', spe: 'Speed', accuracy: 'accuracy', evasion: 'evasion' };
const CANT: Record<string, string> = { par: 'was fully paralyzed', slp: 'slept through its turn', frz: 'stayed frozen', flinch: 'flinched' };
const STATUS: Record<string, [string, number]> = { brn: ['was burned', 20], par: ['was paralyzed', 20], psn: ['was poisoned', 12], tox: ['was badly poisoned', 15], slp: ['fell asleep', 35], frz: ['was frozen', 45] };
const SIDE = ['left', 'right'];
/** Moves that hit one Pokémon of the player's choice. */
const CHOSEN = new Set(['normal', 'any', 'adjacentFoe', 'adjacentAlly', 'adjacentAllyOrSelf']);
const DRAWS = new Set(['followme', 'ragepowder', 'spotlight']);

export function storyOf(factory: SetFactory, mons: MonTurn[], told: Told[], started: TimerTurn[]): Story {
  const dex = factory.dex, move = (id: string) => dex.moves.get(id);
  const twice = new Set(mons.filter(m => mons.some(o => o.side !== m.side && o.species === m.species)).map(m => m.species));
  const name = (r: Ref) => (twice.has(r.species) ? `the ${SIDES(r.side)}’s ${r.species}` : r.species);
  const start = (s: string) => s[0].toUpperCase() + s.slice(1);
  const foe = (side: 0 | 1) => (1 - side) as 0 | 1;

  // ---- who did what ----
  const did: Did[] = [], damaged = mons.filter(m => m.was && m.was.slot !== null && m.now.hp < m.was.hp - 1);
  for (const m of mons) {
    if (!m.was || m.was.slot === null || m.was.fainted) continue;
    const me: Ref = { side: m.side, species: m.species }, d: Did = { ...me, kind: 'unknown' };
    did.push(d);
    if (told.some(t => t.kind === 'mega' && same(t.who, me)) || (!m.was.mega && m.now.mega)) d.mega = true;
    const at = told.findIndex(t => (t.kind === 'move' || t.kind === 'out' || t.kind === 'cant') && same(t.who, me));
    if (at < 0) continue;
    const t = told[at];
    if (t.kind === 'cant') { d.kind = 'cant'; continue; }
    if (t.kind === 'out') {
      // Called back before anyone moved; later in the turn it was sent away by something.
      const next = told.slice(at + 1).find(x => x.kind === 'in' && x.who?.side === m.side);
      if (next && !told.slice(0, at).some(x => x.kind === 'move')) Object.assign(d, { kind: 'switch', to: next.who!.species });
      continue;
    }
    d.kind = 'move'; d.move = t.move;
    if (!CHOSEN.has(move(t.move!).target) || t.move === 'expandingforce') continue; // that one hits both in Psychic Terrain
    // Drawn to another than the one it was aimed at: unknown.
    // So is one aimed at a Pokémon that had fainted by then.
    if (told.slice(0, at).some(x => (x.kind === 'move' && DRAWS.has(x.move!) || x.kind === 'faint') && x.who?.side !== m.side)) continue;
    const rest = told.slice(at + 1), end = rest.findIndex(x => x.kind === 'move' || x.kind === 'cant');
    const hints = rest.slice(0, end < 0 ? undefined : end).filter(x => ABOUT_TARGET.has(x.kind) && x.who && !same(x.who, me)).map(x => x.who!);
    let on = hints.length && hints.every(h => same(h, hints[0])) ? hints[0] : undefined;
    if (!hints.length && move(t.move!).category !== 'Status') {
      // Without a word about it, whoever lost HP, unless something else can explain that or the move did nothing.
      const hurt = damaged.filter(x => x.side !== m.side), quiet = rest[0]?.kind === 'fail' || told.some(x => x.kind === 'protect' && x.who?.side !== m.side) || told.some(x => x.kind === 'hurt' && same(x.who, hurt[0]));
      if (hurt.length === 1 && !quiet) on = { side: hurt[0].side, species: hurt[0].species };
    }
    if (!on || on.side === m.side) continue;
    // One that came in this turn took what was meant for the one it replaced.
    const hit = mons.find(x => same(x, on));
    d.target = hit?.was?.slot === null ? mons.find(x => x.side === on!.side && x.was && x.was.slot !== null && x.was.slot === hit.now.slot && x.now.slot === null) : on;
    if (d.target) d.target = { side: d.target.side, species: d.target.species };
  }

  // ---- what mattered ----
  const out: Clause[] = [];
  /** The attack a line belongs to. */
  const attack = (i: number, on: Ref) => {
    for (let k = i - 1; k >= 0; k--) {
      const t = told[k];
      if (t.kind === 'hurt' && (!t.who || same(t.who, on))) return null;
      if (t.kind === 'cant') return null;
      if (t.kind === 'move') return t.who && !same(t.who, on) && move(t.move!).category !== 'Status' ? t : null;
    }
    return null;
  };
  const by = (t: Told, on: Ref) => `${t.who!.side === on.side ? 'its partner ' : ''}${name(t.who!)}’s ${move(t.move!).name}`;
  for (const m of mons) {
    const me: Ref = { side: m.side, species: m.species }, was = m.was, crit = told.findIndex(t => t.kind === 'crit' && same(t.who, me));
    const cause = crit >= 0 ? attack(crit, me) : null;
    if (m.now.fainted && !was?.fainted) {
      const i = told.findIndex(t => t.kind === 'faint' && same(t.who, me)), a = i >= 0 ? attack(i, me) : null, c = !!a && a === cause;
      out.push({ side: m.side, good: foe(m.side), weight: 60 + 0.4 * (was?.hp ?? 100), text: a ? `${name(me)} fainted to ${c ? 'a critical hit from ' : ''}${by(a, me)}` : `${name(me)} fainted` });
      continue;
    }
    if (was && was.hp - m.now.hp >= 20) out.push({ side: m.side, good: foe(m.side), weight: was.hp - m.now.hp, text: `${name(me)} dropped from ${was.hp}% to ${m.now.hp}%${cause ? ` with a critical hit from ${by(cause, me)}` : crit >= 0 ? ' with a critical hit' : ''}` });
    if (was && m.now.hp - was.hp >= 25) out.push({ side: m.side, good: m.side, weight: 0.7 * (m.now.hp - was.hp), text: `${name(me)} recovered to ${m.now.hp}%` });
    if (m.now.status && was && was.status !== m.now.status && STATUS[m.now.status]) { const [text, weight] = STATUS[m.now.status]; out.push({ side: m.side, good: foe(m.side), weight, text: `${name(me)} ${text}` }); }
    if (m.now.slot === null) continue;
    // Stat changes it still has.
    const sum: Partial<Record<Stat, number>> = {};
    let from = 0;
    told.forEach((t, i) => { if ((t.kind === 'in') && same(t.who, me)) from = i; });
    for (const t of told.slice(from)) if (t.kind === 'boost' && same(t.who, me)) for (const s of t.stats || []) sum[s] = (sum[s] || 0) + (t.n || 0);
    for (const up of [true, false]) {
      const list = (Object.entries(sum) as [Stat, number][]).filter(([, n]) => (up ? n > 0 : n < 0)), total = list.reduce((a, [, n]) => a + Math.abs(n), 0);
      if (total >= 2) out.push({ side: m.side, good: up ? m.side : foe(m.side), weight: Math.min(40, 10 * total), text: `${name(me)} got ${list.map(([s, n]) => `${n > 0 ? '+' : '−'}${Math.abs(n)} ${STAT[s]}`).join(', ')}` });
    }
    if (told.some(t => t.kind === 'mega' && same(t.who, me))) out.push({ side: m.side, good: m.side, weight: 10, text: `${name(me)} Mega Evolved` });
  }
  told.forEach((t, i) => {
    if (t.kind === 'miss') {
      const a = told.slice(0, i).reverse().find(x => x.kind === 'move');
      if (a?.who) out.push({ side: a.who.side, good: foe(a.who.side), weight: 32, text: `${name(a.who)}’s ${move(a.move!).name} missed${t.who ? ` ${name(t.who)}` : ''}` });
    } else if (t.kind === 'cant' && t.who && CANT[t.why || '']) out.push({ side: t.who.side, good: foe(t.who.side), weight: 35, text: `${name(t.who)} ${CANT[t.why!]}` });
    else if (t.kind === 'fail') {
      const a = told[i - 1];
      if (a?.kind === 'move' && a.who) out.push({ side: a.who.side, good: foe(a.who.side), weight: 16, text: `${name(a.who)}’s ${move(a.move!).name} failed` });
    } else if (t.kind === 'on' && t.who && (t.effect === 'taunt' || t.effect === 'encore' || t.effect === 'disable')) out.push({ side: t.who.side, good: foe(t.who.side), weight: 20, text: `${name(t.who)} was ${t.effect === 'taunt' ? 'taunted' : t.effect === 'encore' ? 'encored' : 'disabled'}` });
  });
  const WIND: Record<string, [string, number]> = { tailwind: ['Tailwind', 35], reflect: ['Reflect', 18], lightScreen: ['Light Screen', 18], auroraVeil: ['Aurora Veil', 28] };
  for (const t of started) {
    if (t.side !== null && WIND[t.key]) { const [what, weight] = WIND[t.key]; out.push({ side: t.side, good: t.side, weight, text: `The ${SIDES(t.side)} side got ${what} up` }); }
    if (t.key === 'trickRoom') { const u = told.find(x => x.kind === 'move' && x.move === 'trickroom')?.who; out.push({ side: u ? u.side : null, good: u ? u.side : null, weight: 35, text: u ? `${name(u)} set up Trick Room` : 'Trick Room went up' }); }
  }
  const seen = new Set<string>();
  return { did, clauses: out.filter(c => !seen.has(c.text) && seen.add(c.text)).map(c => ({ ...c, weight: Math.round(c.weight), text: start(c.text) })).sort((a, b) => b.weight - a.weight) };
}
const SIDES = (side: 0 | 1) => SIDE[side];
