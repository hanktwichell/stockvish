/**
 * Corrections by the viewer to a match on video (watch.ts): what the screen showed at the start of a turn, what was
 * done in it, or that it wasn't a turn at all.
 *
 * The screen goes on showing what was misread. So a correction is kept with what it replaces, and holds for as long as
 * the reading stays the same; the next hit is read as usual.
 */
import type { SetFactory } from '../data/sets.ts';
import type { Happened, Stat } from './battle-text.ts';
import type { Mon, WatchState } from './watch.ts';
import type { Did, Story, Told } from './watch-story.ts';
import type { StatusID } from './types.ts';

type Timers = WatchState['timers'];
type Side = 0 | 1;
/** Things that last while a Pokémon stays in, as the viewer can tick them. */
export const EFFECTS = ['protect', 'taunt', 'encore', 'substitute', 'confused', 'drowsy', 'seeded', 'salted'] as const;
export type EffectName = (typeof EFFECTS)[number];
/** Only what is different from what was read. */
export interface MonFix { side: Side; species: string; hp?: number; status?: StatusID; fainted?: boolean; mega?: boolean; /** Its item is used up. */ gone?: boolean; boosts?: Partial<Record<Stat, number>>; effects?: Partial<Record<EffectName, boolean>> }
export interface Fix {
  mons?: MonFix[];
  /** Weather, Tailwind and the like: all there are. */
  timers?: Timers;
  /** What Pokémon did in the turn that starts here. */
  plays?: Did[];
  /** No turn of its own: the turn before was still going on. */
  join?: boolean;
}
/** What the screen says of a Pokémon. */
export interface Screen { hp: number; status: StatusID; fainted: boolean }
export interface Kept { read: Screen; as: Screen }

const sameTimer = (a: Timers[number], b: Timers[number]) => a.key === b.key && a.side === b.side && a.what === b.what && a.left === b.left;
const about = (a: Timers[number], b: Timers[number]) => a.key === b.key && a.side === b.side;

/** Puts a correction into the state. `teams`: the species on each side of the screen, in the state's order. */
export function correct(state: WatchState, fix: Fix, teams: [string[], string[]]): void {
  for (const f of fix.mons || []) {
    const s = state.sides[f.side], m = s?.mons[teams[f.side].indexOf(f.species)];
    if (!m) continue;
    const read = m.fix?.read || { hp: m.hp, status: m.status, fainted: m.fainted };
    if (f.fainted !== undefined && m.slot === null) Object.assign(m, f.fainted ? { fainted: true, hp: 0, status: '' } : { fainted: false, hp: m.hp || 1 });
    if (f.hp !== undefined && !m.fainted) m.hp = Math.max(1, Math.min(100, Math.round(f.hp) || 1));
    if (f.status !== undefined && !m.fainted) m.status = f.status;
    m.seen = true;
    const as = { hp: m.hp, status: m.status, fainted: m.fainted };
    if (as.hp === read.hp && as.status === read.status && as.fainted === read.fainted) delete m.fix; else m.fix = { read, as };
    if (f.mega !== undefined) {
      if (f.mega) for (const x of s.mons) x.mega = x === m; else m.mega = false;
      Object.assign(m, { blind: false, plain: !f.mega });
      for (const x of s.mons) delete x.presumed;
      if (f.mega) m.known.mega = true; else delete m.known.mega;
    }
    if (f.gone !== undefined) m.gone = f.gone;
    if (f.boosts) m.fx.boosts = Object.fromEntries(Object.entries(f.boosts).map(([k, n]) => [k, Math.max(-6, Math.min(6, Math.round(n!) || 0))]).filter(([, n]) => n));
    for (const [k, on] of Object.entries(f.effects || {}) as [EffectName, boolean][]) {
      if (k === 'taunt') m.fx.taunt = on ? m.fx.taunt || 2 : 0;
      else if (k === 'encore') { if (!on) delete m.fx.encore; else if (m.fx.last) m.fx.encore ||= { move: m.fx.last, turns: 2 }; }
      else m.fx[k] = on;
    }
  }
  if (fix.timers) {
    const now = fix.timers.filter(t => t.left > 0), was = state.timers, misread = [...(state.misread || [])];
    for (const t of was) {
      if (now.some(n => sameTimer(n, t))) continue;
      const i = misread.findIndex(x => x.as && sameTimer(x.as, t)), read = i >= 0 ? misread.splice(i, 1)[0].read : t;
      misread.push({ read, as: now.find(n => about(n, t)) || null });
    }
    Object.assign(state, { timers: now, misread });
  }
  if (fix.plays) state.given = fix.plays;
  if (fix.join) { state.replacing = true; delete state.given; }
}

/** A reading of a Pokémon on the field, unless it's the one that was corrected. */
export function asCorrected(m: Mon | undefined, r: Screen): Screen {
  const f = m?.fix;
  if (!f) return r;
  if (!f.read.fainted && Math.abs(f.read.hp - r.hp) <= 1 && f.read.status === r.status) return f.as;
  delete m.fix;
  return r;
}
/** Whether a small icon still says what was corrected. Its bar only tells roughly. */
export function stillWrong(m: Mon, icon: { hp: number | null; fainted: boolean }): boolean {
  const f = m.fix;
  if (!f) return false;
  if (icon.fainted === f.read.fainted && (icon.fainted || icon.hp == null || Math.abs(icon.hp * 100 - f.read.hp) <= 10)) return true;
  delete m.fix;
  return false;
}
export function timersAsCorrected(state: WatchState, read: Timers): Timers {
  return read.flatMap(t => { const f = state.misread?.find(x => sameTimer(x.read, t)); return f ? (f.as ? [{ ...f.as }] : []) : [t]; });
}
/** A turn goes by: what is misread counts down with the rest. */
export function tickMisread(state: WatchState): void {
  const misread = (state.misread || []).flatMap(x => (x.read.left > 1 ? [{ read: { ...x.read, left: x.read.left - 1 }, as: x.as && x.as.left > 1 ? { ...x.as, left: x.as.left - 1 } : null }] : []));
  if (misread.length) state.misread = misread; else delete state.misread;
}

/** The game's lines with the plays the viewer gave in place of what was read of them. */
export function amend(lines: Happened[], given: Did[], at: (d: Did) => number): Happened[] {
  if (!given.length) return lines;
  const done = new Set<Did>();
  return lines.flatMap(h => {
    const d = h.who && !h.unsure ? given.find(g => g.side === h.who!.side && at(g) === h.who!.i) : undefined;
    if (!d || d.kind === 'unknown') return [h];
    if (h.kind === 'mega') return d.mega ? [h] : [];
    if (h.kind !== 'move' || done.has(d)) return [h];
    done.add(d);
    return d.kind === 'move' ? [{ ...h, move: d.move }] : [];
  });
}
/** Lines for given plays nobody read a word of. They come last, so that nothing else is put down to them. */
export function missing(lines: Happened[], told: Told[], given: Did[], at: (d: Did) => number): Happened[] {
  return given.flatMap((d): Happened[] => {
    const i = at(d), who = { side: d.side, i };
    if (i < 0) return [];
    const has = (kind: string) => lines.some(h => h.kind === kind && h.who?.side === d.side && h.who.i === i) || told.some(t => t.kind === kind && t.who?.side === d.side && t.who.species === d.species);
    return [...(d.mega && !has('mega') ? [{ kind: 'mega' as const, who }] : []), ...(d.kind === 'move' && d.move && !has('move') ? [{ kind: 'move' as const, who, move: d.move }] : [])];
  });
}
/** The story with the given plays: their targets are known, where a video only hints at them. */
export function withGiven(factory: SetFactory, story: Story, given: Did[] = []): Story {
  const known = (d: Did) => d.kind !== 'move' || factory.dex.moves.get(d.move || '').exists;
  return { ...story, did: story.did.map(d => given.find(g => g.side === d.side && g.species === d.species && known(g)) || d) };
}
