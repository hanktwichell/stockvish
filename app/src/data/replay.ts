/**
 * Showdown replay / battle-log import. Replays the protocol log and takes a snapshot of the board at
 * the start of every turn, in the same shape as the web UI's board (HP %, status, boosts, positions,
 * field and side conditions with turns left, effects, what each Pokémon has revealed so far), plus
 * what each side actually did that turn.
 *
 * Turns left are not in the log, so they are counted: a condition starts at its normal duration
 * and loses one at every `|upkeep|`. If it is still up when the count runs out, it must have been
 * extended (Heat Rock, Light Clay, Terrain Extender...), so the count gets 3 more turns.
 */
import { Dex, Teams, toID, type PokemonSet } from '../ps.ts';

export interface ReplayFx {
  encoreMove: string; encoreTurns: number; subHp: number; perish: number; taunt: number;
  disabledMove: string; disabledTurns: number; confused: boolean; leechSeeded: boolean; saltCured: boolean;
  drowsy: boolean; throatChopped: boolean; chargingMove: string; chargingTarget: number; recharging: boolean;
}
export interface ReplayMonState {
  species: string;
  /** Current forme (e.g. Charizard-Mega-Y), for display. */
  forme: string;
  slot: 0 | 1 | null;
  hp: number;
  status: string;
  boosts: Record<string, number>;
  fainted: boolean;
  /** Came out at some point in the whole game (so it was brought). */
  brought: boolean;
  mega: boolean;
  tera: boolean;
  itemConsumed: boolean;
  revivalUsed?: boolean;
  /** The move it last used since it came in holding what it holds now: what a Choice item locks it into. */
  lastUsed?: string;
  /** The last move it used since it came in (what Encore and Disable would hit). */
  lastMove?: string;
  /** Holds this because of Trick, Switcheroo or a stolen item, whatever its sheet says. */
  swapped?: string;
  /** Turns it has slept through. */
  slept?: number;
  /** A Ditto that copied someone. */
  transformed?: boolean;
  /** A Tatsugiri inside its Dondozo: it gets no choice. */
  commanding?: boolean;
  protectedLastTurn: boolean;
  notFirstTurn: boolean;
  fx: ReplayFx;
  known: { moves: string[]; item: string; ability: string; tera: string };
}
export interface ReplaySideState {
  tailwind: number; reflect: number; lightScreen: number; auroraVeil: number;
  mons: ReplayMonState[];
}
export interface ReplayAction {
  /** Species (base forme) of the Pokémon acting. */
  species: string;
  position: 0 | 1;
  kind: 'move' | 'switch';
  move?: string;
  /** For moves: 'p1a'-style target position, if the move named a single target. */
  target?: string;
  /** Who stood there when it was chosen: a Pokémon that switched in since wasn't aimed at. */
  targetSpecies?: string;
  /** Drawn in by Follow Me or Rage Powder, or moved on from a Pokémon that had fainted: it may have been aimed at the partner. */
  unsure?: boolean;
  /** Encore hit it before it moved, so this isn't the move it was told to use. */
  forced?: boolean;
  /** For switches: who came in. */
  switchTo?: string;
  mega?: boolean;
  tera?: boolean;
}
export interface ReplayTurn {
  turn: number;
  field: { weather: string; weatherTurns: number; terrain: string; terrainTurns: number; trickRoom: number; gravity: number };
  sides: [ReplaySideState, ReplaySideState];
  /** What each side did during this turn (filled in as the turn plays out). */
  actions: [ReplayAction[], ReplayAction[]];
  /** Short readable summary of the turn. */
  events: string[];
}
export interface ReplayData {
  id?: string;
  formatId: string;
  formatName: string;
  players: [string, string];
  ratings: [number | null, number | null];
  winner: string | null;
  /** Species per side in team-preview order. */
  teams: [string[], string[]];
  /** Full sets when the game used open team sheets (`|showteam|`). */
  sets: [PokemonSet[] | null, PokemonSet[] | null];
  turns: ReplayTurn[];
  /** Everyone who came out at some point, the last turn included. */
  brought?: [string[], string[]];
  /** When it was played (ms), when the log says. */
  playedAt?: number;
}

const DEFAULT_FX: ReplayFx = {
  encoreMove: '', encoreTurns: 3, subHp: 0, perish: 0, taunt: 0, disabledMove: '', disabledTurns: 4, confused: false,
  leechSeeded: false, saltCured: false, drowsy: false, throatChopped: false, chargingMove: '', chargingTarget: 1, recharging: false,
};
const PROTECT_MOVES = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark', 'obstruct', 'maxguard', 'endure', 'wideguard', 'quickguard']);
const SIDE_KEYS: Record<string, 'tailwind' | 'reflect' | 'lightScreen' | 'auroraVeil'> = { tailwind: 'tailwind', reflect: 'reflect', lightscreen: 'lightScreen', auroraveil: 'auroraVeil' };
const ROCKS: Record<string, string> = { sunnyday: 'heatrock', raindance: 'damprock', sandstorm: 'smoothrock', snowscape: 'icyrock', snow: 'icyrock', hail: 'icyrock' };
const SIDE_DURATION = { tailwind: 4, reflect: 5, lightScreen: 5, auroraVeil: 5 };
const PERMANENT_WEATHER = new Set(['desolateland', 'primordialsea', 'deltastream']);

/** The lines each parsed game came from, and where each turn starts: too long to send along with the game. */
const sources = new WeakMap<ReplayData, { lines: string[]; at: number[] }>();
/** The log up to the start of a turn (its |turn| line included), if the game was parsed from one. */
export function logUntil(r: ReplayData, turn: number): string[] | undefined {
  const s = sources.get(r), end = s?.at[turn - 1];
  return end === undefined ? undefined : s!.lines.slice(0, end + 1);
}

/** The whole log it was parsed from. */
export const logOf = (r: ReplayData): string => sources.get(r)?.lines.join('\n') || '';

/** A log without the chat, timers and join messages: a third of the size, and nothing a battle is read from is gone. */
export const battleLines = (log: string): string => log.split('\n').map(l => l.trimEnd()).filter(l => l.startsWith('|') && !/^\|(c|c:|chat|j|J|join|l|L|leave|n|N|name|raw|html|uhtml|uhtmlchange|inactive|inactiveoff|debug|t:|bigerror|error|expire|request|rated|rule|gametype|seed)(\||$)/.test(l)).join('\n');

interface Mon extends ReplayMonState { lastMove: string; acted: boolean; encoredNow: boolean; usedProtect: boolean; throatChopUntil: number; nick: string }

function parseHp(s: string | undefined): { hp: number; status?: string; fainted: boolean } | null {
  if (!s) return null;
  const [frac, status] = s.trim().split(' ');
  if (frac === '0' || status === 'fnt') return { hp: 0, fainted: true };
  const [cur, max] = frac.split('/').map(Number);
  if (!Number.isFinite(cur)) return null;
  const pct = max ? (cur / max) * 100 : cur;
  return { hp: cur > 0 ? Math.max(1, Math.round(pct)) : 0, status: status || '', fainted: cur <= 0 };
}

/** Strip "move: " / "ability: " / "item: " prefixes from an effect name. */
const effectName = (s: string | undefined) => (s || '').replace(/^(move|ability|item):\s*/, '').trim();

export function parseReplay(log: string, meta: { id?: string; formatId?: string } = {}): ReplayData {
  const dex = Dex;
  const lines = log.split('\n');
  const players: [string, string] = ['', ''];
  const ratings: [number | null, number | null] = [null, null];
  const teams: [string[], string[]] = [[], []];
  const sets: [PokemonSet[] | null, PokemonSet[] | null] = [null, null];
  const mons: [Mon[], Mon[]] = [[], []];
  const active: [(Mon | null)[], (Mon | null)[]] = [[null, null], [null, null]];
  const sideState = [0, 1].map(() => ({ tailwind: 0, reflect: 0, lightScreen: 0, auroraVeil: 0 }));
  const field = { weather: '', weatherTurns: 0, terrain: '', terrainTurns: 0, trickRoom: 0, gravity: 0 };
  const turns: ReplayTurn[] = [];
  let playedAt: number | undefined;
  let formatName = '', formatId = meta.formatId || '', winner: string | null = null;
  let turn = 0;
  let current: ReplayTurn | null = null;
  let movedThisTurn = false;
  const at: number[] = [];
  /** Who used the last move: the one behind a screen, weather or terrain the log gives no source for. */
  let mover: Mon | null = null;
  let afterUpkeep = false;
  /** Who used Follow Me or Rage Powder this turn. */
  const drawing = new Set<Mon>();
  let pendingMega: Set<Mon> = new Set(), pendingTera: Set<Mon> = new Set();

  const sideOf = (ident: string) => (ident.startsWith('p2') ? 1 : 0) as 0 | 1;
  const posOf = (ident: string) => (ident[2] === 'b' ? 1 : 0) as 0 | 1;
  const baseSpecies = (name: string) => {
    const sp = dex.species.get(name.replace(/-\*$/, ''));
    if (!sp.exists) return name.replace(/-\*$/, '');
    // Battle-only formes (Megas, Crowned Zacian, Hero Palafin, Tera Ogerpon...) belong to their base team species.
    if (typeof sp.battleOnly === 'string') return dex.species.get(sp.battleOnly).name;
    return sp.isMega || sp.isPrimal ? sp.baseSpecies : sp.name;
  };
  const sameSpecies = (a: string, b: string) => {
    if (toID(a) === toID(b)) return true;
    const wa = a.endsWith('-*'), wb = b.endsWith('-*');
    const ba = dex.species.get(a.replace(/-\*$/, '')), bb = dex.species.get(b.replace(/-\*$/, ''));
    return (wa || wb) && ba.exists && bb.exists && ba.baseSpecies === bb.baseSpecies;
  };
  const newMon = (species: string, nick = ''): Mon => ({
    species, forme: species, slot: null, hp: 100, status: '', boosts: {}, fainted: false, brought: false, mega: false, tera: false,
    itemConsumed: false, protectedLastTurn: false, notFirstTurn: false, fx: { ...DEFAULT_FX },
    known: { moves: [], item: '', ability: '', tera: '' }, lastMove: '', acted: false, encoredNow: false, usedProtect: false, throatChopUntil: 0, nick,
  });
  /** Find (or create) the team member a protocol ident like "p1a: Nick" refers to. */
  const monFor = (ident: string, details?: string): Mon | null => {
    const m = /^p([12])([ab])?:\s*(.*)$/.exec(ident.trim());
    if (!m) return null;
    const side = (Number(m[1]) - 1) as 0 | 1, nick = m[3];
    if (m[2] && !details) {
      const a = active[side][m[2] === 'b' ? 1 : 0];
      if (a && a.nick === nick) return a;
    }
    let mon: Mon | null | undefined = mons[side].find(x => x.nick === nick);
    if (!mon && details) {
      const species = baseSpecies(details.split(',')[0]);
      mon = mons[side].find(x => !x.nick && sameSpecies(x.species, species));
      if (mon) { mon.species = species; mon.forme = species; }
    }
    if (!mon && details) {
      mon = newMon(baseSpecies(details.split(',')[0]));
      mons[side].push(mon);
      teams[side].push(mon.species);
    }
    if (!mon) mon = mons[side].find(x => x.nick === nick || toID(x.species) === toID(nick));
    if (mon && !mon.nick) mon.nick = nick;
    return mon || null;
  };
  const resetVolatiles = (mon: Mon) => {
    mon.boosts = {};
    mon.fx = { ...DEFAULT_FX };
    mon.notFirstTurn = false;
    mon.protectedLastTurn = false;
    mon.usedProtect = false;
    mon.throatChopUntil = 0;
    mon.lastUsed = undefined;
    mon.lastMove = '';
    mon.encoredNow = false;
    mon.transformed = mon.commanding = undefined;
  };
  const reveal = (mon: Mon | null, kind: 'item' | 'ability', name: string) => {
    if (mon && name) mon.known[kind] = name;
  };
  /** Does it hold this item, by what was seen or else by its sheet? */
  const holds = (mon: Mon | null, item: string | undefined) => {
    if (!mon || !item || mon.itemConsumed) return false;
    const s = mons[0].includes(mon) ? 0 : 1;
    return toID(mon.known.item || sets[s]?.find(x => baseSpecies(x.species) === mon.species)?.item) === item;
  };
  const sourceOf = (rest: string[]) => { const of = rest.find(x => x.startsWith('[of]')); return of ? monFor(of.slice(4).trim()) : mover; };
  /** `[from] ability: X` / `[from] item: X` with an optional `[of] ident`: credit the right Pokémon. */
  const creditSource = (subject: Mon | null, rest: string[]) => {
    const from = rest.find(x => x.startsWith('[from]'));
    if (!from) return;
    const ofTag = rest.find(x => x.startsWith('[of]'));
    const owner = ofTag ? monFor(ofTag.slice(4).trim()) : subject;
    const what = from.slice(6).trim();
    if (what.startsWith('ability:')) reveal(owner, 'ability', effectName(what));
    else if (what.startsWith('item:')) reveal(owner, 'item', effectName(what));
  };
  const setHp = (mon: Mon | null, hpStr: string | undefined) => {
    const h = parseHp(hpStr);
    if (!mon || !h) return;
    mon.hp = h.hp;
    if (h.fainted) { mon.fainted = true; mon.hp = 0; }
    if (h.status !== undefined && !h.fainted) mon.status = h.status;
  };
  const snapshot = (): ReplayTurn => ({
    turn,
    field: { ...field },
    sides: [0, 1].map(s => ({
      ...sideState[s],
      mons: mons[s].map(m => ({
        species: m.species, forme: m.forme, slot: m.slot, hp: m.hp, status: m.status, boosts: { ...m.boosts }, fainted: m.fainted,
        brought: m.brought, mega: m.mega, tera: m.tera, itemConsumed: m.itemConsumed, ...(m.revivalUsed ? { revivalUsed: true } : {}), ...(m.lastUsed ? { lastUsed: m.lastUsed } : {}), ...(m.lastMove ? { lastMove: m.lastMove } : {}), ...(m.swapped ? { swapped: m.swapped } : {}), ...(m.slept && m.status === 'slp' ? { slept: m.slept } : {}), ...(m.transformed ? { transformed: true } : {}), ...(m.commanding ? { commanding: true } : {}), protectedLastTurn: m.protectedLastTurn,
        notFirstTurn: m.notFirstTurn, fx: { ...m.fx, throatChopped: m.throatChopUntil >= turn },
        known: { ...m.known, moves: [...m.known.moves] },
      })),
    })) as [ReplaySideState, ReplaySideState],
    actions: [[], []],
    events: [],
  });
  const label = (mon: Mon) => mon.forme || mon.species;

  for (const [n, raw] of lines.entries()) {
    if (!raw.startsWith('|')) continue;
    const parts = raw.slice(1).split('|');
    const cmd = parts[0];
    const args = parts.slice(1);
    const kw = args.filter(a => a.startsWith('['));
    switch (cmd) {
      case 'player': {
        const s = args[0] === 'p2' ? 1 : 0;
        if (args[1]) players[s] = args[1];
        if (args[3]) ratings[s] = Number(args[3]) || null;
        break;
      }
      case 'tier': formatName = args[0]; break;
      case 't:': playedAt ||= Number(args[0]) * 1000 || undefined; break;
      case 'poke': {
        const s = sideOf(args[0]);
        const species = baseSpecies(args[1].split(',')[0]);
        if (!mons[s].some(m => m.species === species)) { mons[s].push(newMon(species)); teams[s].push(species); }
        break;
      }
      case 'showteam': {
        const s = sideOf(args[0]);
        try {
          const team = Teams.unpack(args.slice(1).join('|'));
          if (team?.length) sets[s] = team.map((t: PokemonSet) => ({ ...t, name: t.species }));
        } catch { /* ignore malformed */ }
        break;
      }
      case 'switch': case 'drag': case 'replace': {
        const s = sideOf(args[0]), pos = posOf(args[0]);
        const mon = monFor(args[0], args[1]);
        if (!mon) break;
        const prev = active[s][pos];
        if (cmd !== 'replace') {
          if (prev && prev !== mon) { prev.slot = null; resetVolatiles(prev); }
          if (current && cmd === 'switch' && !movedThisTurn && !afterUpkeep && prev && !prev.fainted) {
            current.actions[s].push({ species: prev.species, position: pos, kind: 'switch', switchTo: mon.species });
            current.events.push(`${players[s] || 'p' + (s + 1)}: ${label(prev)} → ${mon.species}`);
          }
          resetVolatiles(mon);
        }
        active[s][pos] = mon;
        mon.slot = pos;
        mon.brought = true;
        mon.forme = args[1].split(',')[0];
        mon.mega = !!dex.species.get(mon.forme).isMega;
        setHp(mon, args[2]);
        break;
      }
      case 'swap': {
        const s = sideOf(args[0]);
        const [a, b] = active[s];
        active[s] = [b, a];
        if (active[s][0]) active[s][0]!.slot = 0;
        if (active[s][1]) active[s][1]!.slot = 1;
        break;
      }
      case 'detailschange': case '-formechange': {
        const mon = monFor(args[0]);
        if (!mon) break;
        mon.forme = args[1].split(',')[0];
        if (dex.species.get(mon.forme).isMega) mon.mega = true;
        break;
      }
      case '-mega': {
        const mon = monFor(args[0]);
        if (mon) { mon.mega = true; if (args[2]) reveal(mon, 'item', args[2]); pendingMega.add(mon); }
        break;
      }
      case '-terastallize': {
        const mon = monFor(args[0]);
        if (mon) { mon.tera = true; mon.known.tera = args[1]; pendingTera.add(mon); }
        break;
      }
      case 'move': {
        const mon = monFor(args[0]);
        if (!mon) break;
        const move = args[1];
        const from = kw.find(k => k.startsWith('[from]'));
        const own = !from || /lockedmove/i.test(from);
        if (own) {
          const id = toID(move);
          if (!mon.known.moves.some(m => toID(m) === id) && dex.moves.get(id).exists) mon.known.moves.push(dex.moves.get(id).name);
          mon.lastMove = move;
          if (id !== 'struggle') mon.lastUsed = move;
          mon.notFirstTurn = true;
          mover = mon;
          if (id === 'revivalblessing') mon.revivalUsed = true;
          if (mon.fx.chargingMove && toID(mon.fx.chargingMove) === id) mon.fx.chargingMove = '';
          movedThisTurn = true;
          const s = sideOf(args[0]);
          const tgt = args[2] && /^p[12][ab]/.test(args[2]) ? args[2].slice(0, 3) : undefined;
          const tgtMon = tgt ? monFor(args[2]) : null;
          const aimed = tgt && current?.sides[sideOf(args[2])].mons.find(m => m.slot === posOf(args[2]));
          if (id === 'followme' || id === 'ragepowder') drawing.add(mon);
          if (current && !afterUpkeep) {
            if (!current.actions[s].some(a => a.species === mon.species)) {
              current.actions[s].push({
                species: mon.species, position: posOf(args[0]), kind: 'move', move, target: tgt, targetSpecies: aimed ? aimed.species : tgtMon?.species,
                unsure: (!!tgtMon && sideOf(args[2]) !== s && (drawing.has(tgtMon) || current.sides[1 - s].mons.some((m, i) => m.slot !== null && !m.fainted && mons[1 - s][i]?.fainted))) || undefined,
                mega: pendingMega.has(mon) || undefined, tera: pendingTera.has(mon) || undefined, ...(mon.encoredNow ? { forced: true } : {}),
              });
              current.events.push(`${label(mon)}: ${pendingMega.has(mon) ? 'Mega + ' : ''}${pendingTera.has(mon) ? 'Tera + ' : ''}${move}${tgtMon && tgtMon !== mon && kw.every(k => !k.startsWith('[spread]')) ? ' → ' + label(tgtMon) : ''}`);
            }
          }
          mon.acted = true;
        }
        break;
      }
      case 'cant': {
        const mon = monFor(args[0]);
        if (!mon) break;
        mon.notFirstTurn = true;
        mon.acted = true;
        if (args[1] === 'slp') mon.slept = (mon.slept || 0) + 1;
        if (toID(args[1]) === 'recharge') mon.fx.recharging = false;
        movedThisTurn = true;
        if (current && !afterUpkeep) current.events.push(`${label(mon)} couldn't move (${effectName(args[1])})`);
        break;
      }
      case '-damage': case '-heal': case '-sethp': {
        const mon = monFor(args[0]);
        if (mon && kw.includes('[from] move: Revival Blessing')) { mon.fainted = false; mon.status = ''; mon.boosts = {}; }
        setHp(mon, args[1]);
        creditSource(mon, kw);
        break;
      }
      case 'faint': {
        const mon = monFor(args[0]);
        if (mon) { mon.fainted = true; mon.hp = 0; mon.fx = { ...DEFAULT_FX }; for (const m of mons[sideOf(args[0])]) if (m !== mon) m.commanding = undefined; }
        if (mon && current) current.events.push(`${label(mon)} fainted`);
        break;
      }
      case '-status': {
        const mon = monFor(args[0]);
        if (mon) { mon.status = args[1]; mon.slept = 0; if (args[1] === 'slp') mon.fx.drowsy = false; }
        creditSource(mon, kw);
        break;
      }
      case '-curestatus': { const mon = monFor(args[0]); if (mon) mon.status = ''; break; }
      case '-cureteam': { const s = sideOf(args[0]); for (const m of mons[s]) m.status = ''; break; }
      case '-boost': case '-unboost': {
        const mon = monFor(args[0]);
        if (!mon) break;
        const n = Number(args[2]) || 0;
        const stat = args[1];
        mon.boosts[stat] = Math.max(-6, Math.min(6, (mon.boosts[stat] || 0) + (cmd === '-boost' ? n : -n)));
        creditSource(mon, kw);
        break;
      }
      case '-setboost': { const mon = monFor(args[0]); if (mon) mon.boosts[args[1]] = Number(args[2]) || 0; break; }
      case '-clearboost': case '-clearallboost': {
        if (cmd === '-clearallboost') { for (const s of [0, 1]) for (const a of active[s]) if (a) a.boosts = {}; } else { const mon = monFor(args[0]); if (mon) mon.boosts = {}; }
        break;
      }
      case '-clearnegativeboost': {
        const mon = monFor(args[0]);
        if (mon) for (const k of Object.keys(mon.boosts)) if (mon.boosts[k] < 0) mon.boosts[k] = 0;
        break;
      }
      case '-invertboost': { const mon = monFor(args[0]); if (mon) for (const k of Object.keys(mon.boosts)) mon.boosts[k] = -mon.boosts[k]; break; }
      case '-copyboost': {
        const to = monFor(args[0]), from = monFor(args[1]);
        if (to && from) to.boosts = { ...from.boosts };
        break;
      }
      case '-item': {
        const mon = monFor(args[0]);
        reveal(mon, 'item', args[1]);
        if (mon && kw.some(k => /move: (Trick|Switcheroo|Thief|Covet|Bestow)|ability: (Magician|Pickpocket)/.test(k))) mon.swapped = args[1];
        // A new item (Trick, Switcheroo): a Choice item locks from the next move on.
        if (mon) { mon.itemConsumed = false; if (!kw.some(k => /ability: Frisk/.test(k))) mon.lastUsed = undefined; }
        break;
      }
      case '-enditem': {
        const mon = monFor(args[0]);
        if (mon) { reveal(mon, 'item', args[1]); mon.itemConsumed = true; }
        break;
      }
      case '-ability': {
        const mon = monFor(args[0]);
        const of = kw.find(k => k.startsWith('[of]'));
        const from = kw.find(k => k.startsWith('[from]'));
        // "[from] ability: Trace|[of] X": the subject now has args[1] (via Trace); X really has Trace.
        reveal(mon, 'ability', from && /ability: (Trace|Receiver|Power of Alchemy)/.test(from) ? effectName(from.slice(6)) : args[1]);
        if (of && from && /ability:/.test(from)) reveal(monFor(of.slice(4)), 'ability', effectName(from.slice(6)));
        break;
      }
      case '-activate': {
        const mon = monFor(args[0]);
        const eff = effectName(args[1]);
        if (/^ability:/.test(args[1] || '')) reveal(mon, 'ability', eff);
        if (mon && toID(eff) === 'commander') mon.commanding = true;
        // Feint and the like break through a Protect, and the next one is as good as new.
        if (mon && (toID(eff) === 'feint' || kw.includes('[broken]'))) mon.usedProtect = false;
        if (/^item:/.test(args[1] || '')) reveal(mon, 'item', eff);
        if (mon && toID(eff) === 'substitute' && kw.includes('[damage]')) mon.fx.subHp = Math.max(1, Math.round(mon.fx.subHp / 2));
        creditSource(mon, kw);
        break;
      }
      case '-start': {
        const mon = monFor(args[0]);
        if (!mon) break;
        const eff = toID(effectName(args[1]));
        const perish = /^perish(\d)$/.exec(eff);
        if (perish) mon.fx.perish = Number(perish[1]);
        else if (eff === 'encore') { mon.fx.encoreMove = mon.lastMove; mon.fx.encoreTurns = mon.acted ? 4 : 3; mon.encoredNow = !mon.acted; }
        else if (eff === 'throatchop') mon.throatChopUntil = turn + 1;
        else if (eff === 'substitute') mon.fx.subHp = 25;
        else if (eff === 'taunt') mon.fx.taunt = 3;
        else if (eff === 'disable') { mon.fx.disabledMove = args[2] || mon.lastMove; mon.fx.disabledTurns = 4; }
        else if (eff === 'confusion') mon.fx.confused = true;
        else if (eff === 'leechseed') mon.fx.leechSeeded = true;
        else if (eff === 'saltcure') mon.fx.saltCured = true;
        else if (eff === 'yawn') mon.fx.drowsy = true;
        creditSource(mon, kw);
        break;
      }
      case '-end': {
        const mon = monFor(args[0]);
        if (!mon) break;
        const eff = toID(effectName(args[1]));
        if (eff === 'encore') mon.fx.encoreMove = '';
        else if (eff === 'substitute') mon.fx.subHp = 0;
        else if (eff === 'taunt') mon.fx.taunt = 0;
        else if (eff === 'disable') mon.fx.disabledMove = '';
        else if (eff === 'confusion') mon.fx.confused = false;
        else if (eff === 'leechseed') mon.fx.leechSeeded = false;
        else if (eff === 'saltcure') mon.fx.saltCured = false;
        else if (eff === 'yawn') mon.fx.drowsy = false;
        break;
      }
      case '-prepare': {
        const mon = monFor(args[0]);
        if (!mon) break;
        mon.fx.chargingMove = dex.moves.get(args[1]).name || args[1];
        const tgt = args[2] && /^p[12][ab]/.test(args[2]) ? args[2] : '';
        mon.fx.chargingTarget = tgt && tgt[2] === 'b' ? 2 : 1;
        break;
      }
      case '-anim': {
        // A charge move that fired the same turn (Electro Shot in rain, Solar Beam in sun, Power Herb).
        const mon = monFor(args[0]);
        if (mon && mon.fx.chargingMove && toID(mon.fx.chargingMove) === toID(args[1])) {
          mon.fx.chargingMove = '';
          // Its |move| line names no target; this one does.
          const did = current?.actions[sideOf(args[0])].find(a => a.species === mon.species && toID(a.move) === toID(args[1])), aim = args[2] && /^p[12][ab]/.test(args[2]) ? args[2] : '';
          if (did && aim && !did.targetSpecies) { did.target = aim.slice(0, 3); did.targetSpecies = (current!.sides[sideOf(aim)].mons.find(m => m.slot === posOf(aim)) || monFor(aim))?.species; }
        }
        break;
      }
      case '-singleturn': {
        const mon = monFor(args[0]);
        if (mon && PROTECT_MOVES.has(toID(effectName(args[1])))) mon.usedProtect = true;
        break;
      }
      case '-transform': { const mon = monFor(args[0]); if (mon) mon.transformed = true; break; }
      case '-mustrecharge': { const mon = monFor(args[0]); if (mon) mon.fx.recharging = true; break; }
      case '-weather': {
        const w = toID(args[0]);
        if (kw.includes('[upkeep]')) break;
        creditSource(null, kw);
        if (w === 'none' || !w) { field.weather = ''; field.weatherTurns = 0; } else { field.weather = w; field.weatherTurns = PERMANENT_WEATHER.has(w) ? 0 : holds(sourceOf(kw), ROCKS[w]) ? 8 : 5; }
        break;
      }
      case '-fieldstart': {
        const eff = toID(effectName(args[0]));
        creditSource(null, kw);
        if (eff.endsWith('terrain')) { field.terrain = eff; field.terrainTurns = holds(sourceOf(kw), 'terrainextender') ? 8 : 5; }
        else if (eff === 'trickroom') field.trickRoom = 5;
        else if (eff === 'gravity') field.gravity = 5;
        break;
      }
      case '-fieldend': {
        const eff = toID(effectName(args[0]));
        if (eff.endsWith('terrain')) { field.terrain = ''; field.terrainTurns = 0; }
        else if (eff === 'trickroom') field.trickRoom = 0;
        else if (eff === 'gravity') field.gravity = 0;
        break;
      }
      case '-sidestart': case '-sideend': {
        const s = sideOf(args[0]);
        const key = SIDE_KEYS[toID(effectName(args[1]))];
        if (key) sideState[s][key] = cmd !== '-sidestart' ? 0 : key !== 'tailwind' && holds(mover, 'lightclay') ? 8 : SIDE_DURATION[key];
        break;
      }
      case '-swapsideconditions': {
        const [a, b] = sideState;
        sideState[0] = b; sideState[1] = a;
        break;
      }
      case 'upkeep': {
        afterUpkeep = true;
        const tick = (v: number, active: boolean) => (v <= 0 ? 0 : v - 1 > 0 ? v - 1 : active ? 3 : 0);
        for (const s of sideState) for (const k of ['tailwind', 'reflect', 'lightScreen', 'auroraVeil'] as const) s[k] = k === 'tailwind' ? Math.max(0, s[k] - 1) : tick(s[k], true);
        if (field.weather && !PERMANENT_WEATHER.has(field.weather)) field.weatherTurns = tick(field.weatherTurns, true);
        if (field.terrain) field.terrainTurns = tick(field.terrainTurns, true);
        field.trickRoom = Math.max(0, field.trickRoom - 1);
        field.gravity = Math.max(0, field.gravity - 1);
        for (const side of active) for (const m of side) {
          if (!m) continue;
          if (m.fx.encoreMove) { m.fx.encoreTurns -= 1; if (m.fx.encoreTurns <= 0) m.fx.encoreTurns = 1; }
          if (m.fx.taunt > 1) m.fx.taunt -= 1;
          if (m.fx.disabledMove && m.fx.disabledTurns > 1) m.fx.disabledTurns -= 1;
        }
        break;
      }
      case 'turn': {
        turn = Number(args[0]) || turn + 1;
        for (const side of mons) for (const m of side) {
          m.protectedLastTurn = m.slot !== null && m.usedProtect;
          m.usedProtect = m.acted = m.encoredNow = false;
        }
        current = snapshot();
        at.push(n);
        mover = null;
        turns.push(current);
        movedThisTurn = false;
        afterUpkeep = false;
        pendingMega = new Set();
        pendingTera = new Set();
        drawing.clear();
        break;
      }
      case 'win': winner = args[0] || null; break;
    }
  }
  if (!formatId) formatId = toID(formatName.replace(/^\[Gen (\d+)( Champions)?\]\s*/i, (m, g, c) => `gen${g}${c ? 'champions' : ''}`));
  const r: ReplayData = { id: meta.id, formatId, formatName, players, ratings, winner, teams, sets, turns, brought: [0, 1].map(s => mons[s].filter(m => m.brought).map(m => m.species)) as [string[], string[]], playedAt };
  sources.set(r, { lines, at });
  return r;
}

/** A replay or battle room, by link or id: [, id]. */
export const REPLAY_LINK = /(?:^|\/)(?:battle-)?((?:[a-z0-9]+-)?gen\d[a-z0-9]*-\d+(?:-[a-z0-9]+)?)(?:\.json|\.log)?\/?(?:[?#].*)?$/i;
/** The room of a best-of-three, by link or id: [, room, format, number]. */
export const MATCH_LINK = /(?:^|\/)(game-bestof\d+-((?:[a-z0-9]+-)?gen\d[a-z0-9]*)-(\d+))(?:-[a-z0-9]+)?\/?(?:[?#].*)?$/i;

/** Accept a replay URL, a replay id, or a raw log; return the log text and replay id. */
export async function loadReplaySource(source: string): Promise<{ log: string; id?: string; formatId?: string }> {
  const text = source.trim();
  if (text.includes('\n|') || text.startsWith('|')) return { log: text };
  const m = REPLAY_LINK.exec(text);
  if (!m) throw new Error('Paste a Showdown replay link (replay.pokemonshowdown.com/...) or a battle log.');
  const id = m[1].toLowerCase();
  const res = await fetch(`https://replay.pokemonshowdown.com/${id}.json`);
  if (!res.ok) throw Object.assign(new Error(res.status === 404 ? `Showdown has no replay ${id}. A game has one once it's over and uploaded (Share → Upload, or /savereplay in the battle).` : `Could not load replay ${id} (HTTP ${res.status}).`), { status: res.status });
  const data: any = await res.json();
  if (!data?.log) throw new Error('That replay has no battle log.');
  return { log: data.log, id, formatId: data.formatid };
}
