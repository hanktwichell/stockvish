/**
 * What a play is like, for a bot's style to like or dislike: how much damage it does, whether it protects, sets up, gambles
 * and so on. Read off a battle that holds only what the bot knows (brain.ts), the bot being side 0, so nothing here can peek.
 */
import type { PSBattle, PSPokemon } from '../ps.ts';
import { damage, bestHit } from '../engine/eval.ts';
import { isSpread } from '../engine/calc.ts';
import type { MonAction } from '../engine/choices.ts';
import type { BotStyle } from './types.ts';

const ids = (s: string) => new Set(s.split(' '));
export const PROTECTS = ids('protect detect spikyshield kingsshield banefulbunker silktrap burningbulwark obstruct maxguard endure');
const GUARDS = ids('wideguard quickguard matblock craftyshield');
const SETUP = ids('swordsdance nastyplot calmmind dragondance bulkup quiverdance shellsmash bellydrum coil shiftgear irondefense tidyup victorydance geomancy growth workup agility rockpolish filletaway acupressure cosmicpower amnesia acidarmor cottonguard stockpile honeclaws curse autotomize trailblaze poweruppunch decorate coaching howl substitute focusenergy clangoroussoul noretreat tailglow defendorder');
const SPEED = ids('tailwind trickroom');
/** Attacks that slow what they hit. */
const SLOWING = ids('icywind electroweb bulldoze rocktomb mudshot lowsweep stringshot scaryface cottonspore');
const SLEEP = ids('spore sleeppowder hypnosis yawn lovelykiss sing darkvoid grasswhistle');
const DISRUPT = ids('taunt encore disable torment imprison quash haze clearsmog confuseray swagger flatter spite healblock partingshot charm featherdance faketears screech noblerole tearfullook trick switcheroo roar whirlwind dragontail circlethrow perishsong leechseed toxic poisonpowder gastroacid worryseed simplebeam skillswap entrainment');
/** Attacks played for what they do besides the damage. */
const HAMPERING = ids('fakeout snarl nuzzle throatchop upperhand strugglebug lunge breakingswipe spiritbreak saltcure psychicnoise mysticalfire');
const STATUS: Record<string, string> = { willowisp: 'brn', thunderwave: 'par', stunspore: 'par', glare: 'par', toxic: 'tox', poisonpowder: 'psn' };
const HEAL = ids('recover roost softboiled slackoff moonlight morningsun synthesis milkdrink shoreup strengthsap wish rest healorder');
const HEAL_ALL = ids('lifedew junglehealing lunarblessing healpulse floralhealing pollenpuff healbell aromatherapy');
const REDIRECT = ids('followme ragepowder spotlight allyswitch');
const SCREENS = ids('reflect lightscreen auroraveil');
const FIRST_TURN = ids('fakeout firstimpression matblock');
const GAMBLES = ids('suckerpunch focuspunch beatup');

/** Moves we can tell to be pointless at times. */
const KNOWN = [SETUP, SPEED, SLEEP, DISRUPT, HEAL, HEAL_ALL, REDIRECT, SCREENS, new Set(Object.keys(STATUS)), ids('sunnyday raindance sandstorm snowscape hail chillyreception electricterrain grassyterrain mistyterrain psychicterrain')];
/** Does the weather or terrain that's up make this attack better? */
function helpedByWeather(battle: PSBattle, move: any): boolean {
  const w = String(battle.field.weather), sun = w === 'sunnyday' || w === 'desolateland', rain = w === 'raindance' || w === 'primordialsea', snow = w === 'snowscape' || w === 'hail';
  if (w && move.id === 'weatherball' || battle.field.terrain && ['terrainpulse', 'risingvoltage', 'expandingforce', 'grassyglide'].includes(move.id)) return true;
  if (sun) return move.type === 'Fire' || move.id === 'solarbeam' || move.id === 'solarblade';
  if (rain) return move.type === 'Water' || ['thunder', 'hurricane', 'electroshot'].includes(move.id);
  return snow && move.id === 'blizzard';
}

export const alive = (p: PSPokemon | null | undefined): p is PSPokemon => !!p && !p.fainted && p.hp > 0;
const isPsychic = (b: PSBattle, t: PSPokemon) => b.field.terrain === 'psychicterrain' && t.isGrounded();

/** How likely the foes on the field are to take this Pokémon out next turn, 0 to 1; damage short of that counts half. */
export function danger(battle: PSBattle, p: PSPokemon, foes: PSPokemon[]): number {
  let t = 0;
  for (const f of foes) {
    const h = bestHit(battle, f, [p], () => 1);
    if (h) t = Math.max(t, h.ko + (1 - h.ko) * h.frac * 0.5);
  }
  return t;
}

/** What a play is like, each about 0 to 1 for one Pokémon and so up to 2 for both. */
export type Features = Record<Exclude<keyof BotStyle, 'moves'>, number>;
export const NO_FEATURES: Features = { damage: 0, ko: 0, protect: 0, switch: 0, setup: 0, speed: 0, disrupt: 0, heal: 0, weather: 0, redirect: 0, focus: 0, spread: 0, mega: 0, risk: 0, habit: 0 };

/** The chance something goes wrong with a move, stretched so that Hydro Pump is clearly a gamble. */
function riskOf(battle: PSBattle, move: any): number {
  let acc = move.accuracy === true ? 1 : move.accuracy / 100;
  const weather = battle.field.weather;
  if ((['thunder', 'hurricane'].includes(move.id) && weather === 'raindance') || (move.id === 'blizzard' && ['snowscape', 'hail'].includes(weather))) acc = 1;
  let r = acc >= 1 ? 0 : Math.max(0.1, (1 - acc) * 2);
  if (move.recoil || move.hasCrashDamage || move.mindBlownRecoil) r += 0.4;
  if (move.selfdestruct) r += 1;
  if (move.flags?.recharge || move.self?.volatileStatus === 'mustrecharge') r += 0.5;
  if (GAMBLES.has(move.id)) r += 0.4;
  if (move.self?.volatileStatus === 'lockedmove') r += 0.3;
  if (move.willCrit === undefined && move.critRatio > 1) r += 0.1;
  return Math.min(1, r);
}

/** Works out plays' features one after the other; what they share (dangers, each Pokémon's part) is worked out once. */
export class StyleReader {
  private parts = new Map<string, { f: Features; hits: { foe: number; frac: number; ko: number }[]; aim?: number; idle?: boolean }>();
  private foes: PSPokemon[];
  private dangers = new Map<PSPokemon, number>();
  /** `battle`: the bot's own picture of the game, the bot being side 0. */
  constructor(private battle: PSBattle) { this.foes = battle.sides[1].active.filter(alive); }

  dangerOf(p: PSPokemon): number {
    let d = this.dangers.get(p);
    if (d === undefined) this.dangers.set(p, d = alive(p) ? danger(this.battle, p, this.foes) : 0);
    return d;
  }

  private part(a: MonAction) {
    const key = `${a.pos}${a.kind}${a.moveId}${a.target}${!!a.mega}${a.switchTo}`, known = this.parts.get(key);
    if (known) return known;
    const { battle } = this, [side, foeSide] = battle.sides, me: PSPokemon = side.active[a.pos], ally: PSPokemon = side.active[1 - a.pos];
    const f = { ...NO_FEATURES }, out = { f, hits: [] as { foe: number; frac: number; ko: number }[], aim: undefined as number | undefined, idle: false };
    this.parts.set(key, out);
    if (a.kind === 'switch') {
      const to = side.pokemon[a.switchTo! - 1];
      // How much better off the slot is for it: retreating into worse is not being careful.
      f.switch = Math.max(0.1, Math.min(1, 0.2 + this.dangerOf(me) - 0.6 * (to ? this.dangerOf(to) : 0)));
      return out;
    }
    if (a.kind !== 'move' || !me) return out;
    const move = battle.dex.moves.get(a.moveId), id: string = move.id;
    const target: PSPokemon | undefined = a.target ? (a.target > 0 ? foeSide.active[a.target - 1] : side.active[-a.target - 1]) : undefined;
    const late = FIRST_TURN.has(id) && (me.activeMoveActions > 0 || me.activeTurns > 1);
    if (a.mega) f.mega = 1;
    f.risk = riskOf(battle, move);
    if (me.lastMove && me.lastMove.id === id) f.habit = 1;
    if (move.category !== 'Status' && !late) {
      const spread = isSpread(move.target);
      foeSide.active.forEach((foe: PSPokemon, i: number) => {
        if (!alive(foe) || (!spread && (a.target ? a.target !== i + 1 : i > 0))) return;
        const d = damage(battle, me, foe, id, spread && this.foes.length > 1, !!a.tera);
        out.hits.push({ foe: i, frac: d.frac, ko: d.koChance });
      });
      if (spread && this.foes.length > 1 && out.hits.some(h => h.frac > 0)) f.spread = 1;
      if (!spread && a.target && a.target > 0) out.aim = a.target - 1;
      const worked = out.hits.some(h => h.frac > 0);
      if (worked && SLOWING.has(id)) f.speed = 0.5;
      if (worked && HAMPERING.has(id) && !(id === 'fakeout' && target && (isPsychic(battle, target) || target.hasAbility?.(['innerfocus', 'armortail', 'queenlymajesty', 'dazzling'])))) f.disrupt = id === 'fakeout' ? 1 : 0.5;
      if (worked && move.drain) f.heal = 0.6 * (1 - me.hp / me.maxhp) + 0.1;
      if (worked && SETUP.has(id) || worked && move.self?.boosts && Object.values(move.self.boosts).some((x: any) => x > 0)) f.setup = 0.5;
      if (worked && helpedByWeather(battle, move)) f.weather = 0.4;
    }
    const conditions = side.sideConditions;
    if (PROTECTS.has(id)) f.protect = me.volatiles.stall ? 0.3 : 0.4 + 0.6 * this.dangerOf(me);
    else if (GUARDS.has(id)) f.protect = 0.5;
    else if (SETUP.has(id) && move.category === 'Status') f.setup = me.boosts.atk + me.boosts.spa >= 4 || (id === 'substitute' && me.volatiles.substitute) ? 0 : 1;
    else if (id === 'tailwind') f.speed = conditions.tailwind ? 0 : 1;
    else if (id === 'trickroom') f.speed = battle.field.pseudoWeather.trickroom ? 0 : 1;
    else if (SLOWING.has(id) && move.category === 'Status') f.speed = 0.5;
    else if (SLEEP.has(id)) f.disrupt = target && !target.status && !target.volatiles.yawn && foeSide.pokemon.every((p: PSPokemon) => p.status !== 'slp') ? 1 : 0;
    else if (STATUS[id]) f.disrupt = target && target.side !== side && !target.status && target.runStatusImmunity?.(STATUS[id]) !== false ? 1 : 0;
    else if (id === 'leechseed') f.disrupt = target && !target.volatiles.leechseed && !target.hasType('Grass') ? 1 : 0;
    else if (id === 'perishsong') f.disrupt = this.foes.some(p => !p.volatiles.perishsong) ? 1 : 0;
    else if (DISRUPT.has(id)) f.disrupt = (target && (target.side === side || (id === 'taunt' && target.volatiles.taunt) || (id === 'encore' && (target.volatiles.encore || !target.lastMove)) || (id === 'disable' && !target.lastMove))) ? 0 : 1;
    else if (HEAL.has(id)) f.heal = 1.25 * (1 - me.hp / me.maxhp);
    else if (HEAL_ALL.has(id) && move.category === 'Status') f.heal = 1.25 * (1 - (alive(ally) ? ally.hp / ally.maxhp : 1));
    else if (REDIRECT.has(id)) f.redirect = alive(ally) ? 1 : 0;
    else if (id === 'helpinghand') f.redirect = alive(ally) ? 0.6 : 0;
    else if (SCREENS.has(id)) f.protect = conditions[id] ? 0 : 0.7;
    else if (move.weather) f.weather = battle.field.weather === String(move.weather).toLowerCase() ? 0 : 1;
    else if (move.terrain) f.weather = battle.field.terrain === move.terrain ? 0 : 1;
    // Liking a move is no reason to waste it: a second Trick Room would end the first.
    out.idle = move.category === 'Status' && !PROTECTS.has(id) && (['speed', 'disrupt', 'heal', 'weather', 'redirect', 'setup', 'protect'] as const).every(k => !f[k]) && KNOWN.some(k => k.has(id));
    if (HEAL_ALL.has(id) && move.category !== 'Status' && a.target && a.target < 0) f.heal = 1.25 * (1 - (alive(ally) ? ally.hp / ally.maxhp : 1));
    return out;
  }

  /** `actions`: one for each slot, as choices.ts has them. */
  features(actions: MonAction[]): Features {
    const parts = actions.map(a => this.part(a)), f = { ...NO_FEATURES };
    for (const p of parts) for (const k in f) f[k as keyof Features] += p.f[k as keyof Features];
    for (let foe = 0; foe < 2; foe++) {
      const on = parts.flatMap(p => p.hits.filter(h => h.foe === foe));
      if (!on.length) continue;
      const frac = Math.min(1, on.reduce((t, h) => t + h.frac, 0)), miss = on.reduce((t, h) => t * (1 - h.ko), 1);
      f.damage += frac;
      // Two hits that only together take it out.
      f.ko += Math.max(1 - miss, on.length > 1 && frac >= 1 ? 0.7 : 0);
    }
    if (parts.length > 1 && parts[0].aim !== undefined && parts[0].aim === parts[1].aim) f.focus = 1;
    return f;
  }

  /** What a style adds to a play. */
  bonus(style: BotStyle, actions: MonAction[]): number {
    const f = this.features(actions);
    let s = 0;
    for (const k in f) {
      const w = style[k as keyof Features];
      if (!w) continue;
      // Who hates backing off hates it whatever the danger is.
      s += w * (w < 0 && (k === 'switch' || k === 'protect') ? actions.filter(a => k === 'switch' ? a.kind === 'switch' : PROTECTS.has(a.moveId || '')).length : f[k as keyof Features]);
    }
    if (style.moves) for (const a of actions) if (a.kind === 'move' && a.moveId && !this.part(a).idle) s += style.moves[a.moveId] || 0;
    return s;
  }
}

/** What someone coming in brings along: for forced switches, where there's no move to like yet. */
export function arrivalBonus(battle: PSBattle, style: BotStyle, p: PSPokemon, foes: PSPokemon[]): number {
  const hit = bestHit(battle, p, foes, () => 1), kinds = kindsOf(battle, p);
  return (style.damage || 0) * Math.min(1, hit?.frac || 0) + (style.ko || 0) * (hit?.ko || 0) + ((style.switch || 0) + (style.protect || 0)) * 0.5 * (1 - danger(battle, p, foes)) + kindBonus(style, kinds) * 0.5;
}

/** Which kinds of plays a Pokémon's moves allow. */
export function kindsOf(battle: PSBattle, p: PSPokemon): Features {
  const f = { ...NO_FEATURES };
  for (const slot of p.moveSlots) {
    const move = battle.dex.moves.get(slot.id), id: string = move.id, has = (k: keyof Features, v: number) => { f[k] = Math.max(f[k], v); };
    if (SETUP.has(id)) has('setup', move.category === 'Status' ? 1 : 0.4);
    if (SPEED.has(id)) has('speed', 1); else if (SLOWING.has(id)) has('speed', 0.5);
    if (id === 'fakeout' || SLEEP.has(id) || STATUS[id] || DISRUPT.has(id)) has('disrupt', 1); else if (HAMPERING.has(id)) has('disrupt', 0.5);
    if (HEAL.has(id) || HEAL_ALL.has(id)) has('heal', 1);
    if (REDIRECT.has(id)) has('redirect', 1); else if (id === 'helpinghand') has('redirect', 0.5);
    if (GUARDS.has(id) || SCREENS.has(id)) has('protect', 0.7); else if (PROTECTS.has(id)) has('protect', 0.3);
    if (move.weather || move.terrain) has('weather', 1);
    if (isSpread(move.target) && move.category !== 'Status') has('spread', 1);
    if (move.category !== 'Status') has('risk', riskOf(battle, move));
  }
  if (/drought|drizzle|sandstream|snowwarning|surge$/.test(p.ability)) f.weather = 1;
  if (battle.dex.items.get(p.item).megaStone) f.mega = 1;
  return f;
}
export function kindBonus(style: BotStyle, kinds: Features, moves: string[] = []): number {
  let s = 0;
  for (const k in kinds) s += (style[k as keyof Features] || 0) * kinds[k as keyof Features];
  for (const m of moves) s += style.moves?.[m] || 0;
  return s;
}
