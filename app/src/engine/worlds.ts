/**
 * Determinization: turn the user's board (where the opponent's sets and back Pokémon may be
 * unknown) into concrete, fully specified worlds that can be simulated.
 */
import { toID, STATS, type PokemonSet } from '../ps.ts';
import { SetFactory, makeRng, type KnownInfo, type Rng } from '../data/sets.ts';
import type { Board, MonBoard } from './types.ts';
import { orderForBattle, type ConcreteBoard, type ConcreteMon } from './state.ts';

function hasSpread(set: PokemonSet) {
  return STATS.some(s => (set.evs?.[s] || 0) > 0);
}

/** Open sheets don't show stat spreads; fill them from usage data when the paste has none. */
export function completeSet(set: PokemonSet, factory: SetFactory): PokemonSet {
  const s = { ...set, evs: { ...set.evs }, ivs: { ...set.ivs }, moves: [...set.moves], level: 50 };
  if (!s.name) s.name = s.species;
  if (!hasSpread(s)) {
    const likely = factory.likelySet(s.species, { item: s.item, ability: s.ability, moves: s.moves });
    s.evs = likely.evs;
    s.nature = likely.nature;
  }
  return s;
}

/** Pick which Pokémon the opponent brought (actives, revealed and fainted ones first). */
function opponentRoster(mons: MonBoard[], size: number, rng: Rng | null, factory: SetFactory): MonBoard[] {
  const sure = mons.filter(m => m.slot === 0 || m.slot === 1 || m.brought === true || m.fainted || m.hp < 100);
  const maybe = mons.filter(m => !sure.includes(m) && m.brought !== false);
  const out = [...sure];
  const pool = [...maybe];
  while (out.length < size && pool.length) {
    let idx = 0;
    if (rng) {
      // Weight by how popular the species is.
      const w = pool.map(m => 0.05 + (factory.entriesFor(m.species)[0]?.usage || 0));
      let r = rng() * w.reduce((a, b) => a + b, 0);
      idx = w.findIndex(x => (r -= x) <= 0);
      if (idx < 0) idx = 0;
    }
    out.push(pool.splice(idx, 1)[0]);
  }
  return out.slice(0, Math.max(size, sure.length));
}

/**
 * One guess at the set of an opposing Pokémon on closed sheets: the likeliest (no `rng`) or a drawn one, with what was
 * revealed or typed in kept (a full set stays as it is). `used`: items its teammates hold already.
 */
function guessSet(m: MonBoard, team: string[], factory: SetFactory, used: Set<string>, rng: Rng | null): PokemonSet {
  if (m.set?.moves?.length && m.set.item !== undefined && hasSpread(m.set)) return completeSet(m.set, factory);
  const info: KnownInfo = { ...(m.known || {}), team };
  if (m.set) {
    // Partial set typed by the user: treat as revealed info.
    if (m.set.item) info.item = m.set.item;
    if (m.set.ability) info.ability = m.set.ability;
    if (m.set.moves?.length) info.moves = m.set.moves;
  }
  if (m.mega && !info.item) {
    const megaEntry = factory.entriesFor(m.species).find(e => factory.dex.species.get(e.species).isMega);
    if (megaEntry) info.item = factory.dex.species.get(megaEntry.species).requiredItem;
  }
  return rng ? factory.sampleSet(m.species, rng, info, used) : factory.likelySet(m.species, info, used);
}

/** The board with every opposing set drawn, as if their sheet were open: `count` different guesses. */
export function guessedBoards(board: Board, factory: SetFactory, count: number, seed = 1): Board[] {
  const team = board.opp.mons.map(m => m.species);
  return Array.from({ length: count }, (_, i) => {
    const rng = makeRng(seed * 1000 + i + 1), used = new Set<string>();
    const mons = [...board.opp.mons].sort((a, b) => Number(!!b.known?.item) - Number(!!a.known?.item)).map(m => {
      const set = guessSet(m, team, factory, used, rng);
      if (set.item) used.add(toID(set.item));
      return { m, set };
    });
    return { ...board, sheets: 'open', opp: { ...board.opp, mons: board.opp.mons.map(m => ({ ...m, set: mons.find(x => x.m === m)!.set })) } };
  });
}

export function buildWorlds(board: Board, factory: SetFactory, count: number, seed = 1): ConcreteBoard[] {
  const pickedSize = 4;
  const myMons = board.mine.mons.filter(m => m.brought !== false);
  const mineChosen = myMons.length > pickedSize ? [
    ...myMons.filter(m => m.slot === 0 || m.slot === 1),
    ...myMons.filter(m => !(m.slot === 0 || m.slot === 1) && (m.brought || m.fainted)),
  ].slice(0, pickedSize) : myMons;
  if (mineChosen.length < 1) throw new Error('Add your team (and mark which 4 you brought).');
  const mine: ConcreteMon[] = mineChosen.map(m => {
    if (!m.set) throw new Error(`Your ${m.species} needs a full set (paste your team).`);
    return { board: m, set: completeSet(m.set, factory) };
  });
  const worlds: ConcreteBoard[] = [];
  const known = board.sheets === 'open', oppTeam = board.opp.mons.map(m => m.species);
  for (let w = 0; w < count; w++) {
    const rng = w === 0 ? null : makeRng(seed * 1000 + w);
    const roster = opponentRoster(board.opp.mons, pickedSize, rng, factory);
    const used = new Set<string>();
    const opp: ConcreteMon[] = roster.map(m => {
      const set = known && m.set ? completeSet(m.set, factory) : guessSet(m, oppTeam, factory, used, rng);
      if (set.item) used.add(toID(set.item));
      return { board: m, set };
    });
    worlds.push({
      formatId: board.formatId,
      leadTurn: !!board.leadTurn,
      turn: board.turn || 1,
      field: board.field || {},
      sides: [
        { mons: orderForBattle(mine), conditions: board.mine },
        { mons: orderForBattle(opp), conditions: board.opp },
      ],
    });
  }
  return worlds;
}

export function validateBoard(board: Board): string[] {
  const errs: string[] = [];
  for (const [name, side] of [['Your', board.mine], ["Opponent's", board.opp]] as const) {
    const actives = side.mons.filter(m => m.slot === 0 || m.slot === 1);
    if (!actives.length) errs.push(`${name} side has no Pokémon on the field.`);
    const slots = actives.map(m => m.slot);
    if (new Set(slots).size !== slots.length) errs.push(`${name} side has two Pokémon in the same slot.`);
  }
  return errs;
}
