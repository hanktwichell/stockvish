/**
 * The hits and turn orders of a watched turn, for spread-evidence.ts: what they say about stat points is worked out there.
 *
 * A video shows HP only when players choose, so a turn gives two numbers a Pokémon and the lines in between. A hit
 * counts only if it alone explains what its target lost: every move of the turn was read, no other attack can have hit it,
 * and what else takes or gives HP (sandstorm, a burn, Leftovers) is either known to the point or leaves it out. A wrong
 * fact does more harm than ten right ones do good, so whenever something isn't sure, nothing is said.
 */
import { toID, type PokemonSet } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import type { Sight, Seat, Strike } from './spread-evidence.ts';
import type { Stat } from './battle-text.ts';
import type { Mon, WatchState } from './watch.ts';
import type { Told } from './watch-story.ts';
import type { Board, FieldBoard, SideBoard } from './types.ts';

type Side = 0 | 1;
/** A Pokémon as the turn goes on. */
interface Now { side: Side; i: number; set: PokemonSet; mon: Mon; key: string; slot: 0 | 1 | null; entered: boolean; left: boolean; fainted: boolean; mega: boolean; gone: boolean; helped: boolean; boosts: Partial<Record<Stat, number>>; ability: string; item: string }
/** A move of the turn: the board right before it, and the lines about it. */
interface Act { who: Now; move: any; board: Board; helped: boolean; up: Now[]; hints: Told[]; last: boolean }

/** These swap or change abilities, items, types or stats for good, which nothing on the screen says: no more facts in that game. */
export const UPSET = new Set(['skillswap', 'entrainment', 'worryseed', 'simplebeam', 'gastroacid', 'doodle', 'roleplay', 'coreenforcer', 'trick', 'switcheroo', 'bestow', 'recycle', 'powertrick', 'powershift', 'guardsplit', 'powersplit', 'guardswap', 'powerswap', 'speedswap', 'heartswap', 'soak', 'magicpowder', 'forestscurse', 'trickortreat', 'burnup', 'doubleshock', 'transform', 'conversion', 'conversion2', 'reflecttype', 'wonderroom', 'magicroom', 'camouflage', 'courtchange', 'autotomize', 'thief', 'covet', 'corrosivegas']);
/** These may be anybody, or hand abilities and items round: no facts once they have been out. */
const SPREADING = new Set(['illusion', 'mummy', 'lingeringaroma', 'wanderingspirit', 'receiver', 'powerofalchemy', 'magician', 'pickpocket', 'symbiosis']);
/** These change what their owner is, does or hits with: no facts for a turn it's in. */
const ODD_ABILITIES = new Set(['imposter', 'trace', 'protean', 'libero', 'colorchange', 'mimicry', 'stancechange', 'disguise', 'iceface', 'schooling', 'shieldsdown', 'hungerswitch', 'zerotohero', 'battlebond', 'slowstart', 'truant', 'electromorphosis', 'windpower', 'protosynthesis', 'quarkdrive']);
/** They give or take HP in ways the screen doesn't tell apart from a hit. */
const HP_ABILITIES = new Set(['raindish', 'icebody', 'dryskin', 'solarpower', 'poisonheal', 'cheekpouch', 'waterabsorb', 'voltabsorb', 'eartheater', 'sturdy']);
const HP_ITEMS = new Set(['shellbell', 'stickybarb', 'enigmaberry', 'aguavberry', 'figyberry', 'iapapaberry', 'magoberry', 'wikiberry', 'berryjuice', 'oranberry', 'sitrusberry']);
/** Moves by which the user, or somebody beside it, loses or gains HP. */
const HP_MOVES = new Set(['substitute', 'shedtail', 'bellydrum', 'clangoroussoul', 'filletaway', 'curse', 'painsplit', 'steelbeam', 'mindblown', 'chloroblast', 'explosion', 'selfdestruct', 'mistyexplosion', 'highjumpkick', 'jumpkick', 'axekick', 'supercellslam', 'pollenpuff', 'aquaring', 'ingrain', 'wish', 'strengthsap', 'endure', 'finalgambit', 'memento', 'healingwish', 'lunardance', 'destinybond', 'revivalblessing']);
/** Their power goes by the user's HP. */
const OWN_HP = new Set(['eruption', 'waterspout', 'dragonenergy', 'reversal', 'flail']);
/** Their power goes by the target's HP. */
const FOE_HP = new Set(['brine', 'hardpress', 'crushgrip', 'wringout']);
/** Items and abilities a first hit sets off, giving HP or changing what the second one does. */
const BETWEEN = new Set([...HP_ITEMS, 'focussash', 'focusband', 'keeberry', 'marangaberry', 'luminousmoss', 'airballoon', 'stamina', 'weakarmor', 'watercompaction', 'colorchange', 'disguise', 'iceface']);
const PINCH = new Set(['blaze', 'overgrow', 'torrent', 'swarm', 'defeatist']);
const STATUS_POWER = new Set(['hex', 'infernalparade', 'venoshock', 'barbbarrage', 'smellingsalts', 'wakeupslap', 'facade']);
const SCREEN_BREAKERS = new Set(['brickbreak', 'psychicfangs', 'ragingbull']);
/** Whoever these touch acts out of turn. */
const JUMBLE = new Set(['afteryou', 'quash', 'instruct', 'round']);
const HAZARDS = new Set(['stealthrock', 'spikes', 'toxicspikes', 'stickyweb', 'stoneaxe', 'ceaselessedge']);
/** One Pokémon that the player picks. */
const ONE = new Set(['normal', 'any', 'adjacentFoe', 'randomNormal']);
const SKY: Record<string, string> = { drizzle: 'raindance', raindance: 'raindance', drought: 'sunnyday', orichalcumpulse: 'sunnyday', sunnyday: 'sunnyday', sandstream: 'sandstorm', sandstorm: 'sandstorm', snowwarning: 'snowscape', snowscape: 'snowscape', chillyreception: 'snowscape' };
const GROUND: Record<string, string> = { grassysurge: 'grassyterrain', grassyterrain: 'grassyterrain', psychicsurge: 'psychicterrain', psychicterrain: 'psychicterrain', electricsurge: 'electricterrain', hadronengine: 'electricterrain', electricterrain: 'electricterrain', mistysurge: 'mistyterrain', mistyterrain: 'mistyterrain' };
const WALLS = { tailwind: 'tailwind', reflect: 'reflect', lightscreen: 'lightScreen', auroraveil: 'auroraVeil' } as const;
type Wall = (typeof WALLS)[keyof typeof WALLS];

/**
 * What the turn that led to `state` gives away. `screen`: a screen of choice followed it; the end of a game has none, so
 * there only the order counts. The left side is side 0.
 */
export function sightsOf(factory: SetFactory, formatId: string, state: WatchState, teams: [PokemonSet[], PokemonSet[]], screen: boolean): Sight[] {
  const { dex } = factory, told = state.told || [], id = (r?: { side: Side; species: string }) => (r ? `${r.side} ${r.species}` : '');
  const megaOf = (s: PokemonSet) => { const stone = dex.items.get(s.item || '').megaStone as Record<string, string> | undefined, name = dex.species.get(s.species).name; return stone?.[name] ? dex.species.get(stone[name]) : null; };
  const all: Now[] = ([0, 1] as const).flatMap(side => teams[side].flatMap((set, i): Now[] => {
    const mon = state.sides[side].mons[i], was = mon?.was;
    if (!was) return [];
    // Taken for Mega Evolved, and then it turned out to do so in this turn.
    const mega = was.mega && !told.some(t => t.kind === 'mega' && id(t.who) === `${side} ${set.species}`);
    return [{ side, i, set, mon, key: `${side} ${set.species}`, slot: was.slot, entered: false, left: false, fainted: was.fainted, mega, gone: !!was.gone, helped: false, boosts: { ...was.boosts }, ability: toID((mega && megaOf(set)?.abilities['0']) || set.ability), item: toID(set.item) }];
  }));
  const at = (r?: { side: Side; species: string }) => all.find(m => m.key === id(r)), field = () => all.filter(m => m.slot !== null && !m.fainted);
  // The start of the turn wasn't on the screen, or a Pokémon on it isn't one of the teams'.
  if (state.astray || !all.length || !field().some(m => !m.side) || !field().some(m => m.side)) return [];
  const has = (m: Now, list: Set<string>) => list.has(toID(m.set.ability)), out0 = (m: Now) => m.slot !== null || m.mon.slot !== null || told.some(t => t.kind === 'in' && id(t.who) === m.key);
  if (state.upset || all.some(m => m.mon.seen && has(m, SPREADING) || out0(m) && (has(m, ODD_ABILITIES) || toID(m.set.ability) === 'commander' && all.some(x => x.side === m.side && out0(x) && toID(x.set.species) === 'dondozo')))) return [];

  // A holder of a Mega Stone that nobody saw use it may have done so all the same, which changes its stats.
  const vague = new Set(all.filter(m => megaOf(m.set) && !told.some(t => t.kind === 'mega' && id(t.who) === m.key) && (m.mega ? m.mon.presumed : !m.mon.plain && !all.some(x => x.side === m.side && x !== m && x.mon.mega && !x.mon.presumed))));

  // ---- the turn, line by line ----
  const starts = field(), sky = (list: WatchState['timers'], key: string) => list.find(t => t.key === key)?.what || '';
  const was = state.timersWas || [], ends = (key: string) => (was.find(t => t.key === key)?.left ?? 9) <= 1;
  let weather = sky(was, 'weather'), terrain = sky(was, 'terrain'), newSky = false, newGround = false, trickRoom = was.some(t => t.key === 'trickRoom'), newRoom = false;
  const gravity = was.some(t => t.key === 'gravity'), walls = [0, 1].map(side => new Set(was.filter(t => t.side === side).map(t => t.key))) as [Set<string>, Set<string>], built = [new Set<string>(), new Set<string>()];
  const sets = (what: string) => { if (SKY[what]) { newSky ||= weather !== SKY[what]; weather = SKY[what]; } if (GROUND[what]) { newGround ||= terrain !== GROUND[what]; terrain = GROUND[what]; } };
  const board = (): Board => {
    const side = (s: Side): SideBoard => ({
      mons: all.filter(m => m.side === s).map(m => ({ species: m.set.species, hp: m.mon.was!.hp, status: m.mon.was!.status as any, fainted: m.fainted, slot: m.slot, mega: m.mega, boosts: { ...m.boosts }, brought: m.mon.seen || undefined, notFirstTurn: !m.entered, ...(m.gone ? { itemConsumed: true } : {}) })),
      ...Object.fromEntries(Object.values(WALLS).map(w => [w, walls[s].has(w) ? 3 : 0])) as Record<Wall, number>,
    });
    const now: FieldBoard = { weather, weatherTurns: 3, terrain, terrainTurns: 3, trickRoom: trickRoom ? 3 : 0, gravity: gravity ? 3 : 0 };
    return { formatId, sheets: 'open', leadTurn: false, turn: Math.max(1, state.turn - 1), field: now, mine: side(0), opp: side(1) };
  };
  const evolve = (m: Now) => { m.mega = true; m.ability = toID(megaOf(m.set)?.abilities['0'] || m.ability); sets(m.ability); };
  const acts: Act[] = [], out: Sight[] = [], acted = new Set<string>(), encored = new Set<string>(), leaving: Now[] = [], megas: Now[] = [], first = board();
  const calm = [true, true], gaps = [0, 0];
  let closing: { weather: string; terrain: string; newSky: boolean } | null = null;
  let jumbled = false, whole = true, moved = false;
  // A Mega Evolution nobody read came before the first move all the same.
  const quiet = starts.filter(m => !m.mega && m.mon.mega && m.mon.slot !== null && !told.some(t => t.kind === 'mega' && id(t.who) === m.key));
  const begin = () => { if (!moved) for (const m of quiet) evolve(m); moved = true; };
  const withdraw = (m: Now) => { if (!moved && !megas.length) leaving.push(m); m.slot = null; m.left = true; m.boosts = {}; acted.add(m.key); gaps[m.side]++; };
  for (const [n, t] of told.entries()) {
    const m = at(t.who);
    if (acts.length && t.kind !== 'move' && t.kind !== 'cant') acts[acts.length - 1].hints.push(t);
    switch (t.kind) {
      case 'move': {
        begin();
        const move = dex.moves.get(t.move || '');
        // A name read as somebody who isn't there, or twice in a turn: there is more to it than was read.
        if (!m || !move.exists || m.slot === null || m.fainted || acted.has(m.key)) { whole = false; jumbled = true; break; }
        if (acts.length) acts[acts.length - 1].last = false;
        acts.push({ who: m, move, board: board(), helped: m.helped, up: field(), hints: [], last: true });
        acted.add(m.key);
        if (JUMBLE.has(move.id)) jumbled = true;
        if (told[n + 1]?.kind === 'fail') break;
        sets(move.id);
        if (move.id in WALLS) { const w = WALLS[move.id as keyof typeof WALLS]; walls[m.side].add(w); built[m.side].add(w); }
        if (move.id === 'trickroom') { trickRoom = !trickRoom; newRoom = true; }
        if (move.id === 'helpinghand') { const mate = field().find(x => x.side === m.side && x !== m); if (mate) mate.helped = true; }
        if (move.id === 'haze') for (const x of field()) x.boosts = {};
        break;
      }
      case 'cant': begin(); if (m) acted.add(m.key); if (acts.length) acts[acts.length - 1].last = false; break;
      case 'out':
        if (!m) { whole = false; break; }
        withdraw(m);
        break;
      case 'in': {
        if (!m) { whole = false; break; }
        const free = () => ([0, 1] as const).find(k => !all.some(x => x.side === m.side && x.slot === k && !x.fainted));
        let gap = free();
        if (gap === undefined && m.slot === null) {
          // Who went out for it wasn't read: the one that is on the field no longer, if only one can be.
          const later = told.slice(n + 1), does = (x: Now, ...kinds: string[]) => later.some(t => kinds.includes(t.kind) && id(t.who) === x.key), here = field().filter(x => x.side === m.side);
          const went = [here.filter(x => does(x, 'in')), here.filter(x => x.mon.slot === null && !does(x, 'move', 'cant', 'out', 'faint')), here.filter(x => !does(x, 'move', 'cant', 'out', 'faint', 'protect'))].find(l => l.length);
          if (went?.length === 1) { withdraw(went[0]); gap = free(); }
        }
        if (m.slot !== null || m.entered || gap === undefined) { whole = false; break; }
        Object.assign(m, { slot: gap, entered: true, boosts: {} });
        // One that comes in after a faint does so once the turn is over, and what it sets off comes too late for it.
        if (moved && !gaps[m.side]) closing ??= { weather, terrain, newSky }; else gaps[m.side]--;
        sets(m.ability);
        if (m.ability === 'intimidate') calm[1 - m.side] = told.slice(n + 1).some(x => x.kind === 'boost' && x.stats?.includes('atk') && x.who?.side !== m.side);
        break;
      }
      case 'mega': if (m) { if (!moved) megas.push(m); if (!m.mega) evolve(m); } break;
      case 'faint': if (m) m.fainted = true; break;
      case 'on': if (t.effect === 'encore' && m) encored.add(m.key); break;
      case 'boost': case 'maxatk':
        if (m && t.kind === 'maxatk') m.boosts.atk = 6;
        else if (m) for (const s of t.stats || []) m.boosts[s] = Math.max(-6, Math.min(6, (m.boosts[s] || 0) + (t.n || 0)));
        if (m && t.item) m.gone = true;
        break;
      case 'clear': if (m) m.boosts = {}; break;
      case 'clearall': for (const x of field()) x.boosts = {}; break;
      case 'copy': { const o = at(t.other); if (m && o) m.boosts = { ...o.boosts }; break; }
      case 'invert': if (m) for (const s of Object.keys(m.boosts) as Stat[]) m.boosts[s] = -m.boosts[s]!; break;
      case 'item': case 'itemof': {
        const x = t.kind === 'itemof' ? at(t.other) : m;
        if (!x || !t.uses) break;
        x.gone = true;
        if (t.item === 'whiteherb') for (const s of Object.keys(x.boosts) as Stat[]) if (x.boosts[s]! < 0) delete x.boosts[s];
        break;
      }
      case 'gets': case 'steal': return [];
    }
  }
  begin();
  // The weather and the rest have to have ended up as the next screen shows them, or something went by unread.
  const now = state.timers, same = (key: string, what: string, fresh: boolean) => sky(now, key) === what || ends(key) && !fresh && !sky(now, key);
  if (screen) {
    if (!same('weather', weather, newSky) || !same('terrain', terrain, newGround)) return [];
    if (now.some(t => t.key === 'trickRoom') !== (trickRoom && (newRoom || !ends('trickRoom')))) return [];
    for (const s of [0, 1] as const) for (const w of Object.values(WALLS)) if (now.some(t => t.key === w && t.side === s) !== (walls[s].has(w) && (built[s].has(w) || (was.find(t => t.key === w && t.side === s)?.left ?? 9) > 1))) return [];
  }

  // ---- who was faster ----
  const seat = (m: Now): Seat => ({ side: m.side, species: m.set.species }), steady = (m: Now) => !vague.has(m) && (m.fainted || m.mon.was!.status === m.mon.status);
  const race = (m: Now, b: Board) => steady(m) && !(m.ability === 'unburden' && (m.side ? b.opp : b.mine).mons.find(x => x.species === m.set.species)?.itemConsumed);
  for (const list of [leaving, megas]) list.forEach((x, i) => { for (const y of list.slice(i + 1)) if (starts.includes(x) && starts.includes(y) && race(x, first) && race(y, first)) out.push({ kind: 'order', board: first, first: seat(x), second: seat(y) }); });
  if (!jumbled && !field().some(m => m.ability === 'dancer')) acts.forEach((a, i) => {
    for (const b of acts.slice(i + 1)) if (race(a.who, a.board) && race(b.who, a.board) && !encored.has(b.who.key) && a.up.includes(b.who)) out.push({ kind: 'order', board: a.board, first: seat(a.who), second: seat(b.who), moves: [a.move.id, b.move.id] });
  });

  // ---- what a hit took ----
  // Every Pokémon's turn has to be known, and when each that fainted did.
  if (!screen || !whole || !starts.every(m => acted.has(m.key) || m.fainted) || all.some(m => m.mon.fainted !== m.fainted)) return out;
  if (all.some(m => !m.fainted && (m.slot === null) !== (m.mon.slot === null))) return out;
  const grounded = (m: Now) => !dex.species.get(m.mega ? megaOf(m.set)?.name || m.set.species : m.set.species).types.includes('Flying') && m.ability !== 'levitate' && m.item !== 'airballoon';
  // Weather is over before it hurts on its last turn; terrain still heals.
  const last = closing || { weather, terrain, newSky }, over = { terrain: last.terrain, weather: ends('weather') && !last.newSky ? '' : last.weather };
  /** Its Life Orb was read to hurt it. */
  const orb = (m: Now) => told.some(t => t.kind === 'hurt' && t.item === 'lifeorb' && !t.uses && id(t.who) === m.key);
  /** What the end of the turn gave a Pokémon, in per cent of its HP, or null if that can't be told. */
  const rest = (m: Now, down = false): number | null => {
    const f = m.mon.fx, sp = dex.species.get(m.mega ? megaOf(m.set)?.name || m.set.species : m.set.species), max = sp.baseStats.hp + 75 + 16, part = (n: number) => 100 * Math.floor(max / n) / max, hurts = m.ability !== 'magicguard';
    if (f.seeded || f.salted || f.substitute || m.mon.was!.substitute || HP_ABILITIES.has(m.ability) || (HP_ITEMS.has(m.item) && m.gone !== !!m.mon.was!.gone)) return null;
    let sum = 0;
    const heal = (n: number) => { if (!down) sum += n; };
    if (orb(m)) sum -= part(10);
    if (m.mon.status === 'brn' && hurts) sum -= part(16);
    // "Poisoned" and "badly poisoned" look the same on the screen.
    if ((m.mon.status === 'psn' || m.mon.status === 'tox') && hurts) return null;
    if (over.weather === 'sandstorm' && hurts && !['Rock', 'Ground', 'Steel'].some(t => sp.types.includes(t)) && !['sandforce', 'sandrush', 'sandveil', 'overcoat'].includes(m.ability) && m.item !== 'safetygoggles') sum -= part(16);
    if (over.terrain === 'grassyterrain' && grounded(m)) heal(part(16));
    if ((m.item === 'leftovers' || (m.item === 'blacksludge' && sp.types.includes('Poison'))) && !m.gone) heal(part(16));
    return sum;
  };
  const contact = (a: Act) => !!a.move.flags.contact && a.who.item !== 'protectivepads' && a.who.ability !== 'longreach';
  /** Whether a Pokémon can have lost or gained HP by its own or its partner's doing. */
  const meddled = (m: Now) => acts.some(a => {
    const own = a.who === m, mate = a.who.side === m.side, x = a.move;
    if (mate && (x.flags.heal || HP_MOVES.has(x.id) && (own || x.id === 'pollenpuff' || x.id === 'wish'))) return true;
    if (x.id === 'matchagotcha' && mate || x.id === 'leechseed' || x.id === 'saltcure' || x.id === 'painsplit') return true;
    if (!own || x.category === 'Status') return false;
    if (x.recoil || x.drain || x.mindBlownRecoil || x.hasCrashDamage || (m.item === 'lifeorb' && m.ability !== 'sheerforce' && m.ability !== 'magicguard' && !orb(m) && !a.hints.some(t => t.kind === 'protect'))) return true;
    return contact(a) && a.up.some(o => o.side !== m.side && (o.item === 'rockyhelmet' || o.ability === 'roughskin' || o.ability === 'ironbarbs')) || acts.some(o => o.who.side !== m.side && o.move.id === 'spikyshield');
  }) || all.some(o => o.entered && o.side === m.side && o !== m && o.ability === 'hospitality') || told.some(t => t.kind === 'on' && t.effect === 'confusion' && id(t.who) === m.key);
  const hazards = all.some(m => m.mon.known.moves.some(x => HAZARDS.has(x)));

  /** Poison, a burn or Leech Seed may have finished it. */
  const ailing = (m: Now) => !!m.mon.was!.status || !!m.mon.was!.ails || told.some(t => id(t.who) === m.key && (t.kind === 'status' || t.kind === 'on'));
  /** What a Pokémon had left after the turn's hits, before the turn ended; null when it can't be told. */
  const left = (m: Now): number | null => {
    const w = m.mon.was!, end = rest(m, m.fainted);
    if (m.left || end === null || w.rough || (m.mon.rough && !m.fainted) || meddled(m)) return null;
    if (m.entered && (hazards || m.ability === 'regenerator')) return null;
    if (m.item === 'focussash' && end < 0) return null;
    // It may have been the sandstorm that finished it.
    if (m.fainted) return end < 0 || (ailing(m) && acts.at(-1)?.hints.some(t => t.kind === 'faint' && id(t.who) === m.key)) ? null : 0;
    const v = m.mon.hp - end;
    // Full again: it may have been given less than it could.
    return end > 0 && m.mon.hp >= 100 ? null : Math.min(100, v);
  };
  const targets = all.filter(m => m.slot !== null || m.fainted && !m.mon.was!.fainted), after = new Map(targets.map(m => [m, left(m)]));
  // Whoever's own loss can't be told may or may not have been hit.
  const lost = (m: Now): boolean | null => { const v = after.get(m); if (m.fainted) return v == null && !m.mon.was!.fainted ? null : true; return v == null ? null : v < m.mon.was!.hp - 0.9; };

  // Whom each attack can have hit. `one`: the player picked one of them.
  const attacks = acts.filter(a => a.move.category !== 'Status').map(a => {
    const foes = a.up.filter(m => m.side !== a.who.side), mate = a.up.filter(m => m.side === a.who.side && m !== a.who), about = a.hints.filter(t => t.who && id(t.who) !== a.who.key);
    const spared = new Set(about.filter(t => t.kind === 'protect' || t.kind === 'miss').map(t => id(t.who))), noted = about.filter(t => ['crit', 'hit', 'protect', 'miss'].includes(t.kind) || (t.kind === 'faint' && !a.last)).map(t => id(t.who));
    const nothing = a.hints.some(t => t.kind === 'fail' || (t.kind === 'miss' && (!t.who || id(t.who) === a.who.key)) || (t.kind === 'hit' && !t.who));
    const one = ONE.has(a.move.target) && !(a.move.id === 'expandingforce' && terrain === 'psychicterrain'), many = a.move.target === 'allAdjacentFoes' || a.move.target === 'allAdjacent';
    let on = one || !many ? foes : a.move.target === 'allAdjacent' ? [...foes, ...mate] : foes;
    if (one && noted.length) { const named = foes.filter(m => noted.includes(m.key)); if (named.length === 1) on = named; }
    return { act: a, one, sure: (one || many) && a.move.id !== 'dragondarts', spared, nothing, on: on.filter(m => one || !spared.has(m.key)) };
  });
  if (attacks.some(a => !a.sure)) return out;
  // Every way the attacks can have been aimed that fits what was lost.
  let ways: Map<Now, typeof attacks>[] = [new Map()];
  for (const a of attacks) {
    const each: Now[][] = a.one ? [...a.on.filter(m => !a.spared.has(m.key)).map(m => [m]), ...(a.nothing || a.on.some(m => a.spared.has(m.key)) || !a.on.length ? [[]] : [])] : [a.on];
    ways = ways.flatMap(w => each.map(hit => { const n = new Map(w); for (const m of hit) n.set(m, [...(n.get(m) || []), a]); return n; }));
  }
  const fits = ways.filter(w => targets.every(m => { const l = lost(m), by = w.get(m) || []; return l === null || (l ? by.length > 0 : by.every(a => a.nothing || !a.one || a.act.hints.some(t => t.kind === 'hit'))); }));
  if (!fits.length) return out;
  const shaken = (m: Now) => m.mon.was!.status !== m.mon.status && !m.fainted;
  /** One of the hits a Pokémon took, or null if there's more to it than the board shows. `two`: another one hit it in the same turn. */
  const strike = ({ act: a, one }: typeof attacks[number], m: Now, two: boolean): Strike | null => {
    const x = a.who, crits = a.hints.filter(t => t.kind === 'crit'), named = crits.some(t => id(t.who) === m.key);
    if (crits.some(t => !t.who) && !one && a.up.filter(o => o !== x).length > 1) return null;
    if (x.ability === 'parentalbond' || a.move.flags.charge || (OWN_HP.has(a.move.id) || PINCH.has(x.ability)) && x.mon.was!.hp !== x.mon.hp || x.ability === 'flashfire' && a.move.type === 'Fire') return null;
    if (vague.has(x)) return null;
    if (shaken(x) || shaken(m) && STATUS_POWER.has(a.move.id) || x.mon.was!.rough && (OWN_HP.has(a.move.id) || PINCH.has(x.ability))) return null;
    if (!calm[x.side] && a.move.category === 'Physical') return null;
    if (SCREEN_BREAKERS.has(a.move.id) && ['reflect', 'lightScreen', 'auroraVeil'].some(w => (m.side ? a.board.opp : a.board.mine)[w as Wall])) return null;
    if (two && FOE_HP.has(a.move.id)) return null;
    return { board: a.board, user: seat(x), move: a.move.name, ...(named || (one && crits.length) ? { crit: true } : {}), ...(a.helped ? { helped: true } : {}) };
  };
  for (const m of targets) {
    const v = after.get(m), by = fits[0].get(m) || [];
    // Of two hits the sum is known, which still says something; of three hardly anything.
    if (v == null || !lost(m) || !by.length || by.length > 2 || vague.has(m) || !fits.every(w => { const x = w.get(m) || []; return x.length === by.length && x.every((a, k) => a === by[k]); })) continue;
    const strikes = by.map(b => strike(b, m, by.length > 1));
    if (strikes.some(s => !s)) continue;
    if (by.length === 1) { const { board, ...hit } = strikes[0]!; out.push({ kind: 'hit', board, target: seat(m), left: v, ...hit }); }
    // Something it holds or can do may give it HP between the two, or it may have held on at 1 HP.
    else if (!BETWEEN.has(m.item) && !BETWEEN.has(m.ability) && !(m.mon.was!.hp >= 100 && (m.item === 'focussash' || m.ability === 'sturdy'))) out.push({ kind: 'double', hits: strikes as [Strike, Strike], target: seat(m), left: v });
  }
  return out;
}
