/**
 * A board as a Showdown battle log plus that player's |request|: the position format the Engine
 * project's simulator reads (engine/docs/ENGINE.md, "Browser (WebAssembly)"). A real log only
 * exists for imported games; a board typed in by hand gets a synthetic one.
 *
 * The log is written from the same Showdown battle our own search builds from the board (so both
 * engines see the same position), and it reveals only what the player could have seen: the
 * opponent's species from team preview, and on closed sheets only the board's known moves, item
 * and ability. Durations come out right because the reader counts timers down at each |upkeep|:
 * an effect with r of its D turns left is started D - r upkeeps before the current turn.
 */
import { Battle, STATS, toID, type PSBattle, type PSPokemon, type PokemonSet } from '../ps.ts';
import { exportTeam, type SetFactory } from '../data/sets.ts';
import { getFormat } from '../data/formats.ts';
import { buildWorlds } from './worlds.ts';
import { createBattle, type ConcreteMon } from './state.ts';
import { jointActions, describeAction } from './choices.ts';
import type { Board, MonBoard } from './types.ts';
import { samePokemon } from './replay-board.ts';
import type { MonSpreads } from './spreads-worker.ts';

/** What the engine is asked: `best`'s and `policy`'s message without the op. */
export type EngineQuestion = Pick<EnginePosition, 'log' | 'request' | 'teams' | 'sheets' | 'spreads'>;

export interface EnginePosition {
  /** Protocol lines as player 1 (you) saw them. */
  log: string;
  /** Showdown's |request| for player 1's current decision. */
  request: any;
  /** Showdown exports [yours, theirs]; theirs only on open sheets. */
  teams: [string, string];
  sheets: 'open' | 'closed';
  /** What's likely about the opponent's stat points, where a match or the sheet you gave says something. The Engine takes none from `teams` (spreads-worker.ts). */
  spreads?: MonSpreads[];
  /**
   * Our labels for every legal joint choice, keyed by canonicalChoice(); a second key without
   * targets catches moves one side writes a target for and the other doesn't.
   */
  labels: Record<string, string[]>;
  /** The same for the opponent's joint choices (Showdown strings from their side's view). */
  labelsOpp: Record<string, string[]>;
  /**
   * The opponent's choices keyed by what they do in words (actionWords()), for answers about
   * sets we sampled differently: on closed sheets "move 3" can be another move in the Engine's guess.
   */
  wordsOpp: Record<string, string[]>;
}

/**
 * A joint choice as words, one spelling for both engines: "fakeout 2 | tailwind",
 * "dragondance mega | protect", "switch incineroar". From the Engine's labels
 * ("Fake Out 2, Dragon Dance mega, switch Incineroar") or from our actions.
 */
export function actionWords(engineLabel: string): string {
  return engineLabel.split(',').map(part => {
    const t = part.trim().split(/\s+/);
    if (t[0] === 'switch') return 'switch ' + toID(t.slice(1).join(''));
    const flags: string[] = [];
    let target = '';
    while (t.length > 1 && /^(-?\d+|mega|tera|terastallize)$/i.test(t[t.length - 1])) {
      const x = t.pop()!.toLowerCase();
      if (/^-?\d+$/.test(x)) target = x; else flags.push(x.startsWith('tera') ? 'tera' : x);
    }
    return [toID(t.join('')), target, ...flags.sort()].filter(Boolean).join(' ');
  }).join(' | ');
}

/** The choices whose labels fit, in the engine's own writing: for its `best` op's `plays`, which ranks them in any case. */
export const choicesLike = (pos: Pick<EnginePosition, 'labels'>, fits: (labels: string[]) => boolean) =>
  Object.keys(pos.labels).filter(c => fits(pos.labels[c]));

/** Showdown choice strings in one spelling: "move 1 mega, move 1 2" and "move 1 2 mega" differ only in order. */
export function canonicalChoice(choice: string, withTargets = true): string {
  return choice.split(',').map(part => {
    const t = part.trim().split(/\s+/);
    if (t[0] !== 'move') return t.join(' ');
    const rest = t.slice(2);
    const target = withTargets ? rest.find(x => /^-?\d+$/.test(x)) || '' : '';
    const flags = rest.filter(x => !/^-?\d+$/.test(x)).sort().join('+');
    return ['move', t[1], target, flags].filter(Boolean).join(' ');
  }).join(', ');
}

// Durations as the reader assumes them without a duration-extending item.
const WEATHER_TURNS = 5, TERRAIN_TURNS = 5, ROOM_TURNS = 5, TAILWIND_TURNS = 4, SCREEN_TURNS = 5;

interface Timed { elapsed: number; lines: string[] }

/**
 * A logged game's own lines, fitted to the request: your Pokémon under the names it uses (not their nicknames), and your
 * HP in points where the log of a game that was watched has percentages. It knows what a board leaves out: the turns
 * slept, Protects in a row, hazards, who holds the rock behind the weather.
 */
function ownLog(log: string, battle: PSBattle): string {
  const mine = battle.sides[0].pokemon as PSPokemon[], by = new Map<string, PSPokemon>();
  for (const [, nick, species] of log.matchAll(/^\|(?:switch|drag|replace)\|p1[ab]: ([^|\n]+)\|([^,|\n]+)/gm)) {
    const p = mine.find(x => samePokemon(x.set.species, species));
    if (p && !by.has(nick)) by.set(nick, p);
  }
  return log
    .replace(/^(\|(?:switch|drag|replace)\|p1[ab]: ([^|\n]+)\|[^|\n]*\||\|(?:-damage|-heal|-sethp)\|p1[ab]: ([^|\n]+)\|)(\d+)\/100\b/gm, (all, head, a, b, hp) => { const p = by.get(a || b); return p ? `${head}${Math.max(1, Math.round(hp * p.maxhp / 100))}/${p.maxhp}` : all; })
    .replace(/(p1[ab]?: )([^|\n]+)/g, (all, id, nick) => { const p = by.get(nick); return p ? id + p.name : all; });
}

export function positionLog(board: Board, factory: SetFactory): EnginePosition {
  const [world] = buildWorlds(board, factory, 1, (board.turn || 1) * 31 + 7);
  const battle: PSBattle = createBattle(world);
  const request = battle.sides[0].activeRequest;
  if (!request || request.wait) throw new Error('No decision to make in this position.');
  const dex = factory.dex;
  const format = getFormat(board.formatId);
  const closed = board.sheets === 'closed';

  const L: string[] = [];
  const timed: Timed[] = [];
  const addTimed = (total: number, left: number | undefined, lines: string[]) => {
    const r = Math.max(1, Math.min(total, left || total));
    timed.push({ elapsed: total - r, lines });
  };

  // Which board entry is which battle Pokémon (Species Clause makes species unique per side).
  const sideMons = (si: 0 | 1) => world.sides[si].mons;
  const boardOf = (si: 0 | 1, p: PSPokemon): MonBoard | undefined =>
    sideMons(si).find((m: ConcreteMon) => toID(m.set.species) === toID(p.set.species))?.board;
  const ident = (si: 0 | 1, slot: number, p: PSPokemon) => `p${si + 1}${'ab'[slot]}: ${p.name}`;
  const baseDetails = (p: PSPokemon) => {
    const sp = p.baseSpecies.name;
    return `${sp}, L${p.level}${p.gender && p.gender !== 'N' ? `, ${p.gender}` : ''}`;
  };
  const hpText = (si: 0 | 1, p: PSPokemon) => (p.fainted || p.hp <= 0) ? '0 fnt'
    : si === 0 ? `${p.hp}/${p.maxhp}` : `${Math.max(1, Math.round(p.hp / p.maxhp * 100))}/100`;

  // ---- header and team preview ----
  L.push('|init|battle', '|player|p1|You|1|', '|player|p2|Opponent|2|');
  const teamSets: PokemonSet[][] = [board.mine.mons.map(m => m.set!).filter(Boolean), board.opp.mons.map(m => m.set!).filter(Boolean)];
  const previewSpecies = [board.mine.mons.map(m => m.species), board.opp.mons.map(m => m.species)];
  L.push('|gametype|doubles', '|gen|9', `|tier|${format.name}`, '|clearpoke');
  for (const si of [0, 1] as const) {
    for (const species of previewSpecies[si]) L.push(`|poke|p${si + 1}|${dex.species.get(species).name}, L50|`);
  }
  // As in real VGC logs, |teamsize| after preview is the number each player brings.
  const picked = format.pickedTeamSize || 4;
  L.push(`|teampreview|${picked}`, '|', `|teamsize|p1|${picked}`, `|teamsize|p2|${picked}`, '|start');

  // ---- reveals for one Pokémon while it is on the field ----
  const reveal = (si: 0 | 1, id: string, p: PSPokemon, m: MonBoard | undefined) => {
    const out: string[] = [];
    if (si === 1 && closed && m?.known) {
      if (m.known.ability) out.push(`|-ability|${id}|${dex.abilities.get(m.known.ability).name}`);
      if (m.known.item && !m.itemConsumed && !dex.items.get(m.known.item).megaStone) out.push(`|-item|${id}|${dex.items.get(m.known.item).name}`);
      // [from]move: Sleep Talk shows the move without counting as a move action (keeps Fake Out).
      for (const mv of m.known.moves || []) out.push(`|move|${id}|${dex.moves.get(mv).name}||[from]move: Sleep Talk`);
    }
    if (p.species.isMega || m?.mega) {
      const stone = p.set.item ? dex.items.get(p.set.item).name : '';
      out.push(`|detailschange|${id}|${p.species.name}, L${p.level}${p.gender && p.gender !== 'N' ? `, ${p.gender}` : ''}`);
      out.push(`|-mega|${id}|${p.baseSpecies.name}|${stone}`);
    }
    if (m?.itemConsumed || (!p.item && p.set.item)) {
      const lost = m?.known?.item || p.set.item;
      if (lost) out.push(`|-enditem|${id}|${dex.items.get(lost).name}`);
    }
    if (p.status) out.push(`|-status|${id}|${p.status}`);
    return out;
  };

  // ---- Pokémon seen earlier: switch each in and out first, so it counts as brought and revealed ----
  for (const si of [0, 1] as const) {
    for (const p of battle.sides[si].pokemon as PSPokemon[]) {
      if (p.isActive) continue;
      const m = boardOf(si, p);
      const seen = si === 0 || m?.brought === true || p.fainted;
      if (!seen) continue;
      const id = ident(si, 0, p);
      L.push(`|switch|${id}|${baseDetails(p)}|${hpText(si, p)}`, ...reveal(si, id, p, m));
      if (p.fainted) L.push(`|faint|${id}`);
    }
  }

  // ---- the active Pokémon ----
  const actives: [0 | 1, number, PSPokemon][] = [];
  for (const si of [0, 1] as const) {
    (battle.sides[si].active as PSPokemon[]).forEach((p, slot) => { if (p) actives.push([si, slot, p]); });
  }
  for (const [si, slot, p] of actives) {
    L.push(`|switch|${ident(si, slot, p)}|${baseDetails(p)}|${p.fainted ? '0 fnt' : hpText(si, p)}`);
    // A fallen Mega has used up its side's Mega Evolution all the same.
    if (p.fainted && boardOf(si, p)?.mega) L.push(`|-mega|${ident(si, slot, p)}|${p.baseSpecies.name}|${p.set.item ? dex.items.get(p.set.item).name : ''}`);
    if (p.fainted) L.push(`|faint|${ident(si, slot, p)}`);
  }

  // ---- timed effects: field, sides, and volatiles with a duration ----
  const f = board.field;
  if (f.weather) addTimed(WEATHER_TURNS, f.weatherTurns, [`|-weather|${dex.conditions.get(f.weather).name}`]);
  if (f.terrain) addTimed(TERRAIN_TURNS, f.terrainTurns, [`|-fieldstart|move: ${dex.moves.get(f.terrain).name}`]);
  if (f.trickRoom) addTimed(ROOM_TURNS, f.trickRoom, ['|-fieldstart|move: Trick Room']);
  if (f.gravity) addTimed(ROOM_TURNS, f.gravity, ['|-fieldstart|move: Gravity']);
  ([[board.mine, 'p1: You'], [board.opp, 'p2: Opponent']] as const).forEach(([s, who]) => {
    if (s.tailwind) addTimed(TAILWIND_TURNS, s.tailwind, [`|-sidestart|${who}|move: Tailwind`]);
    if (s.reflect) addTimed(SCREEN_TURNS, s.reflect, [`|-sidestart|${who}|Reflect`]);
    if (s.lightScreen) addTimed(SCREEN_TURNS, s.lightScreen, [`|-sidestart|${who}|move: Light Screen`]);
    if (s.auroraVeil) addTimed(SCREEN_TURNS, s.auroraVeil, [`|-sidestart|${who}|move: Aurora Veil`]);
  });
  const lastTurnLines: string[] = [];
  for (const [si, slot, p] of actives) {
    if (p.fainted) continue;
    const m = boardOf(si, p);
    const id = ident(si, slot, p);
    if (!m) continue;
    if (m.taunted) addTimed(3, typeof m.taunted === 'number' ? m.taunted : 3, [`|-start|${id}|move: Taunt`]);
    if (m.encore) {
      // The encored move is shown in an earlier turn: Encore landing in the same turn as the move
      // counts that turn as one more.
      L.push(`|move|${id}|${dex.moves.get(m.encore.move).name}||[from]lockedmove`);
      addTimed(3, m.encore.turns, [`|-start|${id}|Encore`]);
    }
    if (m.disabled) addTimed(4, m.disabled.turns, [`|-start|${id}|Disable|${dex.moves.get(m.disabled.move).name}`]);
    if (m.drowsy) addTimed(2, 1, [`|-start|${id}|move: Yawn`]);
    if (m.throatChopped) addTimed(2, 1, [`|-start|${id}|Throat Chop`]);
    // Protected last turn: a successful Protect in the last turn before this one.
    if (m.protectedLastTurn) lastTurnLines.push(`|move|${id}|Protect|${id}`, `|-singleturn|${id}|Protect`);
  }

  const maxElapsed = Math.max(lastTurnLines.length ? 1 : 0, ...timed.map(t => t.elapsed));
  // A board set up by hand can still say turn 1 with the game well under way.
  const started = [...board.mine.mons, ...board.opp.mons].some(m => m.fainted || m.notFirstTurn || m.hp < 100);
  const target = Math.max(started ? 2 : 1, board.turn || 1);
  let turn = Math.max(0, target - 1 - maxElapsed);
  L.push(`|turn|${turn}`);
  for (let k = maxElapsed; k >= 1; k--) {
    for (const t of timed) if (t.elapsed === k) L.push(...t.lines);
    if (k === 1) L.push(...lastTurnLines);
    L.push('|', '|upkeep', `|turn|${++turn}`);
  }
  for (const t of timed) if (t.elapsed === 0) L.push(...t.lines);

  // ---- everything else about the active Pokémon, as it stands now ----
  for (const [si, slot, p] of actives) {
    if (p.fainted) continue;
    const m = boardOf(si, p);
    const id = ident(si, slot, p);
    L.push(...reveal(si, id, p, m));
    for (const [stat, v] of Object.entries(p.boosts as Record<string, number>)) {
      if (v > 0) L.push(`|-boost|${id}|${stat}|${v}`);
      if (v < 0) L.push(`|-unboost|${id}|${stat}|${-v}`);
    }
    if (!m) continue;
    if (m.substituteHp) L.push(`|-start|${id}|Substitute`);
    if (m.confused) L.push(`|-start|${id}|confusion`);
    if (m.perishCount) L.push(`|-start|${id}|perish${m.perishCount}`);
    if (m.leechSeeded) L.push(`|-start|${id}|move: Leech Seed`);
    if (m.saltCured) L.push(`|-start|${id}|Salt Cure`);
    if (m.charging) L.push(`|-prepare|${id}|${dex.moves.get(m.charging.move).name}`);
    if (m.recharging) L.push(`|-mustrecharge|${id}`);
    // Locked into a move (Choice item), or simply not its first turn out (Fake Out fails): one move
    // action. Struggle reveals nothing; a locked move is shown as used.
    if (m.lockedMove) L.push(`|move|${id}|${dex.moves.get(m.lockedMove).name}|`);
    // After a charging turn's |-prepare|, another move would end the charge.
    else if (m.notFirstTurn && !m.protectedLastTurn && !m.encore && !m.charging) L.push(`|move|${id}|${m.lastMove ? dex.moves.get(m.lastMove).name : 'Struggle'}|`);
  }
  L.push('|', `|turn|${Math.max(target, turn + 1)}`);

  const labelsFor = (side: 0 | 1) => {
    const out: Record<string, string[]> = {};
    for (const j of jointActions(battle, side)) {
      const text = j.actions.map(a => describeAction(battle, side, a)).filter(Boolean);
      out[canonicalChoice(j.choice)] = text;
      out[canonicalChoice(j.choice, false)] ??= text;
      // With one Pokémon left the engine writes only its choice, and we "move 4, pass".
      const lone = j.choice.split(',').map(p => p.trim()).filter(p => p !== 'pass').join(', ');
      if (lone) { out[canonicalChoice(lone)] ??= text; out[canonicalChoice(lone, false)] ??= text; }
    }
    return out;
  };

  const wordsOpp: Record<string, string[]> = {};
  for (const j of jointActions(battle, 1)) {
    const words = j.actions.filter(a => a.kind !== 'pass').map(a => a.kind === 'switch'
      ? `switch ${toID(battle.sides[1].pokemon[a.switchTo! - 1].species.name)}`
      : [a.moveId, a.target ? String(a.target) : '', a.mega ? 'mega' : '', a.tera ? 'tera' : ''].filter(Boolean).join(' ')).join(' | ');
    wordsOpp[words] = j.actions.map(a => describeAction(battle, 1, a)).filter(Boolean);
  }

  // Points that aren't just the usual ones are known. The usual ones are the app's guess, and the Engine draws its own.
  const spreads: MonSpreads[] = closed ? [] : board.opp.mons.flatMap(({ set }) => {
    if (!set) return [];
    if (set.spreads?.length) return [{ species: set.species, sets: set.spreads }];
    const usual = factory.likelySpread(set.species, { item: set.item, nature: set.nature });
    return !set.evs || STATS.every(k => !set.evs[k]) || STATS.every(k => (set.evs[k] || 0) === (usual[k] || 0)) ? [] : [{ species: set.species, sets: [{ w: 1, evs: set.evs }] }];
  });

  return {
    labels: labelsFor(0),
    labelsOpp: labelsFor(1),
    wordsOpp,
    log: board.log ? ownLog(board.log, battle) : L.join('\n'),
    request,
    teams: [exportTeam(teamSets[0]), closed ? '' : exportTeam(teamSets[1])],
    sheets: board.sheets,
    ...(spreads.length ? { spreads } : {}),
  };
}

/** Team preview as a position: the log up to |teampreview| and Showdown's team-preview request. */
export interface PreviewPosition {
  log: string;
  request: any;
  teams: [string, string];
  sheets: 'open' | 'closed';
  /** Your team in the request's order: the Engine's "team 3426" means lead #3 + #4, back #2 + #6. */
  team: string[];
}

/**
 * `theirs` gives the species (and, on open sheets, the sets the Engine is told). On closed sheets
 * the Engine sees only the six species, as in a real preview.
 */
export function previewPosition(formatId: string, mine: PokemonSet[], theirs: PokemonSet[], sheets: 'open' | 'closed', factory: SetFactory): PreviewPosition {
  const format = getFormat(formatId);
  const dex = factory.dex;
  const b: PSBattle = new Battle({ formatid: format.id, seed: [1, 2, 3, 4] });
  b.setPlayer('p1', { name: 'You', team: mine.map(s => ({ ...s, level: 50 })) });
  b.setPlayer('p2', { name: 'Opponent', team: theirs.map(s => ({ ...s, level: 50 })) });
  const request = b.sides[0].activeRequest;
  if (b.requestState !== 'teampreview' || !request?.teamPreview) throw new Error(`${format.name} has no team preview.`);
  const L = ['|init|battle', '|player|p1|You|1|', '|player|p2|Opponent|2|', '|gametype|doubles', '|gen|9', `|tier|${format.name}`, '|clearpoke'];
  for (const [si, team] of [mine, theirs].entries()) {
    for (const s of team) L.push(`|poke|p${si + 1}|${dex.species.get(s.species).name}, L50|`);
  }
  L.push(`|teampreview|${format.pickedTeamSize || 4}`);
  return {
    log: L.join('\n'),
    request,
    teams: [exportTeam(mine), sheets === 'closed' ? '' : exportTeam(theirs)],
    sheets,
    team: b.sides[0].pokemon.map((p: PSPokemon) => p.species.name),
  };
}

/** A joint play's labels as one key (the same play in every sampled world). */
export const labelKey = (labels: string[]) => labels.join(' / ');

/**
 * The Engine's `policy` answer ([[choice, p, words]...]) as a prior keyed by labelKey: ours by
 * choice string (same sets), theirs by what they do in words, since on closed sheets the Engine's
 * guess at their sets can order moves differently from ours.
 */
export function priorFromPolicy(pos: EnginePosition, who: 'self' | 'opp', policy: [string, number, string?][]): Record<string, number> {
  const prior: Record<string, number> = {};
  for (const [c, p, words] of policy) {
    const l = who === 'self' ? pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)] : pos.wordsOpp[actionWords(words || '')];
    if (l) prior[labelKey(l)] = (prior[labelKey(l)] || 0) + p;
  }
  return prior;
}
