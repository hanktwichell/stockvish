/**
 * One player's decisions in a logged game, each with what the fair play check needs: every legal play, what the engine
 * thinks each is worth, how much the engine would play it, how likely a person is to play it, and which one was played.
 *
 * Nobody but the player knows their stat points, and the opponent learns them only bit by bit, so the engine looks at
 * each position more than once, with other guesses at both teams' points (MatchGuesses), and the values are averaged.
 * A play that is only good against one spread doesn't count as "the engine's move".
 */
import { makeRng, type SetFactory } from '../data/sets.ts';
import { logOf, type ReplayData } from '../data/replay.ts';
import type { PokemonSet } from '../ps.ts';
import { boardFromReplay, inferReplaySets, labelMatches, samePokemon } from './replay-board.ts';
import { positionLog, canonicalChoice, labelKey, priorFromPolicy } from './position-log.ts';
import { mergeAnswers, type RustEngine } from './rust-search.ts';
import { MatchEvidence } from './spread-evidence.ts';

export interface DecisionPlay {
  labels: string[];
  /** The player's chances with this play, 0-1; missing if the engine couldn't value it. */
  value?: number;
  /** Share of the engine's mix, 0-1. */
  mix: number;
  /** How likely a person is to play it, 0-1 (the engine's model of human play). */
  human: number;
}
export interface Decision {
  turn: number;
  plays: DecisionPlay[];
  /** Which of `plays` fit what the log shows: one, or several when a Pokémon never got to act or a target is unclear. */
  played: number[];
  /** Everyone acted, so the whole choice is in the log. */
  whole: boolean;
  /** The best play's value, 0-1. */
  best: number;
  /** A Choice item held one of the player's Pokémon to a move. */
  locked: string[];
}
export interface DecisionOptions { looks?: number; ms?: number; seed?: number }

type Sets = [PokemonSet[], PokemonSet[]];

/**
 * Both teams' sets as the player could know them at each decision of a match: open sheets show all but the stat points,
 * and those come out bit by bit from hits and from who moved first, over all its games (spread-evidence.ts). The first
 * look takes everyone's likeliest points so far, the others draw from what is still possible.
 */
export class MatchGuesses {
  private readonly evidence: MatchEvidence | null;
  private readonly sets: Sets[];
  /** Does player 1 of this game have the first game's second team? */
  private readonly crossed: boolean[];
  private readonly draws: number[][][];

  /** `games`: all known games of one match, in order. */
  constructor(games: ReplayData[], factory: SetFactory, looks = 2, seed = 1) {
    const [first] = games, rng = makeRng(seed);
    this.sets = games.map(r => inferReplaySets(r, factory));
    const same = (a: string[], b: string[]) => a.every(x => b.some(y => samePokemon(x, y)));
    this.crossed = games.map(r => { const swapped = same(r.teams[0], first.teams[1]) && same(r.teams[1], first.teams[0]); return swapped && (r.players[0] === first.players[1] || !(same(r.teams[0], first.teams[0]) && same(r.teams[1], first.teams[1]))); });
    this.draws = Array.from({ length: looks }, () => [0, 1].map(() => Array.from({ length: 6 }, () => rng())));
    // Sheets have no points: the evidence starts from what people run on them.
    const shown = first.sets.map((t, s) => t || this.sets[0][s]) as Sets;
    try { this.evidence = new MatchEvidence(games.map(logOf), shown, factory); } catch { this.evidence = null; }
  }

  /** For the decision of `side` at the start of `turn` in game `game` (from 0): the sets of each look. */
  at(game: number, turn: number, side: 0 | 1): Sets[] {
    const sets = this.sets[game], flip = Number(this.crossed[game]), seen = this.evidence?.seen({ upTo: { game: game + 1, turn }, player: (side ^ flip) as 0 | 1 });
    return this.draws.map((draw, look) => sets.map((team, s) => team.map(set => {
      const i = seen?.[s ^ flip].findIndex(x => samePokemon(x.species, set.species)) ?? -1, spreads = seen?.[s ^ flip][i]?.spreads;
      if (!spreads?.length) return set;
      let left = look ? draw[s ^ flip][i] : 0;
      return { ...set, evs: (spreads.find(x => (left -= x.weight) <= 0) || spreads[0]).evs };
    })) as Sets);
  }
}

/** The decision at the start of `turn`, or why it can't be judged. */
export async function decisionAt(engine: RustEngine, r: ReplayData, turn: number, side: 0 | 1, sets: Sets[], factory: SetFactory, o: DecisionOptions = {}): Promise<Decision | { skipped: string }> {
  const snap = r.turns[turn - 1], did = snap.actions[side], sheets = r.sets[1 - side] ? 'open' : 'closed';
  const actors = snap.sides[side].mons.filter(m => m.slot !== null && !m.fainted && !m.commanding).length;
  if (snap.sides.some(s => s.mons.some(m => m.transformed && m.slot !== null))) return { skipped: 'a Pokémon had transformed' };
  if (!did.length) return { skipped: 'nothing in the log' };
  const fits = (labels: string[]) => did.every(x => labels.some(l => labelMatches(l, x)));
  // A Pokémon that never came out: the engine gets one of those left at home in its place, or the player would look a
  // Pokémon short all game, but switching to it isn't one of the plays compared.
  const seen = r.brought?.[side] || [], home = r.teams[side].filter(s => !seen.includes(s)), extra: string[] = [];
  for (let k = seen.length, at = [...(r.id || '')].reduce((a, c) => a + c.charCodeAt(0), Number(side)); k < 4 && home.length; k++) extra.push(home.splice(at % home.length, 1)[0]);
  const toExtra = (labels: string[]) => labels.some(l => extra.some(s => { const to = l.split(': switch to ')[1]; return !!to && samePokemon(to, s); }));
  const answers: any[] = [];
  let locked: string[] = [], human: Record<string, number> = {}, legal: string[][] = [];
  for (const [k, guess] of sets.entries()) {
    const board = boardFromReplay(r, turn, side, guess, sheets);
    for (const m of board.mine.mons) if (extra.includes(m.species)) m.brought = true; else if (!seen.includes(m.species)) m.brought = false;
    const pos = positionLog(board, factory);
    const q = { log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams };
    if (!k) {
      locked = board.mine.mons.filter(m => m.slot !== null && !m.fainted && m.lockedMove).map(m => m.species);
      legal = [...new Map(Object.values(pos.labels).filter(l => !toExtra(l)).map(l => [labelKey(l), l])).values()];
      if (legal.length < 2) return { skipped: 'only one choice' };
      if (!legal.some(fits)) return { skipped: 'the play can\'t be rebuilt' };
      const h = await engine.ask({ op: 'policy', who: 'self', ...q, top: 600 });
      if (h.error || !h.policy) return { skipped: h.error || 'no model of human play' };
      human = priorFromPolicy(pos, 'self', h.policy);
    }
    const a = await engine.ask({ op: 'best', ...q, ms: o.ms ?? 300, seed: (o.seed ?? 1) + 7919 * k, top: 600, plays: Object.keys(pos.labels) });
    if (a.error || !Array.isArray(a.values)) return { skipped: a.error || 'no answer' };
    // Every legal play is valued, not only those the search would look at and the one played: having a value mustn't give away which it was.
    const key = (c: string) => { const l = pos.labels[canonicalChoice(c)] || pos.labels[canonicalChoice(c, false)]; return l && labelKey(l); };
    // The same play can be written two ways (a target that makes no difference): the better value, the shares added up.
    const by = (list: [string, number][], join: (a: number, b: number) => number) => { const m = new Map<string, number>(); for (const [c, v] of list) { const l = key(c); if (l) m.set(l, m.has(l) ? join(m.get(l)!, v) : v); } return [...m]; };
    answers.push({ ...a, values: by(a.values, Math.max), policy: by(a.policy || [], (x, y) => x + y) });
    if (a.value > 0.985 || a.value < 0.015) break; // decided: nothing a second look could change
  }
  const all = mergeAnswers(answers), value = new Map<string, number>(all.values), mix = new Map<string, number>(all.policy);
  const plays = legal.map(labels => { const k = labelKey(labels); return { labels, value: value.get(k), mix: mix.get(k) || 0, human: human[k] || 0 }; });
  return { turn, plays, played: plays.flatMap((p, i) => fits(p.labels) ? [i] : []), whole: did.length >= actors, best: Math.max(...plays.map(p => p.value ?? 0)), locked };
}

/** Does this play take a Pokémon out that a Choice item had locked? */
export const freesChoice = (d: Pick<Decision, 'locked'>, labels: string[]) => labels.some(l => { const [who, what = ''] = l.split(': '); return what.startsWith('switch to ') && d.locked.some(s => samePokemon(s, who)); });
