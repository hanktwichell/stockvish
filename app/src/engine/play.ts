/**
 * The analysis board: play one turn of a board with chosen plays for both sides and read the
 * battle back into a board, so the user can step through a line like a chess analysis board.
 *
 * The board becomes a battle exactly as for the search (world 0: under closed sheets the
 * opponent's likeliest sets), both choices are made, and the end-of-turn battle is written back
 * onto a copy of the input board: HP, status, boosts, positions, Mega / Tera, items, the effects
 * the board can show (Encore, Substitute, Perish Song...), field and side conditions. A KO'd
 * active Pokémon stays in its slot, fainted; the page asks who replaces it.
 */
import type { PSBattle, PSPokemon } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import type { Board, MonBoard, SideBoard } from './types.ts';
import { createBattle } from './state.ts';
import { buildWorlds, validateBoard } from './worlds.ts';
import { jointActions, describeAction, forcedSwitchChoices, isReviving } from './choices.ts';
import { policyChoice } from './policy.ts';
import { makeRng } from '../data/sets.ts';

export interface TurnOption { choice: string; labels: string[] }
export interface PlayedTurn {
  board: Board;
  /** What happened, in order, in plain words. */
  events: string[];
  /** Slots whose Pokémon fainted and can be replaced: side ('mine' | 'opp') and slot. */
  replace: { side: 'mine' | 'opp'; slot: 0 | 1 }[];
  /**
   * A switch decision the turn stopped at: the options for each side that has to pick, and the
   * stage number (play again with `switches[stage]` set). endOfTurn: replacing KOs after the turn,
   * not a mid-turn switch, so the board is complete apart from the empty slots.
   */
  pending?: {
    stage: number; mine?: TurnOption[]; opp?: TurnOption[]; endOfTurn: boolean;
    /** Sides whose pick is a fainted teammate for Revival Blessing to bring back, not a switch. */
    revive?: { mine?: boolean; opp?: boolean };
    /** The heuristic player's pick for each side that must choose (the least threatened, most threatening replacement). */
    suggested: { mine?: string; opp?: string };
  };
  winner?: 'mine' | 'opp' | 'tie';
}

function battleFor(board: Board, factory: SetFactory, seed: number) {
  const errs = validateBoard(board);
  if (errs.length) throw new Error(errs.join(' '));
  const cb = buildWorlds(board, factory, 1, (board.turn || 1) * 31 + 7)[0];
  const battle = createBattle(cb, [seed, 7, 11, 13]);
  // Each Showdown Pokémon's board entry (Showdown reorders side.pokemon on switches).
  const owner = new Map<PSPokemon, MonBoard>();
  battle.sides.forEach((s: any, si: number) => s.pokemon.forEach((p: PSPokemon, k: number) => owner.set(p, cb.sides[si].mons[k].board)));
  return { battle, owner };
}

/** Every legal play for both sides on this board, with readable labels. */
export function turnOptions(board: Board, factory: SetFactory): { mine: TurnOption[]; opp: TurnOption[] } {
  const { battle } = battleFor(board, factory, 1);
  const list = (side: number) => jointActions(battle, side).map(j => ({ choice: j.choice, labels: j.actions.map(a => describeAction(battle, side, a)) }));
  return { mine: list(0), opp: list(1) };
}

/**
 * Play the turn. Whenever a side must pick who comes in (after U-turn, Parting Shot or Eject Button
 * mid-turn, or to replace a KO at the end), the turn stops there and the result lists the choices
 * (`pending`). Calling again with the same seed and one more entry in `switches` replays the same
 * turn and makes those switches in the same battle, so switch-in abilities happen as in a game.
 */
export function playTurn(board: Board, factory: SetFactory, mine: string, opp: string, seed = 1, switches: { mine?: string; opp?: string }[] = []): PlayedTurn {
  const { battle, owner } = battleFor(board, factory, seed);
  const sideOk = (i: number, c: string) => { const ok = battle.sides[i].choose(c); battle.sides[i].clearChoice(); return ok; };
  if (!sideOk(0, mine)) throw new Error(`That play isn't possible on this board (${mine}).`);
  if (!sideOk(1, opp)) throw new Error(`That reply isn't possible on this board (${opp}).`);
  battle.log = [];
  battle.makeChoices(mine, opp);
  const needs = () => [0, 1].map(i => !battle.ended && battle.requestState === 'switch' && !!battle.sides[i].activeRequest?.forceSwitch);
  let stage = 0;
  for (; stage < 8 && needs().some(Boolean) && switches[stage]; stage++) {
    const n = needs(), given = switches[stage];
    const pick = (i: number, c?: string) => {
      if (!n[i]) return '';
      const opts = forcedSwitchChoices(battle, i);
      return c && opts.includes(c) ? c : opts[0];
    };
    battle.makeChoices(pick(0, given.mine), pick(1, given.opp));
  }
  const events = describeLog(battle, battle.log);
  // Replacing KOs (the slots to fill hold fainted Pokémon) rather than U-turn & co. mid-turn.
  const endOfTurn = () => battle.sides.every((side: any, i: number) => !needs()[i]
    || side.activeRequest.forceSwitch.every((f: boolean, slot: number) => !f || side.active[slot]?.fainted));
  const choicesFor = (i: number): TurnOption[] | undefined => {
    if (!needs()[i]) return undefined;
    const side = battle.sides[i];
    return forcedSwitchChoices(battle, i).map(c => ({
      choice: c,
      labels: c.split(', ').map((x, slot) => x.startsWith('switch ') ? `${side.active[slot]?.species.name || 'slot ' + (slot + 1)} ${isReviving(side, slot) ? 'revives' : '→'} ${side.pokemon[Number(x.slice(7)) - 1].species.name}` : '').filter(Boolean),
    }));
  };
  const suggest = (i: number) => (needs()[i] ? policyChoice(battle, i, makeRng(seed * 7 + stage)) : undefined);
  const revives = (i: number) => needs()[i] && battle.sides[i].activeRequest.forceSwitch.some((f: boolean, slot: number) => f && isReviving(battle.sides[i], slot));
  const pending = needs().some(Boolean) ? { stage, mine: choicesFor(0), opp: choicesFor(1), endOfTurn: endOfTurn(), ...(revives(0) || revives(1) ? { revive: { mine: revives(0), opp: revives(1) } } : {}), suggested: { mine: suggest(0), opp: suggest(1) } } : null;
  const reveals = revealsIn(battle.log);

  const out: Board = JSON.parse(JSON.stringify(board));
  const keys = ['mine', 'opp'] as const;
  const replace: PlayedTurn['replace'] = [];
  battle.sides.forEach((s: any, si: number) => {
    const sideOut: SideBoard = out[keys[si]];
    for (const p of s.pokemon as PSPokemon[]) {
      const orig = owner.get(p);
      const i = orig ? board[keys[si]].mons.indexOf(orig) : -1;
      if (i < 0) continue;
      // A KO'd Pokémon is no longer "active" in Showdown but still holds its slot until replaced.
      const slot = s.active.indexOf(p);
      sideOut.mons[i] = readMon(battle, p, orig!, slot >= 0 ? slot as 0 | 1 : null, si === 1 && board.sheets === 'closed', reveals);
      if (p.fainted && slot >= 0 && s.pokemon.some((q: PSPokemon, k: number) => k >= s.active.length && !q.fainted)) {
        replace.push({ side: keys[si], slot: slot as 0 | 1 });
      }
    }
    for (const [id, k] of [['tailwind', 'tailwind'], ['reflect', 'reflect'], ['lightscreen', 'lightScreen'], ['auroraveil', 'auroraVeil']] as const) {
      sideOut[k] = s.sideConditions[id]?.duration || 0;
    }
  });
  const f = battle.field;
  out.field = {
    ...out.field,
    // Ids, as the board's selects use them (sunnyday, grassyterrain...).
    weather: f.weather || '',
    weatherTurns: f.weatherState?.duration || 0,
    terrain: f.terrain || '',
    terrainTurns: f.terrainState?.duration || 0,
    trickRoom: f.pseudoWeather.trickroom?.duration || 0,
    gravity: f.pseudoWeather.gravity?.duration || 0,
  };
  out.leadTurn = false;
  out.turn = (board.turn || 1) + 1;
  const winner = battle.ended ? (battle.winner === battle.sides[0].name ? 'mine' : battle.winner === battle.sides[1].name ? 'opp' : 'tie') : undefined;
  return { board: out, events, replace, ...(pending ? { pending } : {}), ...(winner ? { winner } : {}) };
}

type Reveals = Map<string, { ability?: string; item?: string; moves?: string[] }>;
/** Abilities and items the opponent's Pokémon showed in the log, by name. */
function revealsIn(log: string[]): Reveals {
  const out: Reveals = new Map();
  const get = (ref: string) => { const n = /^p2[ab]?: (.+)$/.exec(ref || '')?.[1]; if (!n) return null; if (!out.has(n)) out.set(n, {}); return out.get(n)!; };
  for (const line of log) {
    const a = line.split('|').slice(1);
    if (a[0] === '-ability') { const r = get(a[1]); if (r) r.ability = a[2]; }
    if (a[0] === 'move' && !a.some(x => x.startsWith('[from]'))) { const r = get(a[1]); if (r) r.moves = [...new Set([...(r.moves || []), a[2]])]; }
    if (a[0] === '-item' || a[0] === '-enditem') { const r = get(a[1]); if (r) r.item = a[2]; }
    const f = a.find(x => x.startsWith('[from] ability: ')), of = a.find(x => x.startsWith('[of] '));
    if (f) { const r = get(of ? of.slice(5) : a[1]); if (r) r.ability = f.slice(16); }
    const fi = a.find(x => x.startsWith('[from] item: '));
    if (fi) { const r = get(of ? of.slice(5) : a[1]); if (r) r.item = fi.slice(13); }
  }
  return out;
}

function readMon(battle: PSBattle, p: PSPokemon, orig: MonBoard, slot: 0 | 1 | null, revealOnly: boolean, reveals: Reveals): MonBoard {
  const v = p.volatiles;
  const m: MonBoard = {
    ...orig,
    hp: p.fainted ? 0 : Math.max(1, Math.round(100 * p.hp / p.maxhp)),
    fainted: !!p.fainted,
    status: (p.status && p.status !== 'fnt' ? p.status : '') as MonBoard['status'],
    boosts: Object.fromEntries(Object.entries(p.boosts).filter(([, x]) => x)),
    slot,
    itemConsumed: !p.item && !!p.set.item && !battle.dex.items.get(p.set.item).megaStone,
    mega: !!p.species.isMega || !!orig.mega,
    tera: !!p.terastallized || !!orig.tera,
    protectedLastTurn: !!v.stall,
    notFirstTurn: p.isActive && p.activeMoveActions > 0,
  };
  if (p.moveSlots.some((x: any) => x.id === 'revivalblessing' && x.pp <= 0)) m.revivalUsed = true;
  if (slot !== null || p.fainted || p.previouslySwitchedIn) m.brought = true;
  for (const k of ['encore', 'substituteHp', 'perishCount', 'taunted', 'disabled', 'leechSeeded', 'saltCured', 'drowsy', 'throatChopped', 'recharging', 'charging', 'confused', 'lockedMove'] as const) delete m[k];
  if (p.isActive && !p.fainted) {
    const name = (id: string) => battle.dex.moves.get(id).name;
    if (v.encore?.move) m.encore = { move: name(v.encore.move), turns: v.encore.duration || 1 };
    if (v.substitute) m.substituteHp = Math.max(1, Math.round(100 * v.substitute.hp / p.maxhp));
    if (v.perishsong) m.perishCount = v.perishsong.duration;
    if (v.taunt) m.taunted = v.taunt.duration || 1;
    if (v.disable?.move) m.disabled = { move: name(v.disable.move), turns: v.disable.duration || 1 };
    if (v.leechseed) m.leechSeeded = true;
    if (v.saltcure) m.saltCured = true;
    if (v.yawn) m.drowsy = true;
    if (v.throatchop) m.throatChopped = true;
    if (v.mustrecharge) m.recharging = true;
    if (v.confusion) m.confused = true;
    if (v.choicelock?.move) m.lockedMove = name(v.choicelock.move);
    if (v.twoturnmove?.move) m.charging = { move: name(v.twoturnmove.move), target: p.lastMoveTargetLoc || 1 };
  }
  if (revealOnly) {
    // Closed sheets: the opponent's set stays unknown; record what this turn showed.
    const known = { ...(orig.known || {}) };
    const r = reveals.get(p.name);
    known.moves = [...new Set([...(known.moves || []), ...(r?.moves || [])])].slice(0, 4);
    if (r?.ability) known.ability = r.ability;
    if (r?.item) known.item = r.item;
    m.known = known;
  }
  return m;
}

/** The turn's Showdown log in plain words: who used what, damage as % of HP, KOs and effects. */
function describeLog(battle: PSBattle, log: string[]): string[] {
  const out: string[] = [];
  const who = (ref: string) => {
    const m = /^p([12])[ab]?: (.+)$/.exec(ref || '');
    return m ? `${m[1] === '1' ? 'Your' : 'Their'} ${m[2]}` : ref;
  };
  const low = (x: string) => x.replace(/^(Your|Their)/, y => y.toLowerCase());
  const pct = (hp: string) => {
    if (!hp) return '';
    if (/fnt/.test(hp)) return '0%';
    const [a, b] = hp.split(' ')[0].split('/').map(Number);
    return b ? `${Math.round(100 * a / b)}%` : hp;
  };
  const from = (args: string[]) => { const f = args.find(a => a.startsWith('[from]')); return f ? ` (${f.slice(6).trim().replace(/^(item|ability|move): /, '')})` : ''; };
  // After |split| Showdown writes a private copy (exact HP) and a public one; keep the private one.
  let split = 0;
  for (const line of log) {
    const a = line.split('|').slice(1);
    const [cmd] = a;
    if (cmd === 'split') { split = 2; continue; }
    if (split && split-- === 1) continue;
    switch (cmd) {
      case 'move': out.push(`${who(a[1])} used ${a[2]}${a[3] && !/^\[/.test(a[3]) && a[3] !== a[1] ? ` → ${who(a[3]).replace(/^(Your|Their)/, x => x.toLowerCase())}` : ''}${a.some(x => x.startsWith('[spread]')) ? ' (spread)' : ''}`); break;
      case 'switch': case 'drag': out.push(`${who(a[1])} came in`); break;
      case '-damage': out.push(`  ${who(a[1])} → ${pct(a[2])}${from(a)}`); break;
      case '-heal': if (a.includes('[from] move: Revival Blessing')) { out.push(`  ${who(a[1])} was revived with ${pct(a[2])}`); break; }
        out.push(`  ${who(a[1])} healed to ${pct(a[2])}${from(a)}`); break;
      case 'faint': out.push(`  ${who(a[1])} fainted`); break;
      case '-crit': out.push(`  critical hit on ${who(a[1])}`); break;
      case '-supereffective': out.push(`  super effective on ${low(who(a[1]))}`); break;
      case '-resisted': out.push(`  not very effective on ${low(who(a[1]))}`); break;
      case '-immune': out.push(`  ${who(a[1])} is immune`); break;
      case '-miss': out.push(`  missed ${low(who(a[2] || ''))}`); break;
      case '-fail': out.push(`  it failed`); break;
      case '-activate': if (/Protect|Detect|Spiky Shield|King's Shield|Baneful|Silk Trap|Burning Bulwark/.test(a[2] || '')) out.push(`  ${who(a[1])} protected itself`); break;
      case '-boost': case '-unboost': out.push(`  ${who(a[1])} ${a[2]} ${cmd === '-boost' ? '+' : '−'}${a[3]}${from(a)}`); break;
      case '-status': out.push(`  ${who(a[1])} is ${({ brn: 'burned', par: 'paralyzed', slp: 'asleep', psn: 'poisoned', tox: 'badly poisoned', frz: 'frozen' } as Record<string, string>)[a[2]] || a[2]}${from(a)}`); break;
      case 'cant': out.push(`${who(a[1])} couldn't move (${(a[2] || '').replace(/^move: /, '')})`); break;
      case '-weather': if (a[1] !== 'none' && !a.includes('[upkeep]')) out.push(`  ${({ SunnyDay: 'Sun', RainDance: 'Rain', Sandstorm: 'Sandstorm', Snowscape: 'Snow' } as Record<string, string>)[a[1]] || a[1]} started${from(a)}`); break;
      case '-fieldstart': out.push(`  ${a[1].replace(/^move: /, '')} started`); break;
      case '-sidestart': out.push(`  ${a[2].replace(/^move: /, '')} on ${/^p1/.test(a[1]) ? 'your' : 'their'} side`); break;
      case '-mega': out.push(`${who(a[1])} Mega Evolved`); break;
      case '-terastallize': out.push(`${who(a[1])} Terastallized (${a[2]})`); break;
      case '-start': if (/Substitute|Encore|Taunt|Perish|confusion|Yawn|Disable/.test(a[2] || '')) out.push(`  ${who(a[1])}: ${a[2].replace(/^move: /, '')}`); break;
      case '-ability': out.push(`  ${who(a[1])}'s ${a[2]}`); break;
      case '-enditem': out.push(`  ${who(a[1])}'s ${a[2]} was used up`); break;
      case 'win': out.push(`${a[1] === battle.sides[0].name ? 'You win' : 'They win'}`); break;
    }
  }
  return out;
}

