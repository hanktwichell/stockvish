/**
 * Turning a parsed replay into engine inputs: full sets for each side, the Board for any turn from
 * either player's point of view, and matching the engine's ranked plays against what was clicked.
 * Used by the import endpoint and the benchmark.
 */
import { toID, type PokemonSet } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import { logUntil, type ReplayData, type ReplayAction, type ReplayMonState } from '../data/replay.ts';
import type { Board, MonBoard, SideBoard, StatusID } from './types.ts';

/** Full sets per side: the open team sheet if the game had one, else the most likely sets given everything revealed. */
export function inferReplaySets(r: ReplayData, f: SetFactory): [PokemonSet[], PokemonSet[]] {
  const last = r.turns[r.turns.length - 1];
  return [0, 1].map(s => {
    // Open team sheets carry no EVs / SP: fill each spread from usage (keeping the sheet's nature),
    // or every opponent would be simulated with no investment at all.
    if (r.sets[s]) return r.sets[s]!.map(set => hasSpread(set) ? set
      : { ...set, evs: f.likelySpread(set.species, { item: set.item, nature: set.nature }) });
    const used = new Set<string>();
    return r.teams[s].map(species => {
      const seen = last?.sides[s].mons.find(m => m.species === species);
      const known = seen ? { item: seen.known.item || undefined, ability: seen.known.ability || undefined, moves: seen.known.moves, teraType: seen.known.tera || undefined, team: r.teams[s] } : { team: r.teams[s] };
      // Infer from the battle forme when it has its own usage entry (Zamazenta-Crowned, Megas).
      const forme = seen && seen.forme !== species && f.entriesFor(seen.forme).length ? seen.forme : species;
      let set: PokemonSet;
      try { set = f.likelySet(forme, known, used); } catch { set = f.likelySet(species, { team: r.teams[s] }, used); }
      if (set.item) used.add(toID(set.item));
      return set;
    });
  }) as [PokemonSet[], PokemonSet[]];
}

/**
 * The replay with one side's real team in place of a guess at it, so a review never recommends a move that side doesn't
 * run. The team has to be the one played: the same Pokémon, with every move and item the game showed. Otherwise (another
 * version of the team, or somebody else's) the replay comes back as it was.
 */
export function withOwnTeam(r: ReplayData, side: 0 | 1, team: PokemonSet[] | null | undefined): ReplayData {
  if (r.sets[side] || !Array.isArray(team) || !r.turns.length) return r;
  const last = r.turns[r.turns.length - 1].sides[side].mons;
  const sets = r.teams[side].map(sp => team.find(s => s?.species && samePokemon(s.species, sp)));
  if (sets.some(s => !s?.moves?.length)) return r;
  const fits = r.teams[side].every((sp, i) => {
    const seen = last.find(m => m.species === sp)?.known, has = sets[i]!.moves.map(toID);
    return !seen || (seen.moves.every(m => has.includes(toID(m))) && (!seen.item || toID(seen.item) === toID(sets[i]!.item)));
  });
  if (!fits) return r;
  const own = [...r.sets] as ReplayData['sets'];
  own[side] = sets as PokemonSet[];
  return { ...r, sets: own };
}

const hasSpread = (set: PokemonSet) => !!set.evs && Object.values(set.evs).some(v => v > 0);

const baseId = (name: string) => toID(String(name).replace(/-(Mega(-[XYZ])?|Crowned|\*)$/i, ''));
/** Same Pokémon, allowing for formes (Floette vs Floette-Eternal, Charizard-Mega-Y vs Charizard). Species Clause makes this safe within a side. */
export const samePokemon = (a: string, b: string) => {
  const x = baseId(a), y = baseId(b);
  return x === y || x.startsWith(y) || y.startsWith(x);
};

function monBoard(m: ReplayMonState | undefined, species: string, set: PokemonSet | undefined, withSet: boolean, seenCount: number): MonBoard {
  if (!m || !m.brought) {
    return { species, hp: 100, slot: null, brought: seenCount >= 4 ? false : undefined, set: withSet ? set : undefined, known: m ? knownOf(m) : undefined };
  }
  const fx = m.fx;
  const out: MonBoard = {
    species, hp: m.fainted ? 0 : m.hp, status: (m.status || '') as StatusID, fainted: m.fainted, slot: m.slot, brought: true,
    boosts: Object.fromEntries(Object.entries(m.boosts).filter(([, v]) => v)), itemConsumed: m.itemConsumed, mega: m.mega, tera: m.tera,
    protectedLastTurn: m.protectedLastTurn, notFirstTurn: m.notFirstTurn,
  };
  if (m.revivalUsed) out.revivalUsed = true;
  if (withSet) out.set = set && m.swapped ? { ...set, item: m.swapped } : set; else out.known = knownOf(m);
  if (m.lastMove) out.lastMove = m.lastMove;
  if (m.slept) out.slept = m.slept;
  // Locked by a Choice item: what it was seen holding last, else what the sheet says.
  if (m.lastUsed && !m.itemConsumed && /^choice/.test(toID(m.known.item || (withSet && set?.item) || ''))) out.lockedMove = m.lastUsed;
  if (fx.encoreMove) out.encore = { move: fx.encoreMove, turns: fx.encoreTurns || 3 };
  if (fx.subHp > 0) out.substituteHp = fx.subHp;
  if (fx.perish > 0) out.perishCount = fx.perish;
  if (fx.taunt > 0) out.taunted = fx.taunt;
  if (fx.disabledMove) out.disabled = { move: fx.disabledMove, turns: fx.disabledTurns || 4 };
  if (fx.chargingMove) out.charging = { move: fx.chargingMove, target: fx.chargingTarget || 1 };
  for (const k of ['confused', 'leechSeeded', 'saltCured', 'drowsy', 'throatChopped', 'recharging'] as const) if (fx[k]) out[k] = true;
  return out;
}
function knownOf(m: ReplayMonState) {
  return { item: m.known.item || undefined, ability: m.known.ability || undefined, moves: m.known.moves };
}

/** The board at the start of `turn` (1-based) as `me` (0 = p1, 1 = p2) sees it. */
export function boardFromReplay(r: ReplayData, turn: number, me: 0 | 1, sets: [PokemonSet[], PokemonSet[]], sheets: 'open' | 'closed', formatId = r.formatId): Board {
  const snap = r.turns[turn - 1];
  // You know which 4 you brought, so your side's "brought" comes from the whole game, not just this turn.
  const brought = r.brought?.[me] || r.turns[r.turns.length - 1].sides[me].mons.filter(m => m.brought).map(m => m.species);
  const side = (s: 0 | 1, withSets: boolean): SideBoard => {
    const ss = snap.sides[s];
    const everBrought = new Set(s === me ? brought : []);
    const seen = new Set([...ss.mons.filter(m => m.brought).map(m => m.species), ...everBrought]).size;
    return {
      tailwind: ss.tailwind, reflect: ss.reflect, lightScreen: ss.lightScreen, auroraVeil: ss.auroraVeil,
      mons: r.teams[s].map((species, i) => {
        const m = ss.mons.find(x => x.species === species);
        const out = monBoard(m, species, sets[s][i], withSets, seen);
        if (everBrought.has(species) && !m?.brought) out.brought = true;
        return out;
      }),
    };
  };
  // Player 1 is you: from the other side, the two change places in every line.
  const name = (p: string) => (p === 'p1') === (me === 0) ? 'You' : 'Opponent';
  const lines = logUntil(r, turn)?.filter(l => !/^\|(showteam|j|l|c|c:|raw|html|uhtml|inactive)\|/i.test(l)).join('\n')
    .replace(/^\|player\|(p[12])\|.*$/gm, (_, p) => `|player|${p}|${name(p)}|1|`).replace(/^(\|-side(?:start|end)\|(p[12]): )[^|\n]*/gm, (_, head, p) => head + name(p));
  const log = me && lines ? lines.replace(/\bp([12])(?=[ab]?(?:[:|,]|$))/gm, (_, n) => 'p' + (3 - n)) : lines;
  return {
    ...(log ? { log } : {}),
    formatId, sheets, leadTurn: false, turn: snap.turn, field: { ...snap.field },
    mine: side(me, true), opp: side((1 - me) as 0 | 1, sheets === 'open'),
  };
}

/** Does an engine label ("Charizard-Mega-Y: Mega Evolve + Heat Wave (spread)") describe a replay action? */
export function labelMatches(label: string, x: ReplayAction): boolean {
  const [who, ...rest] = label.split(': ');
  if (!samePokemon(who, x.species)) return false;
  if (x.forced) return true; // Encore changed its move: it may have been told anything
  const what = rest.join(': ');
  if (x.kind === 'switch') return what.startsWith('switch to ') && samePokemon(what.slice(10), x.switchTo || '');
  const m = /^(Mega Evolve \+ )?(Terastallize \+ )?(.+?)(?: → (?:ally )?(.+)| \(spread\))?$/.exec(what);
  if (!m || toID(m[3]) !== toID(x.move || '') || !!m[1] !== !!x.mega || !!m[2] !== !!x.tera) return false;
  return !m[4] || !x.targetSpecies || !!x.unsure || samePokemon(m[4], x.targetSpecies);
}

/** Rank (0-based) of the played actions among the engine's plays, or -1 if absent. */
export function rankOfPlayed(best: { labels: string[] }[], actions: ReplayAction[]): number {
  return best.findIndex(a => actions.every(x => a.labels.some(l => labelMatches(l, x))));
}
