/**
 * Building a live Showdown battle that matches a board state described by the user.
 *
 * The battle is started normally with the active Pokémon leading, and then every piece of
 * state the user gave (HP, status, boosts, field, side conditions, Mega / Tera, items) is written
 * over what the start-of-battle effects produced.
 */
import { Battle, toID, BOOST_IDS, type PokemonSet, type PSBattle, type PSPokemon } from '../ps.ts';
import type { Board, MonBoard, SideBoard } from './types.ts';

export interface ConcreteMon {
  board: MonBoard;
  set: PokemonSet;
}
/** A board with every set filled in (opponent sets sampled / inferred), ready to simulate. */
export interface ConcreteSide {
  /** In battle order: active slot 0, active slot 1, then the bench. */
  mons: ConcreteMon[];
  conditions: SideBoard;
}
export interface ConcreteBoard {
  formatId: string;
  leadTurn: boolean;
  turn: number;
  sides: [ConcreteSide, ConcreteSide];
  field: Board['field'];
}

export function orderForBattle(mons: ConcreteMon[]): ConcreteMon[] {
  const a0 = mons.find(m => m.board.slot === 0);
  const a1 = mons.find(m => m.board.slot === 1);
  const rest = mons.filter(m => m !== a0 && m !== a1);
  // Fill an empty active slot with a fainted Pokémon (no replacements left) or the first bench mon.
  const take = (pred: (m: ConcreteMon) => boolean) => {
    const i = rest.findIndex(pred);
    return i >= 0 ? rest.splice(i, 1)[0] : undefined;
  };
  const s0 = a0 || take(m => !!m.board.fainted || m.board.hp <= 0) || take(() => true);
  const s1 = a1 || take(m => !!m.board.fainted || m.board.hp <= 0) || take(() => true);
  return [s0, s1, ...rest].filter(Boolean) as ConcreteMon[];
}

const silentLog = (b: PSBattle) => { b.log = []; b.sentLogPos = 0; b.inputLog = []; };

export function createBattle(board: ConcreteBoard, seed: number[] = [1, 2, 3, 4]): PSBattle {
  const battle: PSBattle = new Battle({ formatid: board.formatId, seed });
  const [s1, s2] = board.sides;
  battle.setPlayer('p1', { name: 'You', team: s1.mons.map(m => ({ ...m.set })) });
  battle.setPlayer('p2', { name: 'Opponent', team: s2.mons.map(m => ({ ...m.set })) });
  const order = (n: number) => 'team ' + Array.from({ length: n }, (_, i) => i + 1).join('');
  battle.makeChoices(order(s1.mons.length), order(s2.mons.length));
  if (!board.leadTurn) applyBoard(battle, board);
  else applyLeadTurnExtras(battle, board);
  battle.turn = Math.max(1, board.turn || 1);
  silentLog(battle);
  battle.makeRequest('move');
  return battle;
}

/** On the lead turn only a few things can differ from a fresh start. */
function applyLeadTurnExtras(battle: PSBattle, board: ConcreteBoard) {
  board.sides.forEach((side, si) => {
    const psSide = battle.sides[si];
    side.mons.forEach((m, i) => {
      const p = psSide.pokemon[i];
      if (m.board.hp < 100 && m.board.hp > 0) p.sethp(Math.max(1, Math.round(p.maxhp * m.board.hp / 100)));
    });
  });
}

function applyBoard(battle: PSBattle, board: ConcreteBoard) {
  const field = battle.field;
  // Field first, so weather/terrain-dependent abilities (Protosynthesis...) settle afterwards.
  const weather = toID(board.field.weather || '');
  if (weather) {
    if (field.weather !== weather) { field.clearWeather(); field.setWeather(weather, 'debug'); }
    if (field.weatherState) field.weatherState.duration = board.field.weatherTurns || 5;
  } else if (field.weather) field.clearWeather();
  const terrain = toID(board.field.terrain || '');
  if (terrain) {
    if (field.terrain !== terrain) { field.clearTerrain(); field.setTerrain(terrain, 'debug'); }
    if (field.terrainState) field.terrainState.duration = board.field.terrainTurns || 5;
  } else if (field.terrain) field.clearTerrain();
  for (const [id, turns] of [['trickroom', board.field.trickRoom], ['gravity', board.field.gravity]] as const) {
    if (turns && turns > 0) {
      if (!field.pseudoWeather[id]) field.addPseudoWeather(id, battle.sides[0].active[0]);
      if (field.pseudoWeather[id]) field.pseudoWeather[id].duration = turns;
    } else if (field.pseudoWeather[id]) field.removePseudoWeather(id);
  }

  board.sides.forEach((side, si) => {
    const psSide = battle.sides[si];
    const c = side.conditions;
    for (const [id, turns] of [['tailwind', c.tailwind], ['reflect', c.reflect], ['lightscreen', c.lightScreen], ['auroraveil', c.auroraVeil]] as const) {
      if (turns && turns > 0) {
        if (!psSide.sideConditions[id]) psSide.addSideCondition(id, psSide.active[0] || 'debug');
        if (psSide.sideConditions[id]) psSide.sideConditions[id].duration = turns;
      } else if (psSide.sideConditions[id]) psSide.removeSideCondition(id);
    }

    let megaUsed = false;
    let teraUsed = false;
    side.mons.forEach((m, i) => {
      const p: PSPokemon = psSide.pokemon[i];
      const b = m.board;
      if (b.mega && p.canMegaEvo) {
        battle.actions.runMegaEvo(p);
        megaUsed = true;
      }
      if (b.tera && p.canTerastallize) {
        battle.actions.terastallize(p);
        teraUsed = true;
      }
    });
    if (megaUsed) for (const p of psSide.pokemon) { p.canMegaEvo = null; p.canMegaEvoX = null; p.canMegaEvoY = null; }
    if (teraUsed) for (const p of psSide.pokemon) p.canTerastallize = null;

    side.mons.forEach((m, i) => applyMon(battle, psSide.pokemon[i], m));
  });

  // Ordinary weather may have been changed again by a Mega's ability (e.g. Drought); re-assert.
  if (weather && field.weather !== weather) { field.clearWeather(); field.setWeather(weather, 'debug'); }
  if (!weather && field.weather) field.clearWeather();
  if (field.weatherState && weather) field.weatherState.duration = board.field.weatherTurns || 5;
}

function applyMon(battle: PSBattle, p: PSPokemon, m: ConcreteMon) {
  const b = m.board;
  const side = p.side;
  if (b.fainted || b.hp <= 0) {
    if (!p.fainted) {
      p.hp = 0;
      p.fainted = true;
      p.status = 'fnt';
      p.switchFlag = false;
      side.pokemonLeft--;
      side.totalFainted++;
    }
    return;
  }
  p.hp = Math.max(1, Math.min(p.maxhp, Math.round(p.maxhp * b.hp / 100)));

  // Status (written directly so that Lum Berry etc. don't react to it).
  const status = toID(b.status || '');
  if (status !== p.status) {
    p.status = status;
    p.statusState = battle.initEffectState({ id: status, target: p });
    if (status === 'slp') { p.statusState.startTime = 2; p.statusState.time = 2; }
    if (status === 'tox') p.statusState.stage = 0;
  }

  // Boosts exactly as given (overrides Intimidate & co. from the start of the battle).
  for (const id of BOOST_IDS) p.boosts[id] = b.boosts?.[id] || 0;

  // Items: restore anything the start of battle consumed, remove what the user says is gone.
  const setItem = toID(m.set.item);
  if (b.itemConsumed) {
    if (p.item) { p.item = ''; p.itemState = battle.initEffectState({ id: '', target: p }); }
    if (p.hasAbility('unburden') && !p.volatiles['unburden']) p.addVolatile('unburden');
  } else if (!p.item && setItem && !battle.dex.items.get(setItem).megaStone) {
    p.item = setItem;
    p.itemState = battle.initEffectState({ id: setItem, target: p });
    if (p.volatiles['unburden']) delete p.volatiles['unburden'];
  }

  if (p.isActive) {
    // Fake Out / First Impression only work on the first turn out.
    if (b.notFirstTurn) { p.activeMoveActions = 1; p.activeTurns = Math.max(1, p.activeTurns); }
    if (b.protectedLastTurn) {
      p.addVolatile('stall');
    }
    if (b.taunted && !p.volatiles['taunt']) p.addVolatile('taunt');
    if (b.confused && !p.volatiles['confusion']) p.addVolatile('confusion');
    if (b.lockedMove && p.getItem().isChoice) {
      const move = toID(b.lockedMove);
      if (p.moves.includes(move)) {
        p.volatiles['choicelock'] = battle.initEffectState({ id: 'choicelock', target: p, move });
      }
    }
  }
}

/** Fast independent copy of a battle (serialise / restore through a JSON string). */
export function cloneBattle(battle: PSBattle): PSBattle {
  silentLog(battle);
  return Battle.fromJSON(JSON.stringify(battle.toJSON()));
}
export function serializeBattle(battle: PSBattle): string {
  silentLog(battle);
  return JSON.stringify(battle.toJSON());
}
export function restoreBattle(json: string): PSBattle {
  return Battle.fromJSON(json);
}
