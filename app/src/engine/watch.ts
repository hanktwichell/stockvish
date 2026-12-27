/**
 * Watching a match on video: turns what the page reads off successive frames (web/battle-image.js) into a board, turn
 * by turn. The page sends a reading each time the battle screen shows and holds still, which is when players choose
 * their moves; `step` works out what changed since the last one.
 *
 * What the screen shows outright: who is out, HP, status, and conditions with their turns left. The spectator's
 * screen adds who has fainted and the HP of the bench, by icons whose order isn't the team sheet's, so which icon is
 * whose is worked out as Pokémon come and go.
 *
 * Between two readings the game writes what happens ("The opposing Sneasler's Attack fell!"). Those lines come with the
 * next reading (`Said`, read by battle-text.ts) and tell what the screen of choice doesn't: stat changes, items used up,
 * moves and abilities, who is taunted. Lines can be missed (the video was moved, a camera cut), so Intimidate and the
 * Mega Evolution nobody saw are still filled in.
 */
import { toID, type PokemonSet } from '../ps.ts';
import { exportTeam, importTeam, type SetFactory } from '../data/sets.ts';
import { sightsOf, UPSET } from './watch-hits.ts';
import type { Sight } from './spread-evidence.ts';
import { storyOf, type Before, type Did, type Story, type Told } from './watch-story.ts';
import { amend, asCorrected, correct, missing, stillWrong, tickMisread, timersAsCorrected, withGiven, type Fix, type Kept } from './watch-fix.ts';
import { likeness, plain, speciesNames, speciesOfName } from '../data/team-image.ts';
import { completeSet } from './worlds.ts';
import { abilitiesOf, readLines, type Happened, type Named as Nameable, type Said, type Stat } from './battle-text.ts';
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

/** What only lasts while a Pokémon stays in. Numbers: turns left, or Perish Song's count. */
interface Effects { boosts: Partial<Record<Stat, number>>; last?: string; /** It used two different moves, so it isn't held to one. */ varied?: boolean; protect?: boolean; taunt?: number; encore?: { move: string; turns: number }; disable?: { move: string; turns: number }; perish?: number; substitute?: boolean; seeded?: boolean; confused?: boolean; drowsy?: boolean; salted?: boolean; /** Its Attack was seen to change before the first turn. */ told?: boolean }
/** What has been seen of its set, which stays true all match. */
interface Shown { moves: string[]; item?: string; ability?: string; /** Not a Choice item. */ free?: boolean; /** Seen to Mega Evolve. */ mega?: boolean }
export interface Mon { hp: number; status: StatusID; fainted: boolean; seen: boolean; slot: 0 | 1 | null; /** Turns it has been out in a row before this one. */ out: number; mega: boolean; /** Nobody read that it Mega Evolved: it holds the stone and has been out for a while. */ presumed?: boolean; /** A turn it was in went by without being read, so it may have Mega Evolved unseen. */ blind: boolean; /** Its item is used up or knocked off. */ gone: boolean; fx: Effects; known: Shown; /** The viewer's correction, and what was read instead. */ fix?: Kept; /** The viewer said it hasn't Mega Evolved. */ plain?: boolean; /** Its HP is only as near as a bar shows. */ rough?: boolean; /** At the start of the turn that led here. */ was?: Before }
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
  /** What was written before the first turn was read, so an Intimidate there would have been too. */
  opening?: boolean;
  /** What was written in the turn that led here, and since. */
  told?: Told[];
  next?: Told[];
  /** Weather, Tailwind and the like at the start of that turn. */
  timersWas?: WatchState['timers'];
  /** Turns for which the speeds can't be told: Trick Room or Tailwind was used, and the screen doesn't show it. */
  astray?: number;
  /** A move of this game swapped abilities, items or the like, which nothing on the screen shows. */
  upset?: boolean;
  /** Conditions the viewer has corrected, for as long as they are read the same way; `as` null: there is no such thing. */
  misread?: { read: WatchState['timers'][number]; as: WatchState['timers'][number] | null }[];
  /** What the viewer said was done in the turn that starts here, and in the one that led here. */
  given?: Did[];
  did?: Did[];
  /** The two players' names as read, to know them again in "X won the battle!". */
  trainers?: [string?, string?];
  /** The game has ended since: by what was read, or because the viewer said so. */
  over?: 'read' | 'viewer';
  /** This is how it ended, with the last turn's messages in it. */
  done?: boolean;
}
/** How a game ended. `won` null: over, but nothing says for whom. */
export interface End { won: 0 | 1 | null; how: 'faints' | 'forfeit' | 'message' | 'viewer' | null; /** Pokémon each side has left. */ left: [number, number]; /** How the loser's last one went. */ last?: string }
/** The page asks whether the game has ended. `won`: the viewer says who won. `force`: it has, since the next one is on. */
export interface Ending { won?: 0 | 1; force?: boolean }
export type WatchChange = 'none' | 'same' | 'conditions' | 'replacing' | 'turn' | 'game' | 'end';
export interface WatchStep {
  state: WatchState | null;
  change: WatchChange;
  /** Names that fit nobody on the given team (a nickname, or another team). */
  /** Which way round this reading took the teams. */
  swapped: boolean;
  /** How many lines the game wrote were understood since `state` was taken. */
  heard?: number;
  unknown: { slot: number; side: 0 | 1; name: string; /** Which Pokémon it is, if it's one at all. */ species?: string | null }[];
}

const newMon = (): Mon => ({ hp: 100, status: '', fainted: false, seen: false, slot: null, out: 0, mega: false, blind: false, gone: false, fx: { boosts: {} }, known: { moves: [] } });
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
  const a = toID(set.ability);
  if (STEADY.has(a) || toID(set.item) === 'clearamulet') return;
  if (a === 'guarddog' || a === 'contrary' || a === 'defiant') return raise(m, 'atk', 1);
  raise(m, 'atk', -1);
  if (a === 'competitive') raise(m, 'spa', 2);
}
/** How a Pokémon stands at the start of a turn, for what is worked out about it. */
const standing = ({ hp, status, fainted, slot, mega, gone, rough, fx }: Mon): Before => ({ hp, status, fainted, slot, mega, ...(Object.keys(fx.boosts).length ? { boosts: { ...fx.boosts } } : {}), ...(gone ? { gone } : {}), ...(fx.substitute ? { substitute: true } : {}), ...(fx.seeded || fx.salted || fx.perish !== undefined ? { ails: true } : {}), ...(rough ? { rough } : {}) });
/** The first turn as it really starts: with the leads' Intimidate, where nobody read about it. */
function scared(state: WatchState, teamAt: (side: 0 | 1) => PokemonSet[]): WatchState {
  const s = clone(state);
  for (const side of [0, 1] as const) s.sides[side].mons.forEach((m, i) => {
    if (m.slot === null || toID(teamAt(side)[i].ability) !== 'intimidate') return;
    s.sides[1 - side].mons.forEach((x, k) => { if (x.slot !== null && !x.fx.told) intimidate(x, teamAt((1 - side) as 0 | 1)[k]); });
  });
  return s;
}
const raise = (m: Mon, stat: Stat, n: number) => { m.fx.boosts[stat] = Math.max(-6, Math.min(6, (m.fx.boosts[stat] || 0) + n)); if (!m.fx.boosts[stat]) delete m.fx.boosts[stat]; };

// ---- what the game wrote ----

/** Moves that use another one, so what comes next isn't one of its own. */
const CALLERS = new Set(['metronome', 'copycat', 'sleeptalk', 'naturepower', 'mefirst']);
/** Not Protect itself, but Protect after them is as likely to fail. */
const GUARDS = new Set(['wideguard', 'quickguard']);
/** How many moves have to be read in a turn to take it that nothing big was missed. */
const COVERED = 2;

/** The lines, in order, put into the state. `out`: who was on the field before them. */
function tell(state: WatchState, lines: Happened[], out: Set<Mon>, factory: SetFactory, teamAt: (side: 0 | 1) => PokemonSet[]) {
  const acted = new Set<Mon>();
  const at = (w?: { side: 0 | 1; i: number }) => (w ? state.sides[w.side].mons[w.i] : undefined);
  let actor: Mon | null = null;
  for (const h of lines) {
    let m = at(h.who), side = h.who?.side;
    if (h.unsure && h.who && (h.kind === 'in' || h.kind === 'out')) {
      // "X sent out Incineroar!" with one on both teams: whichever isn't out already, if that settles it.
      const species = teamAt(h.who.side)[h.who.i].species, both = ([0, 1] as const).map(k => state.sides[k].mons[teamAt(k).findIndex(t => t.species === species)]).filter(Boolean);
      // At the start of a game that's the leads, who are all out when this is read.
      const leads = h.kind === 'in' && state.turn === 1 && state.fromStart && !state.replacing, fit = both.filter(x => (leads ? x.slot !== null : out.has(x) === (h.kind === 'out')));
      m = fit.length === 1 ? fit[0] : undefined;
      side = m && (state.sides[0].mons.includes(m) ? 0 : 1);
    }
    const other = at(h.other), stock = m && side !== undefined ? teamAt(side)[state.sides[side].mons.indexOf(m)] : undefined;
    switch (h.kind) {
      case 'in': if (m && side !== undefined && h.trainer) (state.trainers ||= [])[side] = h.trainer;
        if (m) { m.fx = { boosts: {} }; m.out = 0; out.add(m); acted.delete(m); } break;
      case 'out': if (m) { m.fx = { boosts: {} }; out.delete(m); } break;
      case 'move': {
        if (!m || !h.move) break;
        const called = CALLERS.has(m.fx.last || '') && actor === m;
        if (!called && !m.known.moves.includes(h.move) && m.known.moves.length < 4) m.known.moves.push(h.move);
        if (m.fx.last && m.fx.last !== h.move && !called) m.fx.varied = true;
        if (m.fx.varied) m.known.free = true;
        m.fx.last = h.move; m.fx.protect = GUARDS.has(h.move) || !!factory.dex.moves.get(h.move).stallingMove;
        acted.add(m); actor = m;
        break;
      }
      case 'faint': if (m && m.slot === null) Object.assign(m, { fainted: true, hp: 0, status: '' }); break;
      case 'fail': if (actor) actor.fx.protect = false; break;
      case 'protect': if (m) m.fx.protect = true; break;
      case 'boost': case 'maxatk': {
        if (!m) break;
        if (h.kind === 'maxatk') m.fx.boosts.atk = 6;
        else for (const s of h.stats || []) raise(m, s, h.n || 0);
        if (h.item) { m.known.item = h.item; m.gone = true; }
        break;
      }
      case 'clear': if (m) m.fx.boosts = {}; break;
      case 'clearall': for (const x of out) x.fx.boosts = {}; break;
      case 'copy': if (m && other) m.fx.boosts = { ...other.fx.boosts }; break;
      case 'invert': if (m) for (const [s, n] of Object.entries(m.fx.boosts)) m.fx.boosts[s as Stat] = -n!; break;
      case 'item': case 'itemof': {
        const x = h.kind === 'itemof' ? other : m;
        if (!x || !h.item) break;
        if (!x.gone || x.known.item === undefined) x.known.item = h.item;
        if (h.uses) x.gone = true;
        if (h.item === 'whiteherb' && h.uses) for (const s of Object.keys(x.fx.boosts) as Stat[]) if (x.fx.boosts[s]! < 0) delete x.fx.boosts[s];
        break;
      }
      case 'steal': if (other && h.item) { other.known.item = h.item; other.gone = true; } break;
      case 'mega': {
        if (!m || side === undefined) break;
        if (!megasOf(factory, stock!.species).length) break;
        for (const x of state.sides[side].mons) { x.mega = x === m; delete x.presumed; }
        m.known.mega = true;
        if (h.item && factory.dex.items.get(h.item).megaStone) m.known.item = h.item;
        break;
      }
      case 'ability': {
        if (!m || side === undefined || !h.ability) break;
        const can = abilitiesOf(factory, stock!.species);
        if (can.own.includes(h.ability)) m.known.ability = h.ability;
        else if (can.mega[h.ability]) { for (const x of state.sides[side].mons) { x.mega = x === m; delete x.presumed; } m.known.item = can.mega[h.ability]; }
        break;
      }
      case 'on': case 'off': {
        if (!m) break;
        const on = h.kind === 'on', turns = acted.has(m) ? 3 : 2;
        if (h.effect === 'taunt') m.fx.taunt = on ? turns : 0;
        if (h.effect === 'encore') { if (!on) delete m.fx.encore; else if (m.fx.last) m.fx.encore = { move: m.fx.last, turns }; }
        if (h.effect === 'disable') { const move = h.move || m.fx.last; if (!on) delete m.fx.disable; else if (move) m.fx.disable = { move, turns }; }
        if (h.effect === 'substitute') { m.fx.substitute = on; }
        if (h.effect === 'leechseed') m.fx.seeded = on;
        if (h.effect === 'saltcure') m.fx.salted = on;
        if (h.effect === 'confusion') m.fx.confused = on;
        if (h.effect === 'yawn') m.fx.drowsy = on;
        break;
      }
      case 'perish': if (m && h.n) m.fx.perish = h.n; break;
      case 'perishall': for (const x of out) x.fx.perish ??= 3; break;
    }
  }
}
/** A line as the turn's story keeps it, if it tells anything there. */
function retold(h: Happened, teamAt: (side: 0 | 1) => PokemonSet[]): Told[] {
  // Which of two Pokémon with one name came or went isn't known.
  if (h.unsure && (h.kind === 'in' || h.kind === 'out')) return [];
  const ref = (w?: Happened['who']) => (w ? { side: w.side, species: teamAt(w.side)[w.i].species } : undefined);
  const residual = (h.kind === 'item' && h.item === 'lifeorb') || (h.kind === 'itemof' && h.item === 'rockyhelmet') || h.kind === 'perish' || (h.kind === 'on' && (h.effect === 'leechseed' || h.effect === 'saltcure'));
  const kind = residual ? 'hurt' : h.kind;
  if (!STORY.has(kind) && !ASIDE.has(kind)) return [];
  return [JSON.parse(JSON.stringify({ kind, who: ref(h.who), other: ref(h.other), move: h.move, n: h.n, stats: h.stats, why: h.why, effect: h.effect, item: h.item, uses: h.uses }))];
}
const STORY = new Set(['move', 'in', 'out', 'faint', 'mega', 'fail', 'boost', 'on', 'protect', 'crit', 'miss', 'hit', 'cant', 'hurt']);
/** Not worth telling, but a hit can't be worked out without them (watch-hits.ts). */
const ASIDE = new Set(['item', 'itemof', 'steal', 'gets', 'clear', 'clearall', 'copy', 'invert', 'maxatk']);
/** With the same Pokémon on both teams, "X sent out Rillaboom!" is told apart by the player's name, once that has been seen with another. */
function byPlayer(lines: Happened[], state: WatchState, names: string[][]): Happened[] {
  if (!lines.some(h => h.unsure && h.trainer && h.who)) return lines;
  const known = [...(state.trainers || [])], team = (side: number) => names[state.swapped ? 1 - side : side];
  for (const h of lines) if (h.kind === 'in' && h.who && !h.unsure && h.trainer) known[h.who.side] = h.trainer;
  return lines.map(h => {
    if (!h.unsure || !h.trainer || !h.who) return h;
    // One name is enough: whoever it isn't is the other.
    const like = [0, 1].map(side => (known[side] ? likeness(plain(h.trainer!), plain(known[side]!)) : 1 - likeness(plain(h.trainer!), plain(known[1 - side] || h.trainer!)))), side = like[1] > like[0] ? 1 : 0;
    const i = team(side).indexOf(team(h.who.side)[h.who.i]);
    if (Math.abs(like[0] - like[1]) < 0.4 || i < 0) return h;
    const { unsure: _, ...rest } = h;
    return { ...rest, who: { side, i } };
  });
}
/** Whether the turn's lines tell of a Trick Room or a Tailwind that the screen after it says nothing about. */
function unshown(state: WatchState, last: WatchState): boolean {
  const told = state.told || [], done = (id: string) => told.filter((t, i) => t.kind === 'move' && t.move === id && t.who && told[i + 1]?.kind !== 'fail');
  const room = (s: WatchState) => s.timers.some(t => t.key === 'trickRoom'), turned = done('trickroom').length % 2 === 1;
  return (turned && room(state) === room(last)) || done('tailwind').some(t => !state.timers.some(x => x.key === 'tailwind' && x.side === t.who!.side));
}
/** A turn goes by for what lasts a few of them. */
function tick(m: Mon) {
  const f = m.fx;
  f.protect = false; f.drowsy = false;
  if (f.taunt) f.taunt--;
  if (f.encore && --f.encore.turns < 1) delete f.encore;
  if (f.disable && --f.disable.turns < 1) delete f.disable;
  if (f.perish) f.perish--;
}

/** A name on one side of the screen that the viewer has explained: a nickname, or one the reader can't make out. */
export interface Named { side: 0 | 1; name: string; species: string }
export interface WatchTeams { factory: SetFactory; script: string; named?: Named[]; /** What the game wrote since `state` was taken. */ said?: Said[]; /** Which of the two teams are real sheets, not guesses. */ sheets?: [boolean, boolean]; /** The teams are what each side has shown, so they can't be the wrong way round. */ fixed?: boolean; /** The two teams as given, the first being the left side's unless `state.swapped`. */ teams: [PokemonSet[], PokemonSet[]] }

/** The team shown on a side of the screen. */
export const teamOf = (state: Pick<WatchState, 'swapped'>, teams: [PokemonSet[], PokemonSet[]], side: 0 | 1) => teams[state.swapped ? 1 - side : side];

/** The next state after a reading of the battle screen. `state` null: nothing seen yet. */
export function step(before: WatchState | null, r: Reading, { factory, script, teams, named = [], said = [], sheets, fixed }: WatchTeams): WatchStep {
  const slots = r.slots.slice(0, 4), shown = [slots.slice(0, 2), slots.slice(2, 4)];
  if (!shown[0].some(Boolean) || !shown[1].some(Boolean)) return { state: before, change: 'none', swapped: !!before?.swapped, unknown: [] };
  const names = teams.map(t => t.map(s => s.species)) as [string[], string[]];
  const explained = (side: number, name: string) => named.find(n => n.side === side && likeness(plain(n.name), plain(name)) > 0.8)?.species;
  const who = (side: 0 | 1, name: string, s: Side, team: string[]) => {
    const told = explained(side, name), i = told ? team.indexOf(told) : -1;
    return told ? { i, score: i < 0 ? 0 : 1 } : whose(factory, script, name, s, team);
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
  const unknown: WatchStep['unknown'] = [], now: { side: 0 | 1; slot: 0 | 1; i: number; hp: number; status: StatusID; /** As read, where that was corrected. */ raw: { hp: number; status: StatusID }; rough: boolean }[] = [];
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
    const raw = { hp, status: (x.status || '') as StatusID }, { hp: hpNow, status } = asCorrected(s.mons[i], { ...raw, fainted: false });
    now.push({ side, slot: (k & 1) as 0 | 1, i, hp: hpNow, status, raw, rough: own || !(x.number || '').replace(/\D/g, '').includes(String(hp)) });
  });
  if (unknown.length || now.length < slots.filter(Boolean).length) return { state: before, change: 'none', swapped, unknown };

  const timers = timersAsCorrected(state, (r.conditions || []).map(readCondition).filter(t => !!t));
  const icons = [0, 1].map(side => r.icons?.[side] || null), faintedIcons = icons.flat().filter(i => i?.fainted).length;
  const lineup = (s: WatchState) => JSON.stringify(s.sides.map(x => x.mons.map(m => m.slot)));
  const last = clone(state);

  // A new game: everybody out is unhurt, nobody has fainted, and that wasn't so before.
  const fresh = now.every(n => n.raw.hp === 100) && !faintedIcons && !timers.some(t => t.left < 3);
  const was = now.map(n => state.sides[n.side].mons[n.i]);
  // After the end of a game a fresh screen is the next one; where the viewer said it was over, any other screen is.
  const still = now.length === state.sides.flatMap(s => s.mons).filter(m => m.slot !== null).length && now.every((n, k) => was[k].slot === n.slot && Math.abs(was[k].hp - n.hp) <= 1);
  const isNew = !state.turn || was.some(m => m.fainted) || (!!state.over && fresh && !still) || (state.over === 'viewer' && !still)
    || (fresh && (state.sides.some(s => s.mons.some(m => m.fainted)) || was.filter(m => m.seen && m.hp < 60).length > 1));
  const isSheet = (side: 0 | 1) => sheets?.[state.swapped ? 1 - side : side] ?? true;
  delete state.over; delete state.done;
  // What was written since the last reading. A new game starts after the last move of the old one.
  const mons = nameables(factory, script, state, teamAt, isSheet, named);
  // Plays the viewer has filled in go before what was read of them.
  const hand = (isNew ? [] : before?.replacing ? state.did : state.given) || [], at = (d: Did) => names[state.swapped ? 1 - d.side : d.side].indexOf(d.species);
  const lines = amend(byPlayer(readLines(factory, script, said, mons), state, names), hand, at), moved = lines.some(h => h.kind === 'move');
  const cut = isNew ? lines.reduce((at, h, i) => (h.kind === 'move' || h.kind === 'faint' ? i + 1 : at), 0) : 0;
  if (cut) tell(state, lines.slice(0, cut), new Set(), factory, teamAt);
  if (isNew) {
    for (const n of now) Object.assign(n, n.raw);
    delete state.misread; delete state.given; delete state.did;
    const sides = state.sides.map(s => ({ ...newSide(s.mons.length), mons: s.mons.map(m => ({ ...newMon(), known: m.known })), names: s.names })) as [Side, Side];
    state = { ...state, turn: 1, sides, timers: [], replacing: false, fromStart: fresh && now.length === 4 };
  }

  const entered: { side: 0 | 1; i: number }[] = [];
  for (const side of [0, 1] as const) {
    const s = state.sides[side], here = now.filter(n => n.side === side), gone: number[] = [];
    s.mons.forEach((m, i) => {
      const n = here.find(x => x.i === i);
      if (n) {
        if (m.slot === null) { m.out = 0; m.blind = false; entered.push({ side, i }); }
        Object.assign(m, { slot: n.slot, hp: n.hp, status: n.status, seen: true, fainted: false });
        if (n.rough) m.rough = true; else delete m.rough;
      } else if (m.slot !== null) { m.slot = null; gone.push(i); }
    });
    // Whoever came in and fainted before anyone chose again was never on a screen, so its icon would pass for somebody else's.
    for (const h of lines.slice(cut)) { const m = h.kind === 'faint' && h.who?.side === side ? s.mons[h.who.i] : undefined; if (m && m.slot === null) Object.assign(m, { fainted: true, hp: 0, seen: true, status: '' }); }
    const edge = icons[side];
    if (edge && edge.filter(i => i.active).length === here.length) {
      const pair = { icons: edge.flatMap((x, i) => (x.active ? [i] : [])), mons: here.map(n => n.i) };
      if (!s.pairs.some(p => String([p.icons, [...p.mons].sort()]) === String([pair.icons, [...pair.mons].sort()]))) s.pairs.push(pair);
      // Whose icon is whose goes by what was read, right or wrong.
      const who = matchIcons({ ...s, mons: s.mons.map(m => (m.fix ? { ...m, ...m.fix.read } : m)) }, edge);
      edge.forEach((x, i) => {
        const m = s.mons[who[i]];
        if (!m || x.active || (!x.fainted && x.hp == null && !m.seen) || stillWrong(m, x)) return;
        if (x.fainted) Object.assign(m, { fainted: true, hp: 0, seen: true, status: '' });
        else if (x.hp != null) {
          // The small bar only tells roughly, so what the big one said stands unless they differ.
          if (!m.seen || Math.abs(m.hp - x.hp * 100) > 10) { m.hp = Math.max(1, Math.round(x.hp * 100)); m.rough = true; }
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
  const same = !isNew && !ticked && !moved && lineup(state) === lineup(last) && state.sides.every((s, k) => s.mons.every((m, i) => Math.abs(m.hp - last.sides[k].mons[i].hp) <= 1 && m.status === last.sides[k].mons[i].status && m.fainted === last.sides[k].mons[i].fainted));
  const apply = () => {
    for (const t of timers) state.timers = [...state.timers.filter(o => !(o.key === t.key && o.side === t.side)), t];
  };
  const passes = !isNew && !same && !last.replacing;
  if (passes) lines.push(...missing(lines, state.next || [], hand, at));
  // Who was on the field while it was written; for a new game, the leads.
  const start = isNew ? state : last, tale = lines.slice(cut).flatMap(h => retold(h, side => teamAt(side))), here = new Set(([0, 1] as const).flatMap(side => state.sides[side].mons.filter((_, i) => start.sides[side].mons[i].slot !== null)));
  const rest = lines.slice(cut), heard = rest.filter(h => h.kind !== 'none').length, away = () => { for (const s of state.sides) for (const m of s.mons) if (m.slot === null) m.fx = { boosts: {} }; };
  if (same) {
    if (tale.length) { if (state.replacing) state.told = [...(state.told || []), ...tale]; else state.next = [...(state.next || []), ...tale]; }
    const all = () => JSON.stringify([state.timers.map(t => [t.key, t.side, t.what, t.left]).sort(), state.sides]), old = all();
    apply(); tell(state, rest, here, factory, teamAt); away();
    return { state, change: all() === old ? 'same' : 'conditions', swapped, unknown, heard };
  }

  const moves = rest.filter(h => h.kind === 'move').length;
  if (isNew) { state.told = []; state.next = []; }
  else state.told = passes ? [...(state.next || []), ...tale] : [...(state.told || []), ...tale];
  if (passes) {
    state.turn++;
    state.next = [];
    if (state.given) state.did = state.given; else delete state.did;
    delete state.given;
    tickMisread(state);
    state.timersWas = last.timers;
    const start = last.turn === 1 && last.fromStart ? scared(last, teamAt) : last;
    state.sides.forEach((s, k) => s.mons.forEach((m, i) => { m.was = standing(start.sides[k].mons[i]); }));
    for (const s of state.sides) s.mons.forEach(m => { if (m.slot !== null) m.out++; tick(m); });
    for (const m of here) if (moves < COVERED) m.blind = true;
    for (const d of hand) { const m = state.sides[d.side].mons[at(d)]; if (m && d.kind !== 'unknown') Object.assign(m, { blind: false, ...(d.mega ? {} : { plain: true }) }); }
    for (const e of entered) state.sides[e.side].mons[e.i].out = 0;
    state.timers = state.timers.map(t => ({ ...t, left: t.left - 1 })).filter(t => t.left > 0);
    if (state.astray && state.astray > 1) state.astray--; else delete state.astray;
  }
  apply();
  if (passes && unshown(state, last)) state.astray = 6;
  if (isNew) { delete state.astray; delete state.upset; }
  if (tale.some(t => t.kind === 'move' && UPSET.has(t.move || ''))) state.upset = true;

  const changed = (side: 0 | 1, i: number) => rest.some(h => h.kind === 'boost' && h.stats?.includes('atk') && h.who?.side === side && h.who.i === i);
  if (!isNew) {
    // Intimidate nobody read about, on whoever stayed in to see it. The leads' own is left for the engine to play out on turn 1.
    const stayed = (side: 0 | 1, i: number) => state.sides[side].mons[i].slot !== null && !entered.some(e => e.side === side && e.i === i);
    const leads = last.turn === 1 && last.fromStart ? ([0, 1] as const).flatMap(side => last.sides[side].mons.flatMap((m, i) => (m.slot !== null ? [{ side, i, lead: true }] : []))) : [];
    for (const e of [...leads, ...entered.map(e => ({ ...e, lead: false }))]) {
      // A Mega has its own ability: Salamence's isn't Intimidate any more.
      const set = teamAt(e.side)[e.i], before = last.sides[e.side].mons[e.i], forme = before.mega && !before.presumed && Object.values((factory.dex.items.get(set.item || '').megaStone || {}) as Record<string, string>)[0];
      if (toID(forme ? factory.dex.species.get(forme).abilities['0'] : set.ability) !== 'intimidate') continue;
      const other = (1 - e.side) as 0 | 1, told = (i: number) => (e.lead ? !!state.sides[other].mons[i].fx.told : changed(other, i));
      // Only a guess that it has Intimidate, and the turn was read without a word of it: then it doesn't.
      const quiet = !state.sides[other].mons.some((_, i) => told(i)) && !rest.some(h => h.kind === 'ability' && h.ability === 'intimidate' && h.who?.side === e.side);
      if (!isSheet(e.side) && quiet && state.sides[e.side].mons[e.i].known.ability !== 'intimidate' && (e.lead ? state.opening : moves >= COVERED)) continue;
      state.sides[other].mons.forEach((m, i) => { if (stayed(other, i) && !told(i)) intimidate(m, teamAt(other)[i]); });
    }
  }
  tell(state, rest, here, factory, teamAt);
  away();
  for (const side of [0, 1] as const) {
    const s = state.sides[side], team = teamAt(side);
    if (isNew) s.mons.forEach((m, i) => { if (changed(side, i)) m.fx.told = true; }); else for (const m of s.mons) delete m.fx.told;
    // A Pokémon holding its Mega Stone has nearly always used it by its second turn out; where the turn was read without a
    // word of it, a turn later. One team, one Mega.
    if (!s.mons.some(m => m.mega)) {
      const i = s.mons.findIndex((m, k) => m.slot !== null && !m.gone && !m.plain && isStoneOf(factory, team[k]) && ((m.out > 0 && (m.blind || m.out > 1)) || (isNew && !state.fromStart)));
      if (i >= 0) Object.assign(s.mons[i], { mega: true, presumed: true });
    }
  }
  if (isNew) state.opening = rest.some(h => h.kind !== 'none');

  // One side a Pokémon short with somebody left to send in: they're choosing who, and the turn starts after.
  state.replacing = !isNew && ([0, 1] as const).some(side => {
    const s = state.sides[side], out = s.mons.filter(m => m.slot !== null).length, down = s.mons.filter(m => m.fainted).length;
    return out < 2 && Math.min(4, s.mons.length) - down > out;
  });
  return { state, change: isNew ? 'game' : state.replacing ? 'replacing' : 'turn', swapped, unknown, heard };
}

const nameables = (factory: SetFactory, script: string, state: WatchState, teamAt: (side: 0 | 1) => PokemonSet[], isSheet: (side: 0 | 1) => boolean, named: Named[]) => ([0, 1] as const).flatMap(side => teamAt(side).map((set, i): Nameable => ({
  side, i, species: set.species, moves: isSheet(side) ? set.moves.map(toID) : undefined,
  names: [...new Set([...speciesNames(factory, set.species, script), ...Object.keys(state.sides[side].names).filter(n => state.sides[side].names[n] === i), ...named.filter(n => n.side === side && n.species === set.species).map(n => plain(n.name))])],
})));

/** Players bring four. */
const BRING = 4;
/**
 * How the game stands after its last turn, which no screen of choice follows: what was written is all there is. Null
 * if nothing says that it's over.
 */
export function finish(before: WatchState, { factory, script, teams, named = [], said = [], sheets }: WatchTeams, ending: Ending): { state: WatchState; end: End; heard: number } | null {
  if (!before.turn || before.done) return null;
  const state = clone(before), teamAt = (side: 0 | 1) => teamOf(state, teams, side), isSheet = (side: 0 | 1) => sheets?.[state.swapped ? 1 - side : side] ?? true;
  const at = (d: Did) => teamAt(d.side).findIndex(s => s.species === d.species), hand = (before.replacing ? state.did : state.given) || [];
  let lines = amend(byPlayer(readLines(factory, script, said, nameables(factory, script, state, teamAt, isSheet, named)), state, [0, 1].map(k => teamAt((state.swapped ? 1 - k : k) as 0 | 1).map(s => s.species))), hand, at);
  // Who comes in once it's decided, or after the last faint or move, is the next game's.
  const down = state.sides.map(s => new Set(s.mons.flatMap((m, i) => (m.fainted ? [i] : []))));
  let decided = false, cut = lines.findIndex(h => {
    if (h.kind === 'faint' && h.who) decided ||= down[h.who.side].add(h.who.i).size >= BRING;
    return (decided ||= h.kind === 'end') && h.kind === 'in';
  });
  if (cut < 0) cut = ending.force ? lines.reduce((a, h, i) => (h.kind === 'move' || h.kind === 'faint' || h.kind === 'end' ? i + 1 : a), 0) : lines.length;
  lines = lines.slice(0, cut);
  const here = new Set(state.sides.flatMap(s => s.mons.filter(m => m.slot !== null))), heard = lines.filter(h => h.kind !== 'none').length;
  if (!before.replacing) lines.push(...missing(lines, state.next || [], hand, at));
  const tale = lines.flatMap(h => retold(h, teamAt));
  if (before.replacing) state.told = [...(state.told || []), ...tale];
  else {
    state.told = [...(state.next || []), ...tale];
    if (state.given) state.did = state.given; else delete state.did;
    delete state.given;
    state.timersWas = state.timers;
    state.turn++;
    for (const s of state.sides) for (const m of s.mons) m.was = standing(m);
  }
  state.next = [];
  tell(state, lines, here, factory, teamAt);
  for (const h of lines) {
    const m = h.who && state.sides[h.who.side].mons[h.who.i];
    // A name both have, without “The opposing”, is the left side's.
    if (!m) continue;
    if (h.kind === 'in' && !h.unsure) m.seen = true;
    if (h.kind === 'faint') Object.assign(m, { fainted: true, seen: true, hp: 0, status: '', slot: null });
  }
  const left = state.sides.map((s, side) => Math.max(0, (isSheet(side as 0 | 1) ? Math.min(BRING, s.mons.length) : BRING) - s.mons.filter(m => m.fainted).length)) as [number, number];
  const word = lines.find(h => h.kind === 'end'), called = word?.trainer ? [0, 1].map(side => likeness(word.trainer!, state.trainers?.[side] || '')) : [0, 0];
  const winner = Math.abs(called[0] - called[1]) > 0.3 && Math.max(...called) > 0.7 ? (called[0] > called[1] ? 0 : 1) : null;
  // Both at once: the game has a rule for that, but it takes knowing which of them went first.
  const faints = !left[0] !== !left[1] ? (left[0] ? 0 : 1) : null, won = ending.won ?? faints ?? winner;
  if (ending.won === undefined && !ending.force && left[0] && left[1] && !word) return null;
  const how = won !== null && won === faints ? 'faints' : word?.why === 'forfeit' ? 'forfeit' : ending.won !== undefined ? 'viewer' : won !== null ? 'message' : !left[0] && !left[1] ? 'faints' : null;
  Object.assign(state, { replacing: false, done: true, over: ending.won !== undefined ? 'viewer' : 'read' });
  return { state, end: { won, how, left }, heard };
}

/** The stones a Pokémon can hold to Mega Evolve. */
function megasOf(factory: SetFactory, species: string): string[] {
  return (factory.dex.species.get(species).otherFormes || []).map((f: string) => factory.dex.species.get(f)).filter((x: any) => x.isMega && x.requiredItem).map((x: any) => toID(x.requiredItem));
}
function maxHp(factory: SetFactory, set: PokemonSet): number {
  return factory.dex.species.get(set.species).baseStats.hp + 75 + (set.evs?.hp || 0);
}
function isStoneOf(factory: SetFactory, set: PokemonSet | undefined): boolean {
  const it = set?.item ? factory.dex.items.get(set.item) : null, stone = it?.megaStone as Record<string, string> | undefined;
  return !!stone && Object.keys(stone).some(s => toID(factory.dex.species.get(s).baseSpecies) === toID(factory.dex.species.get(set!.species).baseSpecies));
}

/** One side of the state as the app's board has it. Unseen Pokémon stay open until four have been out. */
export function sideBoard(factory: SetFactory, state: WatchState, side: 0 | 1, team: PokemonSet[]): SideBoard {
  const s = state.sides[side], seen = s.mons.filter(m => m.seen).length;
  const timer = (key: Timer) => state.timers.find(t => t.key === key && t.side === side)?.left || 0;
  // The engine plays out what the leads do on coming in, so what was read of that waits for turn 2.
  const start = state.turn === 1 && state.fromStart;
  const lasting = (m: Mon, set: PokemonSet): Partial<MonBoard> => {
    const f = m.fx, move = (id: string) => factory.dex.moves.get(id).name;
    if (start) return { boosts: {} };
    return {
      boosts: { ...f.boosts },
      ...(f.protect ? { protectedLastTurn: true } : {}), ...(f.taunt ? { taunted: f.taunt } : {}), ...(f.encore ? { encore: { move: move(f.encore.move), turns: f.encore.turns } } : {}),
      ...(f.disable ? { disabled: { move: move(f.disable.move), turns: f.disable.turns } } : {}), ...(f.perish ? { perishCount: f.perish } : {}), ...(f.substitute ? { substituteHp: 25 } : {}),
      ...(f.seeded ? { leechSeeded: true } : {}), ...(f.confused ? { confused: true } : {}), ...(f.drowsy ? { drowsy: true } : {}), ...(f.salted ? { saltCured: true } : {}),
      ...(f.last && !f.varied && !m.gone && /^choice/i.test(set.item || '') ? { lockedMove: move(f.last) } : {}),
    };
  };
  const mons: MonBoard[] = s.mons.map((m, i) => ({
    species: team[i].species, set: team[i], hp: m.hp, status: m.status, fainted: m.fainted, slot: m.slot, mega: m.mega && isStoneOf(factory, team[i]),
    brought: m.seen ? true : seen >= 4 ? false : undefined, notFirstTurn: m.slot !== null && m.out > 0,
    ...(m.gone ? { itemConsumed: true } : {}), ...(m.known.moves.includes('revivalblessing') ? { revivalUsed: true } : {}), ...(m.slot === null ? {} : lasting(m, team[i])),
  }));
  return { mons, tailwind: timer('tailwind'), reflect: timer('reflect'), lightScreen: timer('lightScreen'), auroraVeil: timer('auroraVeil') };
}
export function fieldBoard(state: WatchState): FieldBoard {
  const t = (key: Timer) => state.timers.find(x => x.key === key);
  return { weather: t('weather')?.what || '', weatherTurns: t('weather')?.left || 5, terrain: t('terrain')?.what || '', terrainTurns: t('terrain')?.left || 5, trickRoom: t('trickRoom')?.left || 0, gravity: t('gravity')?.left || 0 };
}

// ---- for the page ----

/** A team as typed or read: a Showdown paste, or on closed sheets just names, whose sets are then the likeliest ones. */
export function teamFrom(factory: SetFactory, text: string, shown: (species: string) => Shown | undefined = () => undefined): { team: PokemonSet[]; guessed: boolean } {
  if (!text.trim()) return { team: [], guessed: true };
  if (/^\s*-\s*\S/m.test(text)) return { team: importTeam(text).filter(s => factory.dex.species.get(s.species).exists).map(s => completeSet(s, factory)), guessed: false };
  const names = text.split(/[\n,;/]+/).map(t => t.replace(/\s*@.*$/, '').trim()).filter(Boolean).map(t => {
    const sp = factory.dex.species.get(t);
    return sp.exists ? sp.name : ['eng', 'jpn', 'kor', 'chi_tra', 'chi_sim'].map(s => speciesOfName(factory, t, s)).find(Boolean);
  });
  return { team: guessTeam(factory, [...new Set(names.filter(n => !!n))] as string[], shown), guessed: true };
}
/** The likeliest sets, with what each Pokémon has shown. */
function guessTeam(factory: SetFactory, names: string[], shown: (species: string) => Shown | undefined): PokemonSet[] {
  // One seen to Mega Evolve holds a stone: the one most use, where there are two.
  const stoneFor = (n: string) => { const all = megasOf(factory, n); return factory.entriesFor(n).map(e => toID(factory.dex.species.get(e.species).requiredItem || '')).find(x => all.includes(x)) || all[0]; };
  const seen = names.map(n => { const k = shown(n); return k?.mega && !k.item ? { ...k, item: stoneFor(n) } : k; }), used = new Set(seen.flatMap(k => (k?.item ? [k.item] : [])));
  let stone = seen.some(k => k?.item && factory.dex.items.get(k.item).megaStone);
  return names.map((n, i) => {
    const k = seen[i], item = k?.item ? factory.dex.items.get(k.item).name : undefined;
    const known = { team: names, ...(k?.moves.length ? { moves: k.moves } : {}), ...(k?.ability ? { ability: factory.dex.abilities.get(k.ability).name } : {}), ...(item ? { item } : stone ? { noMega: true } : {}) };
    const set = factory.likelySet(n, known, k?.free ? new Set([...used, 'choicescarf', 'choiceband', 'choicespecs']) : used);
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
  /** What the game wrote on the screen since `state` was taken, in order. */
  said?: Said[];
  named?: Named[];
  /** The viewer's corrections, put in after the reading. */
  fix?: Fix;
  /** Has the game ended, going by `said` alone? */
  ending?: Ending;
}
export interface WatchAnswer extends WatchStep {
  /** How the game ended, if it has. */
  end?: End | null;
  met: [string[], string[]];
  /** The position for the engine from each side's view: left's, then right's. Null while there is nothing to judge. */
  boards: [Board, Board] | null;
  /** The species on the left and right team, as far as known. */
  teams: [string[], string[]];
  /** For drawing: left and right, each in the given team's order. */
  shown: { species: string; hp: number; status: string; fainted: boolean; slot: 0 | 1 | null; seen: boolean; mega: boolean; /** Stat changes. */ boosts: Partial<Record<Stat, number>>; /** Other things that last, in a few words each. */ notes: string[] }[][] | null;
  /** The left and right team as judged, for the board. */
  pastes: [string, string] | null;
  /** What happened in the turn that led here. */
  story?: Story | null;
  /** The hits and turn orders of that turn that say something about stat points, the left side being side 0. Only with both teams' sheets. */
  sights?: Sight[];
  /** Whether the sets of the left and right side are guesses. */
  guessed: [boolean, boolean];
}

/** What the lines told of a Pokémon that its HP and status don't. */
function notesOf(factory: SetFactory, m: Mon): string[] {
  const f = m.fx, move = (id: string) => factory.dex.moves.get(id).name, item = m.known.item && factory.dex.items.get(m.known.item).name;
  return [
    ...(m.mega ? ['Mega Evolved'] : []), ...(m.gone ? [`${item || 'item'} used up`] : []),
    ...(m.slot === null ? [] : [f.taunt && 'taunted', f.encore && `encored into ${move(f.encore.move)}`, f.disable && `${move(f.disable.move)} disabled`, f.substitute && 'behind a Substitute', f.confused && 'confused', f.drowsy && 'drowsy', f.seeded && 'seeded', f.salted && 'salt cured', f.perish && `Perish Song: ${f.perish}`, f.protect && 'protected itself last turn'].filter(x => typeof x === 'string')),
  ];
}

/** The state for teams that have been changed: everything known stays with its Pokémon. */
function reordered(factory: SetFactory, state: WatchState, was: [string[], string[]], teams: [PokemonSet[], PokemonSet[]]): WatchState {
  const num = (n: string) => factory.dex.species.get(n).num;
  const sides = state.sides.map((s, side) => {
    const team = teamOf(state, teams, side as 0 | 1), now = team.map(x => num(x.species)), old = was[side].map(num);
    if (old.every((n, i) => n === now[i]) && s.mons.every((m, i) => !m.mega || isStoneOf(factory, team[i]))) return s;
    const mons = team.map((x, i) => { const m = s.mons[old.indexOf(now[i])] || newMon(); return { ...m, mega: m.mega && isStoneOf(factory, x) }; });
    const stone = mons.find((m, i) => m.slot !== null && m.out > 0 && m.blind && !m.gone && isStoneOf(factory, team[i]));
    if (stone && !mons.some(m => m.mega)) Object.assign(stone, { mega: true, presumed: true });
    if (mons.length === s.mons.length && old.every((n, i) => n === now[i])) return { ...s, mons };
    return { mons, pairs: [], names: {} };
  }) as [Side, Side];
  return { ...state, sides };
}

/** One question from the page: what this reading changes, and the position to judge. */
export function watch(factory: SetFactory, ask: WatchAsk): WatchAnswer {
  const met: [string[], string[]] = [[...(ask.met?.[0] || [])], [...(ask.met?.[1] || [])]];
  // Guessed sets go by what each Pokémon has shown so far, which `state` keeps in the order of `was`.
  const shownBy = (st: WatchState | null, order: (side: 0 | 1) => string[]) => (i: number) => (name: string) => { const side = (st?.swapped ? 1 - i : i) as 0 | 1; return st?.sides[side].mons[order(side).indexOf(name)]?.known; };
  const read = (known: ReturnType<typeof shownBy>) => ask.teams.map((t, i) => teamFrom(factory, t, known(i)));
  let known = shownBy(ask.state, side => ask.was?.[side] || []), given = read(known);
  const teams = () => given.map((g, i) => (g.team.length ? g.team : guessTeam(factory, met[i], known(i)))) as [PokemonSet[], PokemonSet[]];
  let state = ask.state ? clone(ask.state) : null, out: WatchStep = { state, change: 'none', swapped: !!state?.swapped, unknown: [] };
  if (state && ask.was) out.state = state = reordered(factory, state, ask.was, teams());
  if (ask.reading) {
    const look = () => step(state, ask.reading!, { factory, script: ask.script, teams: teams(), named: ask.named, said: ask.said, sheets: given.map(g => !g.guessed) as [boolean, boolean], fixed: given.every(g => !g.team.length) });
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
  let end: End | null = null;
  if (ask.ending && state) {
    const f = finish(state, { factory, script: ask.script, teams: teams(), named: ask.named, said: ask.said, sheets: given.map(g => !g.guessed) as [boolean, boolean] }, ask.ending);
    if (f) { state = f.state; end = f.end; out = { ...out, state, change: 'end', heard: f.heard }; }
  }
  if (state) {
    const order = ([0, 1] as const).map(side => teamOf(state!, teams(), side).map(t => t.species)) as [string[], string[]];
    if (ask.fix) correct(state, ask.fix, order);
    known = shownBy(state, side => order[side]);
    if (given.some(g => g.guessed)) given = read(known);
  }
  const sideOf = (at: number) => (state?.swapped ? 1 - at : at), guessed = [0, 1].map(side => given[sideOf(side)].guessed) as [boolean, boolean];
  const species = [0, 1].map(side => teams()[sideOf(side)].map(s => s.species)) as [string[], string[]];
  if (!state?.turn) return { ...out, teams: species, met, boards: null, shown: null, pastes: null, guessed };
  const shown = ([0, 1] as const).map(side => teamOf(state!, teams(), side).map((s, i) => {
    const m = state!.sides[side].mons[i] || newMon();
    return { species: s.species, hp: m.hp, status: m.status, fainted: m.fainted, slot: m.slot, seen: m.seen, mega: m.mega, boosts: state!.turn === 1 && state!.fromStart ? {} : m.fx.boosts, notes: notesOf(factory, m) };
  }));
  const full = ([0, 1] as const).map(side => {
    const at = sideOf(side), shownOf = known(at), team = given[at].team.length ? given[at].team : guessTeam(factory, withTeammates(factory, met[at]), shownOf);
    const s = { ...state!, sides: clone(state!.sides) };
    while (s.sides[side].mons.length < team.length) s.sides[side].mons.push(newMon());
    return sideBoard(factory, s, side, team);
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
  const timerKey = (t: WatchState['timers'][number]) => [t.key, t.side, t.what].join();
  const story = state.told && state.sides.some(s => s.mons.some(m => m.was)) ? withGiven(factory, storyOf(factory, ([0, 1] as const).flatMap(side => teamOf(state!, teams(), side).flatMap((x, i) => { const m = state!.sides[side].mons[i]; return m ? [{ side, species: x.species, was: m.was, now: m }] : []; })),
    state.told.filter(t => STORY.has(t.kind)), state.timers.filter(t => !(state!.timersWas || []).some(o => timerKey(o) === timerKey(t)))), state.did) : null;
  const sights = story && !guessed.some(Boolean) ? sightsOf(factory, ask.format, state, ([0, 1] as const).map(side => teamOf(state!, teams(), side)) as [PokemonSet[], PokemonSet[]], !state.done) : undefined;
  const gone = full.map(b => b.mons.filter(m => m.fainted).length >= Math.min(BRING, b.mons.length) || !b.mons.some(m => m.slot != null)), over = !!end || gone.some(Boolean);
  if (over && !end) end = { won: gone[0] !== gone[1] ? (gone[0] ? 1 : 0) : null, how: 'faints', left: full.map(b => Math.max(0, Math.min(BRING, b.mons.length) - b.mons.filter(m => m.fainted).length)) as [number, number] };
  if (end && end.won !== null) {
    // How the loser's last Pokémon went, in the words of the turn's story.
    const side = 1 - end.won, t = state.told?.filter(t => t.kind === 'faint' && t.who?.side === side).at(-1), name = t && [`${t.who!.species} fainted`, `The ${side ? 'right' : 'left'}’s ${t.who!.species} fainted`];
    end.last = end.how === 'faints' && name ? story?.clauses.find(c => c.side === side && name.some(n => c.text.startsWith(n)))?.text : undefined;
  }
  const board = (mine: SideBoard, opp: SideBoard): Board => ({ formatId: ask.format, sheets: 'open', leadTurn: state!.turn === 1 && state!.fromStart, turn: state!.turn, field: fieldBoard(state!), mine: own(mine), opp });
  return { ...out, end, teams: species, met, guessed, shown, story, ...(sights?.length ? { sights } : {}), pastes: full.map(b => exportTeam(b.mons.map(m => m.set!))) as [string, string], boards: over ? null : [board(full[0], full[1]), board(full[1], full[0])] };
}

/** A reading that changed something, as the page keeps it, with the corrections made to it. */
export interface WatchPast { /** None for the end of a game. */ reading?: Reading; ending?: Ending; said?: Said[]; script: string; fix?: Fix }
/** A turn that came out of them: by which (`made`), with which others that belong to it, and from what it started. */
export interface WatchTurn { from: number; made: number; to: number; change: 'turn' | 'game' | 'end'; /** Before its corrections. */ raw: WatchState; base: WatchBase; answer: WatchAnswer; /** For the end of a game: what the next reading goes on from. */ next?: WatchBase }
export interface WatchBase { state: WatchState | null; met?: [string[], string[]]; teams?: [string[], string[]] }

/** The match over again from some point on, after a correction: which turns there are, and how each stands. */
export function watchAgain(factory: SetFactory, ask: { format: string; teams: [string, string]; named?: Named[]; base: WatchBase; steps: WatchPast[] }): { turns: WatchTurn[]; end: WatchBase } {
  const turns: WatchTurn[] = [];
  let now = ask.base, base = now, from = 0;
  ask.steps.forEach((s, i) => {
    if (from === i) base = now;
    const go = (more: Partial<WatchAsk>) => watch(factory, { format: ask.format, script: s.script, teams: ask.teams, named: ask.named, state: now.state, met: now.met, ...(now.teams ? { was: now.teams } : {}), ...more });
    let a = go({ reading: s.reading, said: s.said, ending: s.ending });
    if (a.unknown.length || !a.state) throw new Error(`Nobody on the teams fits “${a.unknown[0]?.name || '?'}” in a later turn.`);
    const { change, heard, state: raw } = a;
    if (s.ending) {
      if (change !== 'end') return;
      // The next game starts from here, not from the last turn's messages, which are read again with it.
      now = { ...now, state: { ...now.state!, over: a.state.over } };
      turns.push({ from, made: i, to: i, change, raw, base, answer: a, next: now });
      from = i + 1;
      return;
    }
    // It went on after all.
    if (turns.at(-1)?.change === 'end' && change !== 'game') { const e = turns.pop()!; from = e.from; base = e.base; }
    now = { state: a.state, met: a.met, teams: a.teams };
    if (s.fix) { a = { ...go({ fix: s.fix }), change, heard }; now = { state: a.state, met: a.met, teams: a.teams }; }
    const last = turns.at(-1);
    if (s.fix?.join || change === 'replacing') return;
    if (change === 'turn' || change === 'game') turns.push({ from, made: i, to: i, change, raw, base, answer: a });
    else if (last && !a.state!.replacing && (change === 'conditions' || s.fix)) Object.assign(last, { to: i, answer: { ...a, change: last.change, heard: Math.max(heard || 0, last.answer.heard || 0) } });
    else return;
    from = i + 1;
  });
  return { turns, end: now };
}

/** What the viewer can choose from when correcting a turn: each side's Pokémon and the moves they have or may have. */
export function watchMenu(factory: SetFactory, ask: WatchAsk): { /** No team was given, so it can be anybody. */ open: boolean; mons: { species: string; stone: boolean; moves: { id: string; name: string; aim: 'foe' | 'any' | 'ally' | null }[] }[] }[] {
  const a = watch(factory, { ...ask, reading: undefined }), dex = factory.dex;
  if (!a.pastes || !a.shown) return [];
  return ([0, 1] as const).map(side => {
    const sets = importTeam(a.pastes![side]);
    return {
      open: !ask.teams[a.state!.swapped ? 1 - side : side].trim(),
      mons: a.shown![side].map((m, i) => {
        const set = sets.find(x => x.species === m.species), known = a.state!.sides[side].mons[i].known.moves;
        const usual = a.guessed[side] ? factory.entriesFor(m.species).flatMap(e => e.moves).sort((x, y) => y[1] - x[1]).map(([id]) => toID(id)) : [];
        const moves = [...new Set([...(set?.moves || []).map(toID), ...known, ...usual])].map(id => dex.moves.get(id)).filter((x: any) => x.exists);
        return {
          species: m.species, stone: a.guessed[side] ? megasOf(factory, m.species).length > 0 : isStoneOf(factory, set),
          moves: moves.map((x: any) => ({ id: x.id, name: x.name, aim: x.target === 'normal' || x.target === 'any' ? 'any' : x.target === 'adjacentFoe' ? 'foe' : x.target === 'adjacentAlly' ? 'ally' : null })),
        };
      }),
    };
  });
}
