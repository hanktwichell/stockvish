/**
 * Deterministic damage estimates computed by Showdown's own damage formula (so every ability,
 * item, field effect and format-specific rule is respected), with the random roll pinned and
 * crits disabled. Any state the formula touches (resist berries etc.) is restored afterwards.
 */
import { toID, type PSBattle, type PSPokemon } from '../ps.ts';
import '../ps-fast.ts';

export interface DamageEstimate {
  /** Damage range in HP across the random roll (85%..100%), already multiplied for multi-hit moves. */
  min: number;
  max: number;
  /** Expected damage including accuracy. */
  expected: number;
  /** Fraction of the target's current HP (expected, capped at 1). */
  frac: number;
  /** Probability of a KO from current HP (accounting for accuracy). */
  koChance: number;
  /** 0 = immune, otherwise the type effectiveness multiplier. */
  effectiveness: number;
}

const NONE: DamageEstimate = { min: 0, max: 0, expected: 0, frac: 0, koChance: 0, effectiveness: 0 };

function snapshot(p: PSPokemon) {
  return {
    item: p.item, itemState: p.itemState, lastItem: p.lastItem, usedItemThisTurn: p.usedItemThisTurn,
    ateBerry: p.ateBerry, hp: p.hp, volatiles: { ...p.volatiles }, boosts: { ...p.boosts },
    abilityState: p.abilityState, ability: p.ability, moveThisTurnResult: p.moveThisTurnResult,
  };
}
function restore(p: PSPokemon, s: ReturnType<typeof snapshot>) {
  Object.assign(p, { ...s, volatiles: s.volatiles, boosts: s.boosts });
}

/** Expected number of hits for multi-hit moves. */
function expectedHits(move: any, attacker: PSPokemon): number {
  if (!move.multihit) return attacker.hasAbility('parentalbond') && move.category !== 'Status' && !move.spreadHit ? 1.25 : 1;
  if (typeof move.multihit === 'number') return move.multihit;
  const [lo, hi] = move.multihit;
  if (attacker.hasAbility('skilllink')) return hi;
  if (attacker.hasItem('loadeddice')) return hi === 5 ? 4.5 : hi;
  if (lo === 2 && hi === 5) return 3.1;
  return (lo + hi) / 2;
}

function accuracyOf(battle: PSBattle, move: any, attacker: PSPokemon, defender: PSPokemon): number {
  if (move.accuracy === true || attacker.hasAbility('noguard') || defender.hasAbility('noguard')) return 1;
  let acc = move.accuracy / 100;
  if (attacker.hasAbility('compoundeyes')) acc *= 1.3;
  if (attacker.hasAbility('hustle') && move.category === 'Physical') acc *= 0.8;
  if (attacker.hasItem('widelens')) acc *= 1.1;
  if (battle.field.pseudoWeather?.gravity) acc *= 5 / 3;
  const weather = battle.field.effectiveWeather?.() || battle.field.weather;
  if ((move.id === 'thunder' || move.id === 'hurricane') && ['raindance', 'primordialsea'].includes(weather)) return 1;
  if (move.id === 'blizzard' && ['snowscape', 'hail'].includes(weather)) return 1;
  const stage = (attacker.boosts.accuracy || 0) - (defender.boosts.evasion || 0);
  if (stage) acc *= stage > 0 ? (3 + Math.min(6, stage)) / 3 : 3 / (3 - Math.max(-6, stage));
  return Math.max(0, Math.min(1, acc));
}

/**
 * Prepare an ActiveMove the way Showdown does before damage (type-changing moves and abilities
 * such as Weather Ball, Tera Blast, Pixilate...).
 */
export function prepareMove(battle: PSBattle, attacker: PSPokemon, defender: PSPokemon, moveId: string, spread = false, tera = false): any {
  const move = battle.dex.getActiveMove(moveId);
  move.spreadHit = spread;
  const prevTera = attacker.terastallized;
  if (tera && attacker.canTerastallize && !prevTera) attacker.terastallized = attacker.canTerastallize;
  const prevActive = battle.activeMove;
  battle.activeMove = move;
  try {
    battle.singleEvent('ModifyType', move, null, attacker, defender, move, move);
    battle.singleEvent('ModifyMove', move, null, attacker, defender, move, move);
    battle.runEvent('ModifyType', attacker, defender, move, move);
    battle.runEvent('ModifyMove', attacker, defender, move, move);
  } catch (e) { if (process.env.VGC_DEBUG) console.error('prepareMove', moveId, e); }
  battle.activeMove = prevActive;
  if (tera && !prevTera) attacker.terastallized = prevTera;
  return move;
}

export interface CalcOptions {
  spread?: boolean;
  /** Assume the attacker Terastallizes first. */
  tera?: boolean;
  /** Assume the attacker Mega Evolves first (handled by caller via a cloned mon; flag only). */
  crit?: boolean;
}

export function estimateDamage(battle: PSBattle, attacker: PSPokemon, defender: PSPokemon, moveId: string, opts: CalcOptions = {}): DamageEstimate {
  if (!attacker || !defender || defender.fainted || !defender.hp) return NONE;
  const baseMove = battle.dex.moves.get(moveId);
  if (!baseMove.exists || baseMove.category === 'Status') return NONE;
  const sa = snapshot(attacker), sd = snapshot(defender);
  const origRandomizer = battle.randomizer, origRandomChance = battle.randomChance, origRandom = battle.random;
  const origActiveMove = battle.activeMove, origActivePokemon = battle.activePokemon, origActiveTarget = battle.activeTarget;
  const origEvent = battle.event;
  const origDepth = battle.eventDepth;
  const origEffect = battle.effect, origEffectState = battle.effectState;
  const prevTera = attacker.terastallized;
  // Some Pokémon write a message for each estimate, and Showdown stops at 1,000 of them: an estimate leaves none.
  const origLog = battle.log.length;
  const roll = 100;
  try {
    battle.randomChance = () => false;
    battle.random = (m?: number, n?: number) => (n === undefined ? (m ? Math.floor((m - 1) / 2) : 0.5) : Math.floor((m! + n - 1) / 2));
    battle.randomizer = (d: number) => battle.trunc(battle.trunc(d * roll) / 100);
    if (opts.tera && attacker.canTerastallize && !prevTera) {
      attacker.terastallized = attacker.canTerastallize;
    }
    const move = prepareMove(battle, attacker, defender, moveId, !!opts.spread);
    if (opts.crit) move.willCrit = true;
    battle.activeMove = move;
    battle.activePokemon = attacker;
    battle.activeTarget = defender;
    const typeMod = defender.runEffectiveness(move);
    const immune = !defender.runImmunity(move, false);
    if (immune) return { ...NONE };

    const hi = battle.actions.getDamage(attacker, defender, move, true);
    if (typeof hi !== 'number') return { ...NONE, effectiveness: hi === false ? 0 : 1 };
    // The roll is applied before STAB/type/etc., so 85% of the max roll is within a point or two.
    const lo = Math.floor(hi * 0.85);
    const hits = expectedHits(move, attacker);
    const min = lo * hits, max = hi * hits;
    const acc = accuracyOf(battle, move, attacker, defender);
    const hp = defender.hp;
    const avg = (min + max) / 2;
    let ko = 0;
    if (min >= hp) ko = 1;
    else if (max >= hp) ko = (max - hp + 1) / (max - min + 1);
    // Focus Sash / Sturdy at full HP.
    if (ko > 0 && hp === defender.maxhp && (defender.hasItem('focussash') || defender.hasAbility('sturdy')) && hits === 1) ko = 0;
    if (ko > 0 && defender.hasAbility('multiscale') === false && defender.volatiles['substitute']) ko = 0;
    return {
      min, max,
      expected: avg * acc,
      frac: Math.min(1, (avg * acc) / Math.max(1, hp)),
      koChance: ko * acc,
      effectiveness: Math.pow(2, typeMod),
    };
  } finally {
    restore(attacker, sa); restore(defender, sd);
    attacker.terastallized = prevTera;
    battle.randomizer = origRandomizer; battle.randomChance = origRandomChance; battle.random = origRandom;
    battle.activeMove = origActiveMove; battle.activePokemon = origActivePokemon; battle.activeTarget = origActiveTarget;
    battle.event = origEvent;
    battle.eventDepth = origDepth;
    battle.effect = origEffect;
    battle.effectState = origEffectState;
    if (battle.log.length > origLog) battle.log.length = origLog;
  }
}

/** Is a move's target a spread target (hits both foes) in doubles? */
export function isSpread(target: string) {
  return target === 'allAdjacentFoes' || target === 'allAdjacent';
}

export function moveData(battle: PSBattle, id: string) {
  return battle.dex.moves.get(toID(id));
}
