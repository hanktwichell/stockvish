/**
 * Live board report: every active attacker's damage against every active foe (plus the Mega /
 * Tera version where one is still available), and the turn's speed order. It runs in a few
 * milliseconds, so the UI refreshes it whenever the board changes. Under closed sheets the
 * opponent's most likely sets are assumed, and their maximum possible Speed is shown too.
 */
import { createBattle, cloneBattle } from './state.ts';
import { estimateDamage, isSpread } from './calc.ts';
import { buildWorlds } from './worlds.ts';
import type { SetFactory } from '../data/sets.ts';
import type { PSBattle, PSPokemon } from '../ps.ts';
import type { Board } from './types.ts';

export interface CalcLine {
  move: string;
  type: string;
  category: string;
  spread: boolean;
  /** Damage as % of the target's max HP. */
  min: number;
  max: number;
  /** Chance to KO from current HP, 0..100 (accuracy included). */
  ko: number;
  effectiveness: number;
  /** Why a hit that does enough damage doesn't KO (Focus Sash, Sturdy, Substitute). */
  note?: string;
}
export interface MatchupCalc {
  attackerSide: 0 | 1;
  attacker: string;
  defender: string;
  defenderHp: number;
  variant: '' | 'mega' | 'tera';
  lines: CalcLine[];
}
export interface SpeedEntry {
  side: 0 | 1;
  species: string;
  speed: number;
  megaSpeed?: number;
  /** Closed sheets: the fastest this opponent could be (max Speed investment, + nature, same item). */
  maxSpeed?: number;
  priority: { move: string; priority: number }[];
}
export interface BoardReport {
  calcs: MatchupCalc[];
  speed: SpeedEntry[];
  trickRoom: boolean;
  /** Assumed opponent sets (closed sheets) so the user knows what the numbers are based on. */
  assumed: { species: string; item: string; ability: string; nature: string; spe: number; moves: string[] }[];
  notes: string[];
}

const pct = (n: number, p: PSPokemon) => Math.round((n / p.maxhp) * 1000) / 10;

function attackLines(battle: PSBattle, a: PSPokemon, d: PSPokemon, foes: PSPokemon[], tera: boolean): CalcLine[] {
  const out: CalcLine[] = [];
  for (const slot of a.moveSlots) {
    const move = battle.dex.moves.get(slot.id);
    if (!move.exists || move.category === 'Status') continue;
    const spread = isSpread(move.target) && foes.length > 1;
    const est = estimateDamage(battle, a, d, move.id, { spread, tera });
    const line: CalcLine = {
      move: move.name, type: move.type, category: move.category, spread,
      min: pct(est.min, d), max: pct(est.max, d), ko: Math.round(est.koChance * 100), effectiveness: est.effectiveness,
    };
    if (est.max >= d.hp && !line.ko) {
      if (d.volatiles['substitute'] && !move.flags['bypasssub']) line.note = 'Substitute';
      else if (d.hp === d.maxhp && d.hasItem('focussash')) line.note = 'Focus Sash';
      else if (d.hp === d.maxhp && d.hasAbility('sturdy')) line.note = 'Sturdy';
    }
    out.push(line);
  }
  return out.sort((x, y) => y.max - x.max);
}

function priorityMoves(battle: PSBattle, p: PSPokemon) {
  const out: { move: string; priority: number }[] = [];
  for (const slot of p.moveSlots) {
    const move = battle.dex.moves.get(slot.id);
    let pr = move.priority;
    if (p.hasAbility('prankster') && move.category === 'Status') pr += 1;
    if (p.hasAbility('galewings') && move.type === 'Flying' && p.hp === p.maxhp) pr += 1;
    if (p.hasAbility('triage') && move.flags['heal']) pr += 3;
    if (move.id === 'grassyglide' && battle.field.isTerrain('grassyterrain')) pr += 1;
    if (pr !== 0) out.push({ move: move.name, priority: pr });
  }
  return out;
}

/** Speed with the stored stat swapped for a hypothetical one, keeping boosts, items, Tailwind and paralysis. */
function speedWith(p: PSPokemon, stored: number) {
  const old = p.storedStats.spe;
  p.storedStats.spe = stored;
  try { return p.getStat('spe', false, false); } finally { p.storedStats.spe = old; }
}

function maxStoredSpeed(battle: PSBattle, p: PSPokemon, champions: boolean) {
  const set = { ...p.set, evs: { ...p.set.evs, spe: champions ? 32 : 252 }, ivs: { ...p.set.ivs, spe: 31 }, nature: 'Jolly' };
  return battle.spreadModify(p.species.baseStats, set).spe;
}

/** The same battle with one Pokémon Mega Evolved, or null if it can't. */
function megaClone(battle: PSBattle, sideIdx: number, pos: number): { battle: PSBattle; mon: PSPokemon } | null {
  const p = battle.sides[sideIdx].active[pos];
  if (!p?.canMegaEvo) return null;
  const clone = cloneBattle(battle);
  const mon = clone.sides[sideIdx].active[pos];
  clone.actions.runMegaEvo(mon);
  return { battle: clone, mon };
}

export function boardReport(board: Board, factory: SetFactory): BoardReport {
  const world = buildWorlds(board, factory, 1)[0];
  const battle = createBattle(world);
  const closed = board.sheets === 'closed';
  const champions = factory.champions;
  const notes: string[] = [];
  const calcs: MatchupCalc[] = [];
  const speed: SpeedEntry[] = [];

  for (const sideIdx of [0, 1] as const) {
    const side = battle.sides[sideIdx];
    const foes = side.foe.active.filter((p: PSPokemon) => p && !p.fainted);
    side.active.forEach((a: PSPokemon, pos: number) => {
      if (!a || a.fainted) return;
      const mega = megaClone(battle, sideIdx, pos);
      for (const d of foes) {
        const base = { attackerSide: sideIdx, attacker: a.species.name, defender: d.species.name, defenderHp: Math.round((d.hp / d.maxhp) * 100) };
        calcs.push({ ...base, variant: '', lines: attackLines(battle, a, d, foes, false) });
        if (mega) {
          const md = mega.battle.sides[1 - sideIdx].active[d.position];
          const mFoes = mega.battle.sides[1 - sideIdx].active.filter((p: PSPokemon) => p && !p.fainted);
          calcs.push({ ...base, attacker: mega.mon.species.name, variant: 'mega', lines: attackLines(mega.battle, mega.mon, md, mFoes, false) });
        } else if (a.canTerastallize && !a.terastallized) {
          calcs.push({ ...base, variant: 'tera', lines: attackLines(battle, a, d, foes, true) });
        }
      }
      const entry: SpeedEntry = { side: sideIdx, species: a.species.name, speed: a.getStat('spe', false, false), priority: priorityMoves(battle, a) };
      if (mega) {
        const ms = mega.mon.getStat('spe', false, false);
        if (ms !== entry.speed) entry.megaSpeed = ms;
      }
      if (closed && sideIdx === 1) {
        const max = speedWith(a, maxStoredSpeed(battle, a, champions));
        if (max > entry.speed) entry.maxSpeed = max;
      }
      speed.push(entry);
    });
  }
  const trickRoom = !!battle.field.getPseudoWeather('trickroom');
  speed.sort((x, y) => trickRoom ? x.speed - y.speed : y.speed - x.speed);
  for (let i = 1; i < speed.length; i++) {
    if (speed[i].speed === speed[i - 1].speed) {
      const who = (e: SpeedEntry) => `${e.side === 0 ? 'your' : 'their'} ${e.species}`;
      notes.push(`Speed tie (${speed[i].speed}): ${who(speed[i - 1])} and ${who(speed[i])} move in random order.`);
    }
  }
  if (closed) notes.push("Opponent damage and Speed assume each one's most likely set from usage stats.");
  const assumed = closed ? world.sides[1].mons.filter(m => m.board.slot === 0 || m.board.slot === 1).map(m => {
    const p = battle.sides[1].pokemon.find((q: PSPokemon) => q.set === m.set || q.set.species === m.set.species);
    return {
      species: m.set.species, item: m.set.item || '', ability: m.set.ability || '', nature: m.set.nature || '',
      spe: p ? p.storedStats.spe : 0, moves: m.set.moves || [],
    };
  }) : [];
  return { calcs, speed, trickRoom, assumed, notes };
}
