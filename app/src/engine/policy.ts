/**
 * A fast heuristic player. Used to play out simulated games (rollouts, team testing) and as the
 * "default" action when pruning the search. It scores every option for each active Pokémon from
 * damage calculations and simple tactical rules, then combines the two Pokémon's choices.
 */
import { toID, type PSBattle, type PSPokemon } from '../ps.ts';
import { monOptions, jointChoiceString, forcedSwitchChoices, isReviving, type MonAction } from './choices.ts';
import { damage, bestHit, monValue } from './eval.ts';
import { isSpread } from './calc.ts';
import type { Rng } from '../data/sets.ts';

const SLEEP_MOVES = new Set(['spore', 'sleeppowder', 'hypnosis', 'yawn', 'lovelykiss', 'sing', 'darkvoid', 'grasswhistle']);
const SETUP_MOVES = new Set(['swordsdance', 'nastyplot', 'calmmind', 'dragondance', 'bulkup', 'quiverdance', 'shellsmash', 'bellydrum', 'coil', 'shiftgear', 'irondefense', 'tidyup', 'victorydance', 'geomancy', 'growth', 'workup', 'agility', 'rockpolish', 'filletaway']);
const REDIRECT = new Set(['followme', 'ragepowder', 'spotlight']);
const PROTECTS = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap', 'burningbulwark', 'obstruct', 'maxguard']);
const RECOVERY = new Set(['recover', 'roost', 'softboiled', 'slackoff', 'moonlight', 'morningsun', 'synthesis', 'milkdrink', 'shoreup', 'strengthsap', 'lifedew', 'junglehealing', 'lunarblessing']);

function aliveFoes(battle: PSBattle, sideIdx: number): PSPokemon[] {
  return battle.sides[1 - sideIdx].active.filter((p: PSPokemon) => p && !p.fainted && p.hp > 0);
}
function avgSpeed(mons: PSPokemon[]) {
  if (!mons.length) return 0;
  return mons.reduce((a, p) => a + p.getStat('spe', false, true), 0) / mons.length;
}
/** Highest KO chance any foe has on this Pokémon next turn. */
function threatOn(battle: PSBattle, p: PSPokemon, foes: PSPokemon[]): number {
  let t = 0;
  for (const f of foes) {
    const h = bestHit(battle, f, [p], () => 1);
    if (h) t = Math.max(t, h.ko + (1 - h.ko) * h.frac * 0.5);
  }
  return t;
}

interface Scored { action: MonAction; score: number; targetKo?: { target: number; ko: number } }

function scoreOptions(battle: PSBattle, sideIdx: number, pos: number, options: MonAction[]): Scored[] {
  const side = battle.sides[sideIdx];
  const foeSide = battle.sides[1 - sideIdx];
  const me: PSPokemon = side.active[pos];
  const ally: PSPokemon | undefined = side.active[1 - pos];
  const foes = aliveFoes(battle, sideIdx);
  const myTeam = side.active.filter((p: PSPokemon) => p && !p.fainted);
  const out: Scored[] = [];
  const myThreat = me && !me.fainted ? threatOn(battle, me, foes) : 0;
  const firstTurn = me && me.activeMoveActions === 0 && me.activeTurns <= 1;
  const weAreSlower = avgSpeed(myTeam) < avgSpeed(foes);

  for (const a of options) {
    if (a.kind === 'pass') { out.push({ action: a, score: 0 }); continue; }
    if (a.kind === 'switch') {
      const incoming = side.pokemon[a.switchTo! - 1];
      const inThreat = threatOn(battle, incoming, foes);
      out.push({ action: a, score: 0.25 * (myThreat - inThreat) - 0.15 });
      continue;
    }
    const move = battle.dex.moves.get(a.moveId);
    const id = move.id;
    let s = 0.03;
    let targetKo: Scored['targetKo'];
    const target: PSPokemon | undefined = a.target && a.target > 0 ? foeSide.active[a.target - 1] : undefined;
    if (move.category !== 'Status' && id !== 'fakeout' && id !== 'firstimpression') {
      if (a.target && a.target < 0) {
        s = 0.1; // absorbing ally (Storm Drain, Justified...)
      } else if (isSpread(move.target)) {
        for (const f of foes) {
          const d = damage(battle, me, f, id, foes.length > 1, !!a.tera);
          s += monValue(f) * (d.koChance + (1 - d.koChance) * d.frac * 0.6);
        }
        if (move.target === 'allAdjacent' && ally && !ally.fainted) {
          const d = damage(battle, me, ally, id, true, !!a.tera);
          s -= monValue(ally) * (d.koChance * 1.2 + d.frac * 0.6);
        }
      } else if (target && !target.fainted) {
        const d = damage(battle, me, target, id, false, !!a.tera);
        s += monValue(target) * (d.koChance + (1 - d.koChance) * d.frac * 0.6);
        targetKo = { target: a.target!, ko: d.koChance };
        if (move.priority > 0 && d.koChance > 0.5 && target.getActionSpeed() > me.getActionSpeed()) s += 0.2;
      }
      if (move.flags?.charge && !['solarbeam', 'solarblade'].includes(id)) s *= 0.4;
      if (move.self?.boosts?.spe || (move.secondary?.boosts?.spe && move.secondary.chance === 100)) s += 0.06;
      if (move.secondary?.self?.boosts?.spe) s += 0.06;
      if (id === 'icywind' || id === 'electroweb' || id === 'bulldoze') s += weAreSlower ? 0.15 : 0.05;
    } else if (id === 'fakeout' || id === 'firstimpression') {
      if (!firstTurn || !target) s = -1;
      else {
        const immune = target.hasType('Ghost') && id === 'fakeout' || target.hasAbility(['innerfocus', 'armortail', 'queenlymajesty', 'dazzling']) ||
          (battle.field.terrain === 'psychicterrain' && target.isGrounded());
        const d = damage(battle, me, target, id === 'fakeout' ? 'tackle' : id);
        s = immune ? -0.5 : 0.35 + monValue(target) * 0.25 + d.frac * 0.2 + (id === 'firstimpression' ? d.frac * 0.6 : 0);
      }
    } else if (PROTECTS.has(id)) {
      s = myThreat * 0.55 * monValue(me);
      if (me.volatiles['stall']) s *= 0.15;
      if (firstTurn) s *= 0.6;
    } else if (id === 'tailwind') {
      s = side.sideConditions.tailwind ? -1 : (weAreSlower ? 0.55 : 0.3);
    } else if (id === 'trickroom') {
      const tr = !!battle.field.pseudoWeather.trickroom;
      s = tr ? (weAreSlower ? -1 : 0.25) : (weAreSlower ? 0.7 : -0.3);
    } else if (REDIRECT.has(id)) {
      const allyThreat = ally && !ally.fainted ? threatOn(battle, ally, foes) : 0;
      s = ally && !ally.fainted ? 0.15 + allyThreat * 0.35 * monValue(ally) : -1;
    } else if (id === 'helpinghand') {
      const h = ally && !ally.fainted ? bestHit(battle, ally, foeSide.active, monValue) : null;
      s = h ? 0.08 + h.value * 0.3 : -1;
    } else if (SLEEP_MOVES.has(id)) {
      const sleeping = foeSide.pokemon.some((p: PSPokemon) => p.status === 'slp');
      if (!target || target.status || sleeping || target.hasType('Grass') || target.hasItem('safetygoggles') || target.hasAbility(['insomnia', 'vitalspirit', 'sweetveil', 'overcoat']) ||
        (['electricterrain', 'mistyterrain'].includes(battle.field.terrain) && target.isGrounded())) s = -0.5;
      else s = (id === 'yawn' ? 0.3 : 0.6) * monValue(target) * (move.accuracy === true ? 1 : move.accuracy / 100);
    } else if (id === 'willowisp') {
      s = target && !target.status && !target.hasType('Fire') && target.storedStats.atk > target.storedStats.spa ? 0.4 * monValue(target) * 0.85 : -0.3;
    } else if (id === 'thunderwave' || id === 'nuzzle' || id === 'glare') {
      s = target && !target.status && !target.hasType('Electric') && !(id === 'thunderwave' && target.hasType('Ground')) ? 0.3 * monValue(target) : -0.3;
    } else if (id === 'partingshot') {
      s = target ? 0.3 : 0.1;
    } else if (id === 'taunt' || id === 'encore' || id === 'disable') {
      s = target ? 0.12 : -0.2;
    } else if (id === 'wideguard') {
      s = foes.some(f => f.moveSlots.some((m: any) => isSpread(battle.dex.moves.get(m.id).target))) ? 0.15 : 0;
    } else if (SETUP_MOVES.has(id)) {
      s = (me.boosts.atk + me.boosts.spa >= 2) ? 0.02 : 0.32 * (1 - myThreat);
    } else if (RECOVERY.has(id)) {
      s = (1 - me.hp / me.maxhp) * 0.55;
    } else if (id === 'revivalblessing') {
      // A teammate back at half HP: worth more than most plays, and nothing at all while everyone stands.
      s = side.pokemon.some((p: PSPokemon) => p.fainted) ? 0.5 : -1;
    } else if (['reflect', 'lightscreen', 'auroraveil'].includes(id)) {
      s = side.sideConditions[id] ? -1 : 0.3;
      if (id === 'auroraveil' && !['snowscape', 'hail'].includes(battle.field.weather)) s = -1;
    } else if (move.weather) {
      s = battle.field.weather === toID(move.weather) ? -1 : 0.2;
    } else if (move.terrain) {
      s = battle.field.terrain === toID(move.terrain) ? -1 : 0.15;
    } else if (move.boosts && target) {
      // Stat drops on foes (Snarl handled as damage above): Charm, Feather Dance, Scary Face...
      s = 0.12;
    } else if (id === 'pollenpuff' || id === 'healpulse' || id === 'floralhealing') {
      s = ally && !ally.fainted ? (1 - ally.hp / ally.maxhp) * 0.5 : -1;
    }
    if (a.mega) s += 0.25; // Mega Evolving is almost always right
    if (a.tera && move.category === 'Status') s -= 0.2;
    out.push({ action: a, score: s, targetKo });
  }
  return out;
}

export interface PolicyOptions { temperature?: number; allowSwitch?: boolean }

/** A full choice string for the side's current request. */
export function policyChoice(battle: PSBattle, sideIdx: number, rng: Rng, opts: PolicyOptions = {}): string {
  const side = battle.sides[sideIdx];
  const req = side.activeRequest;
  if (!req || req.wait) return '';
  if (req.teamPreview) return 'default';
  if (req.forceSwitch) {
    const opts2 = forcedSwitchChoices(battle, sideIdx);
    if (opts2.length <= 1) return opts2[0] || 'pass';
    // Prefer the replacement least threatened by and most threatening to the current foes.
    const foes = aliveFoes(battle, sideIdx);
    let best = opts2[0], bestScore = -Infinity;
    for (const c of opts2) {
      let sc = 0;
      c.split(', ').forEach((part, pos) => {
        const i = Number(/^switch (\d+)$/.exec(part)?.[1]);
        if (!i) return;
        const p = side.pokemon[i - 1];
        // Whoever Revival Blessing brings back has half its HP: judge it as it will be.
        const was = isReviving(side, pos) ? { hp: p.hp, fainted: p.fainted, status: p.status } : null;
        if (was) { p.hp = Math.ceil(p.maxhp / 2); p.fainted = false; p.status = ''; }
        const h = bestHit(battle, p, foes, monValue);
        sc += (h?.value || 0) - threatOn(battle, p, foes) * 0.8 + p.hp / p.maxhp * 0.2;
        if (was) Object.assign(p, was);
      });
      sc += rng() * 0.15;
      if (sc > bestScore) { bestScore = sc; best = c; }
    }
    return best;
  }
  const ranked = rankJointChoices(battle, sideIdx, rng, opts);
  return ranked[0]?.choice || 'default';
}

/**
 * Joint choices for a side ranked by the heuristic player (best first): each Pokémon's top options,
 * combined while avoiding double Mega/Tera, duplicate switches, overkill on one target and double Protect.
 */
export function rankJointChoices(battle: PSBattle, sideIdx: number, rng: Rng, opts: PolicyOptions = {}, perMon = 5): { choice: string; score: number }[] {
  const per = monOptions(battle, sideIdx, { allowSwitch: opts.allowSwitch ?? true });
  const temp = opts.temperature ?? 0.08;
  const scored = per.map((options, pos) => scoreOptions(battle, sideIdx, pos, options)
    .map(s => ({ ...s, score: s.score + (temp > 0 ? (rng() - 0.5) * temp * 2 : 0) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, perMon));
  const [l0, l1] = [scored[0] || [], scored[1] || []];
  if (!l1.length) return l0.map(a => ({ choice: jointChoiceString([a.action]), score: a.score }));
  if (!l0.length) return l1.map(b => ({ choice: jointChoiceString([{ kind: 'pass', pos: 0 } as MonAction, b.action]), score: b.score }));
  const out: { choice: string; score: number }[] = [];
  for (const a of l0) {
    for (const b of l1) {
      if (a.action.mega && b.action.mega) continue;
      if (a.action.tera && b.action.tera) continue;
      if (a.action.kind === 'switch' && b.action.kind === 'switch' && a.action.switchTo === b.action.switchTo) continue;
      let sc = a.score + b.score;
      if (a.targetKo && b.targetKo && a.targetKo.target === b.targetKo.target) {
        sc -= Math.min(a.score, b.score) * Math.max(a.targetKo.ko, b.targetKo.ko) * 0.8;
      }
      if (PROTECTS.has(a.action.moveId || '') && PROTECTS.has(b.action.moveId || '')) sc -= 0.15;
      out.push({ choice: jointChoiceString([a.action, b.action]), score: sc });
    }
  }
  return out.sort((x, y) => y.score - x.score);
}

/** The heuristic player's k best joint choices that Showdown accepts, for a side that has a move request. */
export function policyCandidates(battle: PSBattle, sideIdx: number, k: number, rng: Rng): string[] {
  const side = battle.sides[sideIdx];
  const req = side.activeRequest;
  if (!req || req.wait || req.forceSwitch) return [''];
  const out: string[] = [];
  for (const { choice } of rankJointChoices(battle, sideIdx, rng, { temperature: 0 }, 4)) {
    if (out.includes(choice)) continue;
    const ok = side.choose(choice);
    side.clearChoice();
    if (ok) out.push(choice);
    if (out.length >= k) break;
  }
  return out.length ? out : ['default'];
}

/** Play the battle forward with the heuristic policy on both sides. Returns side 0's result. */
export function playout(battle: PSBattle, rng: Rng, maxTurns = 40, temperature = 0.08): { result: number; turns: number } {
  const start = battle.turn;
  let guard = 0;
  while (!battle.ended && battle.turn - start < maxTurns && guard++ < maxTurns * 3) {
    const c0 = policyChoice(battle, 0, rng, { temperature });
    const c1 = policyChoice(battle, 1, rng, { temperature });
    try {
      battle.makeChoices(c0, c1);
    } catch {
      try { battle.makeChoices(); } catch { break; }
    }
    if (battle.log.length > 400) { battle.log = []; battle.sentLogPos = 0; }
  }
  if (battle.ended) return { result: !battle.winner ? 0.5 : battle.winner === battle.sides[0].name ? 1 : 0, turns: battle.turn - start };
  // Unfinished: count remaining material.
  const hp = (side: any) => side.pokemon.reduce((a: number, p: PSPokemon) => a + (p.fainted ? 0 : p.hp / p.maxhp), 0);
  const h0 = hp(battle.sides[0]), h1 = hp(battle.sides[1]);
  return { result: h0 + h1 ? h0 / (h0 + h1) : 0.5, turns: battle.turn - start };
}
