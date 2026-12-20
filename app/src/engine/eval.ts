/**
 * Heuristic evaluation of a battle position from side 0's point of view, plus the cached damage
 * lookups it (and the rollout policy) rely on.
 */
import type { PSBattle, PSPokemon } from '../ps.ts';
import { TUNE } from './tuning.ts';
import { estimateDamage, isSpread, type DamageEstimate } from './calc.ts';

const cache = new Map<string, { min: number; max: number; acc: number; eff: number }>();
export function clearDamageCache() { cache.clear(); }

/**
 * The cache key must hold everything that changes a damage roll, or a result depends on what the
 * worker happened to compute before. HP only matters at a few thresholds (full: Multiscale; 1/2:
 * Defeatist, Brine; 1/3: Blaze and friends), except for HP-scaled moves, which add the exact HP.
 */
const HP_MOVES = new Set(['eruption', 'waterspout', 'dragonenergy', 'reversal', 'flail', 'wringout', 'crushgrip', 'hardpress']);
const FIELD_ABILITIES = new Set(['swordofruin', 'beadsofruin', 'tabletsofruin', 'vesselofruin', 'friendguard', 'battery', 'powerspot', 'steelyspirit',
  'flowergift', 'fairyaura', 'darkaura', 'aurabreak', 'neutralizinggas', 'plus', 'minus', 'cloudnine', 'airlock']);
function hpBand(p: PSPokemon): string {
  if (p.hp === p.maxhp) return 'F';
  return p.hp * 2 > p.maxhp ? 'h' : p.hp * 3 > p.maxhp ? 'm' : 'l';
}
function monKey(p: PSPokemon): string {
  const b = p.boosts;
  return `${p.species.id}|${p.ability}|${p.item}|${p.status}|${p.terastallized || ''}|${b.atk}${b.def}${b.spa}${b.spd}${b.spe}${b.accuracy}${b.evasion}|${hpBand(p)}|${p.abilityState?.fallen ?? ''}|${p.volatiles.substitute ? 'S' : ''}${p.volatiles.unburden ? 'U' : ''}${p.volatiles.protosynthesis || p.volatiles.quarkdrive ? 'Q' : ''}${p.volatiles.flashfire ? 'Fl' : ''}${p.volatiles.charge ? 'C' : ''}`;
}
function fieldKey(battle: PSBattle, defender: PSPokemon): string {
  const sc = defender.side.sideConditions;
  // Abilities on the field that change other Pokémon's damage (Ruin abilities, Friend Guard, Battery...).
  let fieldAb = '';
  for (const side of battle.sides) for (const q of side.active) if (q && !q.fainted && FIELD_ABILITIES.has(q.ability)) fieldAb += `${side.n}${q.position}${q.ability},`;
  return `${battle.field.weather}|${battle.field.terrain}|${sc.reflect ? 'R' : ''}${sc.lightscreen ? 'L' : ''}${sc.auroraveil ? 'A' : ''}|${defender.side.totalFainted}|${defender.side.foe.totalFainted}|${fieldAb}|${battle.field.pseudoWeather.gravity ? 'G' : ''}`;
}

/** Cached damage estimate; KO chance recomputed against the defender's current HP. */
export function damage(battle: PSBattle, attacker: PSPokemon, defender: PSPokemon, moveId: string, spread = false, tera = false): DamageEstimate {
  const hpExact = HP_MOVES.has(moveId) ? `${attacker.hp}/${defender.hp}` : '';
  const key = `${monKey(attacker)}>${monKey(defender)}>${moveId}${spread ? 's' : ''}${tera ? 't' : ''}${hpExact}>${fieldKey(battle, defender)}`;
  let c = cache.get(key);
  if (!c) {
    const d = estimateDamage(battle, attacker, defender, moveId, { spread, tera });
    const acc = d.max > 0 && d.expected > 0 ? d.expected / ((d.min + d.max) / 2) : 1;
    c = { min: d.min, max: d.max, acc, eff: d.effectiveness };
    if (cache.size > 200000) cache.clear();
    cache.set(key, c);
  }
  const hp = defender.hp;
  let ko = 0;
  if (c.max > 0) {
    if (c.min >= hp) ko = 1;
    else if (c.max >= hp) ko = (c.max - hp + 1) / (c.max - c.min + 1);
    if (ko > 0 && hp === defender.maxhp && (defender.hasItem('focussash') || defender.hasAbility('sturdy'))) ko = 0;
  }
  const avg = (c.min + c.max) / 2;
  return { min: c.min, max: c.max, expected: avg * c.acc, frac: Math.min(1, (avg * c.acc) / Math.max(1, hp)), koChance: ko * c.acc, effectiveness: c.eff };
}

export interface BestHit { moveId: string; target: number; spread: boolean; value: number; ko: number; frac: number; perTarget: DamageEstimate[] }

/** The attacker's best damaging option against the foe's active Pokémon, measured in "value" units. */
export function bestHit(battle: PSBattle, attacker: PSPokemon, foes: (PSPokemon | null)[], valueOf: (p: PSPokemon) => number): BestHit | null {
  let best: BestHit | null = null;
  const alive = foes.map(f => (f && !f.fainted && f.hp > 0 ? f : null));
  const nAlive = alive.filter(Boolean).length;
  if (!nAlive) return null;
  for (const slot of attacker.moveSlots) {
    if (slot.disabled || slot.pp <= 0) continue;
    const move = battle.dex.moves.get(slot.id);
    if (move.category === 'Status') continue;
    if (move.id === 'fakeout' || move.id === 'firstimpression') continue;
    const spread = isSpread(move.target) && nAlive > 1;
    const charge = move.flags?.charge && !(move.id === 'solarbeam' || move.id === 'solarblade') ? 0.5 : 1;
    const recharge = move.flags?.recharge ? 0.6 : 1;
    if (spread || isSpread(move.target)) {
      let v = 0, ko = 0, fr = 0;
      const per: DamageEstimate[] = [];
      alive.forEach(f => {
        if (!f) return;
        const d = damage(battle, attacker, f, move.id, spread);
        per.push(d);
        v += valueOf(f) * (d.koChance + (1 - d.koChance) * d.frac * 0.6);
        ko = Math.max(ko, d.koChance); fr += d.frac;
      });
      v *= charge * recharge;
      if (!best || v > best.value) best = { moveId: move.id, target: 0, spread: true, value: v, ko, frac: fr, perTarget: per };
    } else {
      alive.forEach((f, i) => {
        if (!f) return;
        const d = damage(battle, attacker, f, move.id, false);
        const v = valueOf(f) * (d.koChance + (1 - d.koChance) * d.frac * 0.6) * charge * recharge;
        if (!best || v > best.value) best = { moveId: move.id, target: i + 1, spread: false, value: v, ko: d.koChance, frac: d.frac, perTarget: [d] };
      });
    }
  }
  return best;
}

const STATUS_FACTOR: Record<string, number> = { brn: 0.82, par: 0.85, slp: 0.7, frz: 0.7, psn: 0.92, tox: 0.86 };

export function monValue(p: PSPokemon): number {
  if (!p || p.fainted || p.hp <= 0) return 0;
  const hpFrac = p.hp / p.maxhp;
  let v = 0.35 + 0.65 * hpFrac;
  if (p.status) {
    let f = STATUS_FACTOR[p.status] ?? 1;
    if (p.status === 'brn') {
      const physical = p.storedStats.atk > p.storedStats.spa;
      f = physical && !p.hasAbility('guts') ? 0.72 : 0.9;
    }
    v *= f;
  }
  if (p.isActive) {
    const vol = p.volatiles;
    // Perish Song: doomed unless it switches out.
    if (vol.perishsong) v *= [0.12, 0.12, 0.45, 0.75, 0.9][Math.min(4, vol.perishsong.duration ?? 4)];
    if (vol.substitute) v += 0.12 * Math.min(1, vol.substitute.hp / Math.max(1, p.maxhp / 4));
    if (vol.leechseed) v -= 0.06;
    if (vol.saltcure) v -= p.hasType(['Water', 'Steel']) ? 0.12 : 0.07;
    if (vol.yawn && !p.status) v *= 0.82;
    if (vol.encore) v *= 0.9;
    if (vol.taunt) v *= 0.97;
    if (vol.mustrecharge) v *= 0.85;
    if (vol.stall) v *= TUNE.stallFactor;
    const b = p.boosts;
    const physical = p.storedStats.atk >= p.storedStats.spa;
    const off = physical ? b.atk : b.spa;
    v *= 1 + Math.max(-0.4, Math.min(0.45, off * (off > 0 ? 0.12 : 0.1)));
    v *= 1 + Math.max(-0.2, Math.min(0.2, b.spe * 0.06));
    v *= 1 + Math.max(-0.2, Math.min(0.2, (b.def + b.spd) * 0.04));
  }
  return v;
}

/** Side 0's advantage in (-1, 1). */
export function evaluate(battle: PSBattle): number {
  if (battle.ended) {
    if (!battle.winner) return 0;
    return battle.winner === battle.sides[0].name ? 1 : -1;
  }
  const [s0, s1] = battle.sides;
  const alive0 = s0.pokemon.filter((p: PSPokemon) => !p.fainted && p.hp > 0);
  const alive1 = s1.pokemon.filter((p: PSPokemon) => !p.fainted && p.hp > 0);
  if (!alive0.length && !alive1.length) return 0;
  if (!alive0.length) return -1;
  if (!alive1.length) return 1;

  const mat0 = alive0.reduce((a: number, p: PSPokemon) => a + monValue(p), 0);
  const mat1 = alive1.reduce((a: number, p: PSPokemon) => a + monValue(p), 0);

  // Immediate threats between the Pokémon on the field, with move order.
  const threat = (side: any, foe: any) => {
    let t = 0;
    for (const a of side.active) {
      if (!a || a.fainted || a.hp <= 0) continue;
      const hit = bestHit(battle, a, foe.active, monValue);
      if (!hit) continue;
      // Moving first matters: a KO before the target acts is worth more.
      let speedFactor = 1;
      if (!hit.spread && hit.target) {
        const target = foe.active[hit.target - 1];
        const faster = a.getActionSpeed() > target.getActionSpeed();
        speedFactor = faster ? 1.15 : 0.85;
      }
      t += hit.value * speedFactor;
    }
    return t;
  };
  const th0 = threat(s0, s1);
  const th1 = threat(s1, s0);

  // Speed control and screens that persist beyond this turn.
  const field = battle.field;
  let fieldScore = 0;
  const avgSpe = (side: any) => {
    const act = side.active.filter((p: PSPokemon) => p && !p.fainted);
    if (!act.length) return 0;
    return act.reduce((a: number, p: PSPokemon) => a + p.getStat('spe', false, true), 0) / act.length;
  };
  const sp0 = avgSpe(s0), sp1 = avgSpe(s1);
  const tw = (side: any) => side.sideConditions.tailwind ? Math.min(3, side.sideConditions.tailwind.duration - 1) : 0;
  // With tailwindFlip on, Tailwind is worth more the more speed matchups it actually turns around
  // (their mon faster than ours, but slower than ours doubled), between 0.5x and 1.5x the base weight.
  const flips = (mine: PSPokemon[], theirs: PSPokemon[]) => {
    if (!TUNE.tailwindFlip || !mine.length || !theirs.length) return 1;
    let n = 0;
    for (const a of mine) for (const b of theirs) {
      const sa = a.getStat('spe', true, true), sb = b.getStat('spe', true, true);
      if (sa <= sb && sa * 2 > sb) n++;
    }
    return 0.5 + n / (mine.length * theirs.length);
  };
  fieldScore += TUNE.speedCtl * (tw(s0) * flips(alive0, alive1) - tw(s1) * flips(alive1, alive0));
  if (field.pseudoWeather.trickroom) {
    const turns = Math.min(3, field.pseudoWeather.trickroom.duration - 1);
    fieldScore += TUNE.speedCtl * turns * Math.sign(sp1 - sp0);
  }
  const screens = (side: any) => ['reflect', 'lightscreen', 'auroraveil'].reduce((a, id) => a + (side.sideConditions[id] ? Math.min(3, side.sideConditions[id].duration - 1) * 0.025 : 0), 0);
  fieldScore += screens(s0) - screens(s1);

  // Terastallization is a once-per-game resource: keeping it in reserve has value.
  const teraLeft = (alive: PSPokemon[]) => (alive.some(p => p.canTerastallize) ? 0.12 : 0);
  fieldScore += teraLeft(alive0) - teraLeft(alive1);

  const raw = (mat0 - mat1) + 0.45 * (th0 - th1) + fieldScore;
  const total = Math.max(2, (alive0.length + alive1.length) / 2 + 1);
  return Math.tanh(1.6 * raw / total);
}
