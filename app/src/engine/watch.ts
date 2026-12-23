/**
 * Watching a match on video: turns what the page reads off successive frames (web/battle-image.js) into a board, turn
 * by turn. The page sends a reading each time the battle screen shows and holds still, which is when players choose
 * their moves; `step` works out what changed since the last one.
 *
 * What the screen shows outright: who is out, HP, status, and conditions with their turns left. The spectator's
 * screen adds who has fainted and the HP of the bench, by icons whose order isn't the team sheet's, so which icon is
 * whose is worked out as Pokémon come and go. What it never shows: stat changes, so only Intimidate's are kept here.
 */
import { toID, type PokemonSet } from '../ps.ts';
import { exportTeam, importTeam, type SetFactory } from '../data/sets.ts';
import { likeness, plain, speciesNames, speciesOfName } from '../data/team-image.ts';
import { completeSet } from './worlds.ts';
import type { Board, MonBoard, SideBoard, FieldBoard, StatusID } from './types.ts';

/** One panel as read. `bar`: how full its HP bar looks, 0 to 1. Slots go left, left, right, right. */
export interface SlotRead { name: string; number?: string; bar?: number | null; status?: string }
/** One icon at the screen's edge. `hp` 0 to 1; null when that Pokémon hasn't been out yet. */
export interface IconRead { active: boolean; hp: number | null; status: string; fainted: boolean }
export interface Reading {
  /** 'own': the player's own screen, with their Pokémon in slots 0 and 1. */
  view: 'spectator' | 'own';
  slots: (SlotRead | null)[];
  icons?: (IconRead[] | null)[];
  conditions?: { zone: string; text: string; count: string }[];
  /** The player's own screen: Pokémon each side has left. */
  left?: (number | null)[];
}

interface Mon { hp: number; status: StatusID; fainted: boolean; seen: boolean; slot: 0 | 1 | null; /** Turns it has been out in a row before this one. */ out: number; mega: boolean; atk: number; spa: number }
interface Side {
  mons: Mon[];
  /** Pairs seen together: these icons are these Pokémon. */
  pairs: { icons: number[]; mons: number[] }[];
  /** Names given by hand, or worked out, for nicknames. */
  names: Record<string, number>;
}
type Timer = 'tailwind' | 'reflect' | 'lightScreen' | 'auroraVeil' | 'weather' | 'terrain' | 'trickRoom' | 'gravity';
export interface WatchState {
  turn: number;
  /** The first given team is the right side's. */
  swapped: boolean;
  sides: [Side, Side];
  timers: { key: Timer; side: 0 | 1 | null; what: string; left: number }[];
  /** A side is choosing a replacement for a fainted Pokémon, so no turn has started. */
  replacing: boolean;
  /** Seen from its first turn. */
  fromStart: boolean;
}
export type WatchChange = 'none' | 'same' | 'conditions' | 'replacing' | 'turn' | 'game';
export interface WatchStep {
  state: WatchState | null;
  change: WatchChange;
  /** Names that fit nobody on the given team (a nickname, or another team). */
  /** Which way round this reading took the teams. */
  swapped: boolean;
  unknown: { slot: number; side: 0 | 1; name: string; /** Which Pokémon it is, if it's one at all. */ species?: string | null }[];
}

const newMon = (): Mon => ({ hp: 100, status: '', fainted: false, seen: false, slot: null, out: 0, mega: false, atk: 0, spa: 0 });
const newSide = (n: number): Side => ({ mons: Array.from({ length: n }, newMon), pairs: [], names: {} });
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));

// ---- numbers ----

/** How far the bar's length may be from the number. */
const BAR_NEAR = 7;
/** HP as a percentage, from the number and the bar together. `max`: the number counts HP, out of this (or unknown: 0). */
export function readHp(number: string | undefined, bar: number | null | undefined, max?: number): number | null {
  const digits = (number || '').replace(/\D/g, ''), b = bar == null ? null : bar * 100;
  if (max !== undefined) {
    if (b == null) return null;
    const p = max ? Number(digits) / max * 100 : NaN;
    return digits && Math.abs(p - b) <= BAR_NEAR ? Math.max(1, Math.min(100, Math.round(p))) : Math.max(1, b > 97 ? 100 : Math.round(b));
  }
  // The number is exact but can gain or lose a digit; the bar is only near but never far off.
  const parts = new Set<number>();
  for (let i = 0; i < digits.length; i++) for (let j = i + 1; j <= Math.min(digits.length, i + 3); j++) parts.add(Number(digits.slice(i, j)));
  const good = [...parts].filter(n => n <= 100 && (b == null ? String(n) === digits : Math.abs(n - b) <= BAR_NEAR));
  if (good.length) return b == null ? good[0] : good.reduce((x, y) => (Math.abs(y - b) < Math.abs(x - b) || (Number(digits) === y && Number(digits) !== x) ? y : x));
  return b == null ? null : Math.max(1, b > 97 ? 100 : Math.round(b));
}

// ---- conditions ----

const WORDS: { key: Timer; what: string; total: number; words: string[] }[] = [
  { key: 'tailwind', what: '', total: 4, words: ['Tailwind', 'Vent Arrière', 'Rückenwind', 'Viento Afín', 'Ventoincoda', 'おいかぜ', '순풍', '順風', '顺风'] },
  { key: 'reflect', what: '', total: 5, words: ['Reflect', 'Protection', 'Reflektor', 'Reflejo', 'Riflesso', 'リフレクター', '리플렉터', '反射壁'] },
  { key: 'lightScreen', what: '', total: 5, words: ['Light Screen', 'Mur Lumière', 'Lichtschild', 'Pantalla de Luz', 'Schermoluce', 'ひかりのかべ', '빛의장막', '光牆', '光墙'] },
  { key: 'auroraVeil', what: '', total: 5, words: ['Aurora Veil', 'Voile Aurore', 'Auroraschleier', 'Velo Aurora', 'Velaurora', 'オーロラベール', '오로라베일', '極光幕', '极光幕'] },
  { key: 'trickRoom', what: '', total: 5, words: ['Trick Room', 'Distorsion', 'Bizarroraum', 'Espacio Raro', 'Distortozona', 'トリックルーム', '트릭룸', '戲法空間', '戏法空间'] },
  { key: 'gravity', what: '', total: 5, words: ['Gravity', 'Gravité', 'Erdanziehung', 'Gravedad', 'Gravità', 'じゅうりょく', '중력', '重力'] },
  { key: 'terrain', what: 'grassyterrain', total: 5, words: ['Grassy Terrain', 'Champ Herbu', 'Grasfeld', 'Campo de Hierba', 'Campo de Césped', 'Campo Erboso', 'グラスフィールド', '그래스필드', '青草場地', '青草场地'] },
  { key: 'terrain', what: 'psychicterrain', total: 5, words: ['Psychic Terrain', 'Champ Psychique', 'Psychofeld', 'Campo Psíquico', 'Campo Psichico', 'サイコフィールド', '사이코필드', '精神場地', '精神场地'] },
  { key: 'terrain', what: 'electricterrain', total: 5, words: ['Electric Terrain', 'Champ Électrifié', 'Elektrofeld', 'Campo Eléctrico', 'Campo Elettrico', 'エレキフィールド', '일렉트릭필드', '電氣場地', '电气场地'] },
  { key: 'terrain', what: 'mistyterrain', total: 5, words: ['Misty Terrain', 'Champ Brumeux', 'Nebelfeld', 'Campo de Niebla', 'Campo Nebbioso', 'ミストフィールド', '미스트필드', '薄霧場地', '薄雾场地'] },
  // English, Spanish and Japanese as seen on the screen; the others are the games' usual words.
  { key: 'weather', what: 'raindance', total: 5, words: ['Rain', 'Pluie', 'Regen', 'Lluvia', 'Pioggia', 'あめ', '비', '下雨'] },
  { key: 'weather', what: 'sunnyday', total: 5, words: ['Harsh Sunlight', 'Sunny', 'Soleil', 'Sonne', 'Starkes Sonnenlicht', 'Sol', 'Sol intenso', 'Sole', 'ひざしがつよい', 'はれ', '쾌청', '햇살이강하다', '大晴天'] },
  { key: 'weather', what: 'sandstorm', total: 5, words: ['Sandstorm', 'Tempête de Sable', 'Sandsturm', 'Tormenta de Arena', 'Tempesta di Sabbia', 'すなあらし', '모래바람', '沙暴'] },
  { key: 'weather', what: 'snowscape', total: 5, words: ['Snow', 'Neige', 'Schnee', 'Nieve', 'Neve', 'ゆき', '눈', '下雪'] },
];
/** What a line such as "Rain 4/5" says, or null. The slash is often read as another digit, or not at all. */
export function readCondition(c: { zone: string; text: string; count: string }): WatchState['timers'][number] | null {
  const digits = c.count.replace(/\D/g, ''), side = c.zone === 'left' ? 0 : c.zone === 'right' ? 1 : null;
  // Japanese adds the word for "state" after the name.
  const text = plain(c.text).replace(plain('状態'), '');
  let best: { w: (typeof WORDS)[number]; score: number } | null = null;
  for (const w of WORDS) {
    if ((side === null) !== ['weather', 'terrain', 'trickRoom', 'gravity'].includes(w.key)) continue;
    for (const word of w.words) { const score = likeness(text, plain(word)); if (score > (best?.score || 0)) best = { w, score }; }
  }
  if (!best || best.score < 0.6) return null;
  // Screens and weather last 8 turns with the right item.
  const total = Number(digits.at(-1)), left = Number(digits[0]);
  if (digits.length < 2 || (total !== best.w.total && total !== 8) || left < 1 || left > total) return null;
  return { key: best.w.key, side, what: best.w.what, left };
}

// ---- names ----

const KNOWN = 0.55;
/** The Pokémon of a team a name on the screen fits best, in any language. */
function whose(factory: SetFactory, script: string, name: string, side: Side, team: string[]): { i: number; score: number } {
  const text = plain(name);
  if (side.names[text] !== undefined) return { i: side.names[text], score: 1 };
  let best = { i: -1, score: 0 };
  team.forEach((species, i) => {
    for (const n of speciesNames(factory, species, script)) { const score = likeness(text, n); if (score > best.score) best = { i, score }; }
  });
  return best;
}

// ---- which icon is whose ----

function* orders(n: number): Generator<number[]> {
  const a = Array.from({ length: n }, (_, i) => i), c = new Array(n).fill(0);
  yield a;
  for (let i = 0; i < n;) {
    if (c[i] < i) { const k = i % 2 ? c[i] : 0; [a[k], a[i]] = [a[i], a[k]]; yield a; c[i]++; i = 0; } else c[i++] = 0;
  }
}
/** The icons' Pokémon, by the order that breaks the fewest pairs and then fits the HP and faints last seen. */
export function matchIcons(side: Pick<Side, 'mons' | 'pairs'>, icons: IconRead[]): number[] {
  const n = side.mons.length;
  let best: number[] = [], least = Infinity;
  if (n < icons.length) {
    // Not the whole team known: only the ones that must be somebody.
    const out: number[] = icons.map(() => -1);
    for (let again = true; again;) {
      again = false;
      for (const p of side.pairs) {
        const i = p.icons.filter(x => out[x] < 0), m = p.mons.filter(x => !out.includes(x));
        if (i.length === 1 && m.length === 1) { out[i[0]] = m[0]; again = true; }
      }
      for (const p of side.pairs) for (const q of side.pairs) {
        const i = p.icons.filter(x => q.icons.includes(x) && out[x] < 0), m = p.mons.filter(x => q.mons.includes(x) && !out.includes(x));
        if (i.length === 1 && m.length === 1) { out[i[0]] = m[0]; again = true; }
      }
    }
    return out;
  }
  for (const o of orders(n)) {
    let cost = 0;
    for (const p of side.pairs) for (const i of p.icons) if (!p.mons.includes(o[i])) cost += 1000;
    if (cost >= least) continue;
    icons.forEach((icon, i) => {
      const m = side.mons[o[i]];
      if (icon.active !== (m.slot !== null)) cost += 300;
      if (m.fainted && !icon.fainted) cost += 300;
      if (icon.fainted && !m.seen) cost += 50;
      if (icon.hp != null) cost += m.seen ? Math.abs(icon.hp * 100 - m.hp) * (icon.fainted ? 0.5 : 1) : 20;
      if (icon.status && icon.status !== m.status) cost += 5;
    });
    if (cost < least) { least = cost; best = [...o]; }
  }
  return best;
}

// ---- a turn ----

/** Abilities that Intimidate does nothing to, or turns round. */
const STEADY = new Set(['innerfocus', 'owntempo', 'oblivious', 'scrappy', 'clearbody', 'whitesmoke', 'hypercutter', 'fullmetalbody', 'mirrorarmor']);
function intimidate(m: Mon, set: PokemonSet) {
  const a = toID(set.ability), down = (n: number) => { m.atk = Math.max(-6, Math.min(6, m.atk + n)); };
  if (STEADY.has(a) || toID(set.item) === 'clearamulet') return;
  if (a === 'guarddog' || a === 'contrary' || a === 'defiant') return down(1);
  down(-1);
  if (a === 'competitive') m.spa = Math.min(6, m.spa + 2);
}

/** A name on one side of the screen that the viewer has explained: a nickname, or one the reader can't make out. */
export interface Named { side: 0 | 1; name: string; species: string }
export interface WatchTeams { factory: SetFactory; script: string; named?: Named[]; /** The teams are what each side has shown, so they can't be the wrong way round. */ fixed?: boolean; /** The two teams as given, the first being the left side's unless `state.swapped`. */ teams: [PokemonSet[], PokemonSet[]] }

/** The team shown on a side of the screen. */
export const teamOf = (state: Pick<WatchState, 'swapped'>, teams: [PokemonSet[], PokemonSet[]], side: 0 | 1) => teams[state.swapped ? 1 - side : side];

/** The next state after a reading of the battle screen. `state` null: nothing seen yet. */
export function step(before: WatchState | null, r: Reading, { factory, script, teams, named = [], fixed }: WatchTeams): WatchStep {
  const slots = r.slots.slice(0, 4), shown = [slots.slice(0, 2), slots.slice(2, 4)];
  if (!shown[0].some(Boolean) || !shown[1].some(Boolean)) return { state: before, change: 'none', swapped: !!before?.swapped, unknown: [] };
  const names = teams.map(t => t.map(s => s.species)) as [string[], string[]];
  const explained = (side: number, name: string) => named.find(n => n.side === side && likeness(plain(n.name), plain(name)) > 0.8)?.species;
  const who = (side: 0 | 1, name: string, s: Side, team: string[]) => {
    const i = team.indexOf(explained(side, name) || '');
    return i >= 0 ? { i, score: 1 } : whose(factory, script, name, s, team);
  };

  // Which given team is on which side: by the names, once a game.
  const fits = (swapped: boolean) => shown.reduce((sum, two, side) => {
    const t = names[swapped ? 1 - side : side], s = before?.swapped === swapped ? before.sides[side] : newSide(t.length);
    return sum + two.reduce((a, x) => a + (x ? who(side as 0 | 1, x.name, s, t).score : 0), 0);
  }, 0);
  const swapped = fixed ? !!before?.swapped : fits(!before?.swapped) > fits(!!before?.swapped) + 0.5 ? !before?.swapped : !!before?.swapped;
  let state: WatchState = before && before.swapped === swapped ? clone(before)
    : { turn: 0, swapped, sides: [newSide(0), newSide(0)], timers: [], replacing: false, fromStart: false };
  const teamAt = (side: 0 | 1) => teamOf(state, teams, side);
  for (const side of [0, 1] as const) { const s = state.sides[side]; while (s.mons.length < teamAt(side).length) s.mons.push(newMon()); }

  // Who is out, and their HP.
  const unknown: WatchStep['unknown'] = [], now: { side: 0 | 1; slot: 0 | 1; i: number; hp: number; status: StatusID }[] = [];
  slots.forEach((x, k) => {
    if (!x) return;
    const side = (k >> 1) as 0 | 1, s = state.sides[side], own = r.view === 'own' && side === 0, team = teamAt(side);
    let { i, score } = who(side, x.name, s, names[state.swapped ? 1 - side : side]);
    if (score < KNOWN && own && (x.bar ?? 0) > 0.97) {
      // A nickname at full HP: its HP can tell which of the team it is.
      const same = team.map((t, j) => ({ j, max: maxHp(factory, t) })).filter(m => m.max === Number(x.number));
      if (same.length === 1) { i = same[0].j; score = 1; s.names[plain(x.name)] = i; }
    }
    const hp = readHp(x.number, x.bar, own ? (i >= 0 && score >= KNOWN ? maxHp(factory, team[i]) : 0) : undefined);
    if (score < KNOWN || i < 0) { unknown.push({ slot: k, side, name: x.name.trim() }); return; }
    if (hp == null || now.some(n => n.side === side && n.i === i)) return;
    now.push({ side, slot: (k & 1) as 0 | 1, i, hp, status: (x.status || '') as StatusID });
  });
  if (unknown.length || now.length < slots.filter(Boolean).length) return { state: before, change: 'none', swapped, unknown };

  const timers = (r.conditions || []).map(readCondition).filter(t => !!t);
  const icons = [0, 1].map(side => r.icons?.[side] || null), faintedIcons = icons.flat().filter(i => i?.fainted).length;
  const lineup = (s: WatchState) => JSON.stringify(s.sides.map(x => x.mons.map(m => m.slot)));
  const last = clone(state);

  // A new game: everybody out is unhurt, nobody has fainted, and that wasn't so before.
  const fresh = now.every(n => n.hp === 100) && !faintedIcons && !timers.some(t => t.left < 3);
  const was = now.map(n => state.sides[n.side].mons[n.i]);
  const isNew = !state.turn || was.some(m => m.fainted)
    || (fresh && (state.sides.some(s => s.mons.some(m => m.fainted)) || was.filter(m => m.seen && m.hp < 60).length > 1));
  if (isNew) state = { ...state, turn: 1, sides: state.sides.map(s => ({ ...newSide(s.mons.length), names: s.names })) as [Side, Side], timers: [], replacing: false, fromStart: fresh && now.length === 4 };

  const entered: { side: 0 | 1; i: number }[] = [];
  for (const side of [0, 1] as const) {
    const s = state.sides[side], here = now.filter(n => n.side === side), gone: number[] = [];
    s.mons.forEach((m, i) => {
      const n = here.find(x => x.i === i);
      if (n) {
        if (m.slot === null) { m.out = 0; m.atk = m.spa = 0; entered.push({ side, i }); }
        Object.assign(m, { slot: n.slot, hp: n.hp, status: n.status, seen: true, fainted: false });
      } else if (m.slot !== null) { m.slot = null; m.atk = m.spa = 0; gone.push(i); }
    });
    const edge = icons[side];
    if (edge && edge.filter(i => i.active).length === here.length) {
      const pair = { icons: edge.flatMap((x, i) => (x.active ? [i] : [])), mons: here.map(n => n.i) };
      if (!s.pairs.some(p => String([p.icons, [...p.mons].sort()]) === String([pair.icons, [...pair.mons].sort()]))) s.pairs.push(pair);
      const who = matchIcons(s, edge);
      edge.forEach((x, i) => {
        const m = s.mons[who[i]];
        if (!m || x.active || (!x.fainted && x.hp == null && !m.seen)) return;
        if (x.fainted) Object.assign(m, { fainted: true, hp: 0, seen: true, status: '' });
        else if (x.hp != null) {
          // The small bar only tells roughly, so what the big one said stands unless they differ.
          if (!m.seen || Math.abs(m.hp - x.hp * 100) > 10) m.hp = Math.max(1, Math.round(x.hp * 100));
          m.seen = true;
          if (x.status) m.status = x.status as StatusID;
        }
      });
    } else if (r.left?.[side] != null) {
      // The player's own screen counts who is left: one fewer means one that has gone from the field fainted.
      const size = 4, down = size - r.left[side]!;
      for (const i of gone.sort((a, b) => s.mons[a].hp - s.mons[b].hp)) if (s.mons.filter(m => m.fainted).length < down) Object.assign(s.mons[i], { fainted: true, hp: 0 });
    }
  }

  // Fewer turns left on something means a turn went by, even one where nobody was hurt.
  const ticked = timers.some(t => last.timers.some(o => o.key === t.key && o.side === t.side && o.what === t.what && t.left < o.left));
  const same = !isNew && !ticked && lineup(state) === lineup(last) && state.sides.every((s, k) => s.mons.every((m, i) => Math.abs(m.hp - last.sides[k].mons[i].hp) <= 1 && m.status === last.sides[k].mons[i].status && m.fainted === last.sides[k].mons[i].fainted));
  const apply = () => {
    for (const t of timers) state.timers = [...state.timers.filter(o => !(o.key === t.key && o.side === t.side)), t];
  };
  if (same) {
    const old = JSON.stringify(state.timers.map(t => [t.key, t.side, t.what, t.left]).sort());
    apply();
    return { state, change: JSON.stringify(state.timers.map(t => [t.key, t.side, t.what, t.left]).sort()) === old ? 'same' : 'conditions', swapped, unknown };
  }

  if (!isNew && !last.replacing) {
    state.turn++;
    for (const s of state.sides) s.mons.forEach(m => { if (m.slot !== null) m.out++; });
    for (const e of entered) state.sides[e.side].mons[e.i].out = 0;
    state.timers = state.timers.map(t => ({ ...t, left: t.left - 1 })).filter(t => t.left > 0);
  }
  apply();

  for (const side of [0, 1] as const) {
    const s = state.sides[side], team = teamAt(side);
    // A Pokémon holding its Mega Stone has nearly always used it by its second turn out. One team, one Mega.
    if (!s.mons.some(m => m.mega)) {
      const i = s.mons.findIndex((m, k) => m.slot !== null && isStoneOf(factory, team[k]) && (m.out > 0 || (isNew && !state.fromStart)));
      if (i >= 0) s.mons[i].mega = true;
    }
  }
  if (!isNew) {
    // Intimidate, on whoever stayed in to see it. The leads' own is left for the engine to play out on turn 1.
    const stayed = (side: 0 | 1, i: number) => state.sides[side].mons[i].slot !== null && !entered.some(e => e.side === side && e.i === i);
    const leads = last.turn === 1 && last.fromStart ? ([0, 1] as const).flatMap(side => last.sides[side].mons.flatMap((m, i) => (m.slot !== null ? [{ side, i }] : []))) : [];
    for (const e of [...leads, ...entered]) {
      if (toID(teamAt(e.side)[e.i].ability) !== 'intimidate') continue;
      const other = (1 - e.side) as 0 | 1;
      state.sides[other].mons.forEach((m, i) => { if (stayed(other, i)) intimidate(m, teamAt(other)[i]); });
    }
  }

  // One side a Pokémon short with somebody left to send in: they're choosing who, and the turn starts after.
  state.replacing = !isNew && ([0, 1] as const).some(side => {
    const s = state.sides[side], out = s.mons.filter(m => m.slot !== null).length, down = s.mons.filter(m => m.fainted).length;
    return out < 2 && Math.min(4, s.mons.length) - down > out;
  });
  return { state, change: isNew ? 'game' : state.replacing ? 'replacing' : 'turn', swapped, unknown };
}

function maxHp(factory: SetFactory, set: PokemonSet): number {
  return factory.dex.species.get(set.species).baseStats.hp + 75 + (set.evs?.hp || 0);
}
function isStoneOf(factory: SetFactory, set: PokemonSet | undefined): boolean {
  const it = set?.item ? factory.dex.items.get(set.item) : null, stone = it?.megaStone as Record<string, string> | undefined;
  return !!stone && Object.keys(stone).some(s => toID(factory.dex.species.get(s).baseSpecies) === toID(factory.dex.species.get(set!.species).baseSpecies));
}

/** One side of the state as the app's board has it. Unseen Pokémon stay open until four have been out. */
export function sideBoard(state: WatchState, side: 0 | 1, team: PokemonSet[]): SideBoard {
  const s = state.sides[side], seen = s.mons.filter(m => m.seen).length;
  const timer = (key: Timer) => state.timers.find(t => t.key === key && t.side === side)?.left || 0;
  const mons: MonBoard[] = s.mons.map((m, i) => ({
    species: team[i].species, set: team[i], hp: m.hp, status: m.status, fainted: m.fainted, slot: m.slot, mega: m.mega,
    brought: m.seen ? true : seen >= 4 ? false : undefined, notFirstTurn: m.slot !== null && m.out > 0,
    boosts: { ...(m.atk ? { atk: m.atk } : {}), ...(m.spa ? { spa: m.spa } : {}) },
  }));
  return { mons, tailwind: timer('tailwind'), reflect: timer('reflect'), lightScreen: timer('lightScreen'), auroraVeil: timer('auroraVeil') };
}
export function fieldBoard(state: WatchState): FieldBoard {
  const t = (key: Timer) => state.timers.find(x => x.key === key);
  return { weather: t('weather')?.what || '', weatherTurns: t('weather')?.left || 5, terrain: t('terrain')?.what || '', terrainTurns: t('terrain')?.left || 5, trickRoom: t('trickRoom')?.left || 0, gravity: t('gravity')?.left || 0 };
}

// ---- for the page ----

/** A team as typed or read: a Showdown paste, or on closed sheets just names, whose sets are then the likeliest ones. */
export function teamFrom(factory: SetFactory, text: string): { team: PokemonSet[]; guessed: boolean } {
  if (!text.trim()) return { team: [], guessed: true };
  if (/^\s*-\s*\S/m.test(text)) return { team: importTeam(text).filter(s => factory.dex.species.get(s.species).exists).map(s => completeSet(s, factory)), guessed: false };
  const names = text.split(/[\n,;/]+/).map(t => t.replace(/\s*@.*$/, '').trim()).filter(Boolean).map(t => {
    const sp = factory.dex.species.get(t);
    return sp.exists ? sp.name : ['eng', 'jpn', 'kor', 'chi_tra', 'chi_sim'].map(s => speciesOfName(factory, t, s)).find(Boolean);
  });
  return { team: guessTeam(factory, [...new Set(names.filter(n => !!n))] as string[]), guessed: true };
}
function guessTeam(factory: SetFactory, names: string[]): PokemonSet[] {
  const used = new Set<string>();
  let stone = false;
  return names.map(n => {
    const set = factory.likelySet(n, { team: names, ...(stone ? { noMega: true } : {}) }, used);
    if (set.item) { used.add(toID(set.item)); if (isStoneOf(factory, set)) stone = true; }
    return completeSet(set, factory);
  });
}
/** The Pokémon seen so far and the ones most often beside them, up to four, for a team nobody gave. */
function withTeammates(factory: SetFactory, seen: string[]): string[] {
  const out = [...seen];
  while (out.length < 4) {
    const score = new Map<string, number>();
    for (const n of out) for (const [mate, p] of factory.entriesFor(n)[0]?.teammates || []) {
      const sp = factory.dex.species.get(mate), name = sp.isMega ? sp.baseSpecies : sp.name;
      if (sp.exists && !out.some(o => factory.dex.species.get(o).num === sp.num)) score.set(name, (score.get(name) || 0) + p);
    }
    const best = [...score].sort((a, b) => b[1] - a[1])[0]?.[0] || factory.usage?.entries.map(e => e.species).find(n => !factory.dex.species.get(n).isMega && !out.includes(n));
    if (!best) break;
    out.push(best);
  }
  return out;
}

export interface WatchAsk {
  format: string;
  script: string;
  /** Each side's team as text; '' to go by the Pokémon as they appear. */
  teams: [string, string];
  /** For '' teams: the species met so far, from the last answer. */
  met?: [string[], string[]];
  state: WatchState | null;
  /** The teams `state` goes by (`teams` of the answer it came from), in case they have been changed since. */
  was?: [string[], string[]];
  reading?: Reading;
  named?: Named[];
}
export interface WatchAnswer extends WatchStep {
  met: [string[], string[]];
  /** The position for the engine from each side's view: left's, then right's. Null while there is nothing to judge. */
  boards: [Board, Board] | null;
  /** The species on the left and right team, as far as known. */
  teams: [string[], string[]];
  /** For drawing: left and right, each in the given team's order. */
  shown: { species: string; hp: number; status: string; fainted: boolean; slot: 0 | 1 | null; seen: boolean; mega: boolean }[][] | null;
  /** The left and right team as judged, for the board. */
  pastes: [string, string] | null;
  /** Whether the sets of the left and right side are guesses. */
  guessed: [boolean, boolean];
}

/** The state for teams that have been changed: everything known stays with its Pokémon. */
function reordered(factory: SetFactory, state: WatchState, was: [string[], string[]], teams: [PokemonSet[], PokemonSet[]]): WatchState {
  const num = (n: string) => factory.dex.species.get(n).num;
  const sides = state.sides.map((s, side) => {
    const team = teamOf(state, teams, side as 0 | 1), now = team.map(x => num(x.species)), old = was[side].map(num);
    if (old.every((n, i) => n === now[i]) && s.mons.every((m, i) => !m.mega || isStoneOf(factory, team[i]))) return s;
    const mons = team.map((x, i) => { const m = s.mons[old.indexOf(now[i])] || newMon(); return { ...m, mega: m.mega && isStoneOf(factory, x) }; });
    const stone = mons.find((m, i) => m.slot !== null && m.out > 0 && isStoneOf(factory, team[i]));
    if (stone && !mons.some(m => m.mega)) stone.mega = true;
    return { mons, pairs: [], names: {} };
  }) as [Side, Side];
  return { ...state, sides };
}

/** One question from the page: what this reading changes, and the position to judge. */
export function watch(factory: SetFactory, ask: WatchAsk): WatchAnswer {
  const given = ask.teams.map(t => teamFrom(factory, t)), met: [string[], string[]] = [[...(ask.met?.[0] || [])], [...(ask.met?.[1] || [])]];
  const teams = () => given.map((g, i) => (g.team.length ? g.team : guessTeam(factory, met[i]))) as [PokemonSet[], PokemonSet[]];
  let state = ask.state ? clone(ask.state) : null, out: WatchStep = { state, change: 'none', swapped: !!state?.swapped, unknown: [] };
  if (state && ask.was) out.state = state = reordered(factory, state, ask.was, teams());
  if (ask.reading) {
    const look = () => step(state, ask.reading!, { factory, script: ask.script, teams: teams(), named: ask.named, fixed: given.every(g => !g.team.length) });
    out = look();
    // A side without a team learns it from the names it hasn't met.
    const news = out.unknown.flatMap(u => {
      const side = out.swapped ? 1 - u.side : u.side;
      const name = given[side].team.length ? null : ask.named?.find(n => n.side === u.side && likeness(plain(n.name), plain(u.name)) > 0.8)?.species || speciesOfName(factory, u.name, ask.script);
      return name && !met[side].includes(name) ? [{ side, name }] : [];
    });
    if (news.length) {
      // Nearly everybody new at once, or more than a team holds: this is another match.
      const other = [0, 1].some(side => met[side].length + news.filter(n => n.side === side).length > 6) || (news.length > 2 && met.some(m => m.length));
      if (other) { state = null; for (const side of [0, 1]) if (!given[side].team.length) met[side] = []; }
      for (const n of news) met[n.side].push(n.name);
      // Whoever was known already is new to this match too.
      for (let again = look(); ; again = look()) {
        out = again;
        const more = other ? out.unknown.flatMap(u => { const name = speciesOfName(factory, u.name, ask.script); return name && !given[u.side].team.length && !met[u.side].includes(name) ? [{ side: u.side, name }] : []; }) : [];
        if (!more.length) break;
        for (const n of more) met[n.side].push(n.name);
      }
    }
  }
  for (const u of out.unknown) u.species = speciesOfName(factory, u.name, ask.script);
  state = out.state;
  const sideOf = (at: number) => (state?.swapped ? 1 - at : at), guessed = [0, 1].map(side => given[sideOf(side)].guessed) as [boolean, boolean];
  const species = [0, 1].map(side => teams()[sideOf(side)].map(s => s.species)) as [string[], string[]];
  if (!state?.turn) return { ...out, teams: species, met, boards: null, shown: null, pastes: null, guessed };
  const shown = ([0, 1] as const).map(side => teamOf(state!, teams(), side).map((s, i) => {
    const m = state!.sides[side].mons[i] || newMon();
    return { species: s.species, hp: m.hp, status: m.status, fainted: m.fainted, slot: m.slot, seen: m.seen, mega: m.mega };
  }));
  const full = ([0, 1] as const).map(side => {
    const at = sideOf(side), known = given[at].team.length ? given[at].team : guessTeam(factory, withTeammates(factory, met[at]));
    const s = { ...state!, sides: clone(state!.sides) };
    while (s.sides[side].mons.length < known.length) s.sides[side].mons.push(newMon());
    return sideBoard(s, side, known);
  });
  // The engine is told a player's own four; those not seen yet are taken to be a Mega first, then the most used.
  const own = (b: SideBoard): SideBoard => {
    const mons = b.mons.map(m => ({ ...m })), stone = (m: MonBoard) => isStoneOf(factory, m.set);
    while (mons.filter(m => m.brought).length < Math.min(4, mons.length)) {
      const open = mons.filter(m => m.brought !== true), needMega = !mons.some(m => m.brought && stone(m));
      const use = (m: MonBoard) => (factory.entriesFor(m.species)[0]?.usage || 0) + (stone(m) ? (needMega ? 1 : -1) : 0);
      open.reduce((a, m) => (use(m) > use(a) ? m : a)).brought = true;
    }
    for (const m of mons) m.brought = !!m.brought;
    return { ...b, mons };
  };
  const over = full.some(b => b.mons.filter(m => m.fainted).length >= Math.min(4, b.mons.length)) || full.some(b => !b.mons.some(m => m.slot != null));
  const board = (mine: SideBoard, opp: SideBoard): Board => ({ formatId: ask.format, sheets: 'open', leadTurn: state!.turn === 1 && state!.fromStart, turn: state!.turn, field: fieldBoard(state!), mine: own(mine), opp });
  return { ...out, teams: species, met, guessed, shown, pastes: full.map(b => exportTeam(b.mons.map(m => m.set!))) as [string, string], boards: over ? null : [board(full[0], full[1]), board(full[1], full[0])] };
}
