/**
 * Guided review: a few turns of a reviewed game to play again before seeing the answer.
 *
 * The review's worst turns are partly bad plays and partly the engine misjudging, and picking the worst picks both. So
 * each is searched again for longer, and is a stop only if the play still gives up clear ground. Everything a stop says
 * comes from that second look.
 *
 * Doubles turns are guessing games, so a stop accepts every play the engine can't tell from its best (`ok`).
 */
import type { SetFactory } from '../data/sets.ts';
import type { ReplayData } from '../data/replay.ts';
import { humanPlays, reviewGame, type RustReview } from './review.ts';
import { couldBe, creditOf, GRADES, likeliestPlay, markPlay, RUST_LIMITS, TS_LIMITS, type Grade, type Play } from './grades.ts';
import { classifyMistake, MISTAKE_TEXT, type MistakeKind } from './profile.ts';
import { boardFromReplay, inferReplaySets, samePokemon } from './replay-board.ts';
import { positionLog, priorFromPolicy } from './position-log.ts';
import { boardReport, type BoardReport } from './report.ts';
import type { Quality } from './search.ts';
import { rustBoardRanking, type RustEngine } from './rust-search.ts';
import type { Did } from './watch-story.ts';
import type { Board } from './types.ts';

export interface StopOption {
  labels: string[];
  score: number;
  /** As good as the engine's best, as far as it can tell. */
  ok: boolean;
  played: boolean;
  /** How likely a person is to play it, 0-100 (0 where the engine can't say). */
  human: number;
}
export interface Stop {
  turn: number;
  /** Which game of the match, in a review of several. */
  game?: number;
  /** In alphabetical order, so the order gives nothing away. */
  options: StopOption[];
  best: string[];
  played: string[];
  /** The play as good as the best that changes least of what was played. */
  fix: string[];
  cost: number;
  grade: Grade;
  themes: { kind: MistakeKind; text: string }[];
  /** What they were likeliest to do, 0-100, and what they did. */
  likely: { labels: string[]; share: number }[];
  /** From the damage and speed panel: what `fix` changes. Facts, not causes. */
  facts: string[];
  /** From a video that didn't show all of the play: `played` is the likeliest it can have been. */
  unsure?: boolean;
}
export interface GuidedReview {
  stops: Stop[];
  /** Turns looked at again, and how many of them turned out not to be clear mistakes. */
  checked: number;
  dropped: number;
  /** What to work on, from the stops' costs. Null without a stop. */
  focus: { text: string; turns: number[]; /** The game of each turn, in a review of several. */ games?: number[] } | null;
  /** 0-100, where the review isn't there to say it (a watched match). */
  accuracy?: number | null;
  /** The same for each game of a watched match. */
  accuracies?: Record<number, number | null>;
  /** The player's own sets weren't known, so a play may use a move they don't run. */
  guessed: boolean;
  engine: 'ts' | 'rust';
  ms: number;
}

/** How many turns are asked about: of one game, and of a match. */
const STOPS = 3, MATCH_STOPS = 5, OPTIONS = 5, TOP = 40;
/** The second look gets this many times the first one's search. */
const LONGER = 4;
const DEEPER: Record<string, Quality> = { fast: 'normal', normal: 'deep', deep: 'deep' };

const same = (a: string[], b: string[]) => [...a].sort().join('|') === [...b].sort().join('|');
const shared = (a: string[], b: string[]) => a.filter(l => b.includes(l)).length;

/** Up to five plays to choose from: the best, the one played, what people would play, then ones unlike those. */
export function stopOptions(plays: Play[], played: string[], limit: number): StopOption[] {
  const ranked = [...plays].sort((a, b) => b.score - a.score), best = ranked[0], mine = ranked.find(p => same(p.labels, played));
  const out: Play[] = [best];
  const add = (p?: Play) => { if (p && out.length < OPTIONS && !out.some(o => same(o.labels, p.labels))) out.push(p); };
  add(mine);
  add([...ranked].sort((a, b) => (b.human || 0) - (a.human || 0)).find(p => (p.human || 0) > 0));
  while (out.length < OPTIONS) {
    const left = ranked.slice(0, 15).filter(p => !out.includes(p) && !out.some(o => same(o.labels, p.labels)));
    if (!left.length) break;
    const unlike = (p: Play) => Math.min(...out.map(o => p.labels.length - shared(p.labels, o.labels)));
    add(left.reduce((a, p) => (unlike(p) > unlike(a) ? p : a)));
  }
  return out.map(p => ({ labels: p.labels, score: Math.round(p.score * 10) / 10, ok: best.score - p.score <= limit, played: p === mine, human: Math.round((p.human || 0) * 10) / 10 }))
    .sort((a, b) => (a.labels.join() < b.labels.join() ? -1 : 1));
}

/** The play within `limit` of the best that keeps the most of what was played; the better one when two keep as much. */
export function smallestFix(plays: Play[], played: string[], limit: number): string[] {
  const best = Math.max(...plays.map(p => p.score));
  return plays.filter(p => best - p.score <= limit).sort((a, b) => shared(b.labels, played) - shared(a.labels, played) || b.score - a.score)[0].labels;
}

const PROTECTS = /^(Mega Evolve \+ )?(Protect|Detect|Spiky Shield|King's Shield|Baneful Bunker|Silk Trap|Burning Bulwark)\b/;
/** What the damage and speed panel says about each thing `fix` changes. Damage is in % of max HP. */
export function factsFor(report: BoardReport, fix: string[], played: string[]): string[] {
  const out: string[] = [];
  for (const label of fix.filter(l => !played.includes(l))) {
    const at = label.indexOf(': '), who = label.slice(0, at), what = label.slice(at + 2);
    const sw = /^switch to (.+)$/.exec(what), move = /^(Mega Evolve \+ )?(.+?)(?: → (.+)| \(spread\))?$/.exec(what);
    const onto = (d: string) => report.calcs.filter(c => c.attackerSide === 1 && !c.variant && samePokemon(c.defender, d)).flatMap(c => c.lines.slice(0, 1).map(l => ({ c, l }))).sort((a, b) => b.l.max - a.l.max)[0];
    if (sw) {
      const hits = report.switchIns.find(x => x.side === 0 && samePokemon(x.species, sw[1]))?.hits || [], worst = [...hits].sort((a, b) => b.max - a.max)[0];
      const staying = onto(who);
      if (worst) out.push(`The hardest hit on ${sw[1]} coming in is ${worst.attacker}'s ${worst.move}: ${worst.min}–${worst.max}%.${staying ? ` On ${who}, staying in, it's ${staying.c.attacker}'s ${staying.l.move}: ${staying.l.min}–${staying.l.max}%.` : ''}`);
    } else if (PROTECTS.test(what)) {
      const hit = onto(who);
      if (hit) out.push(`${hit.c.attacker}'s ${hit.l.move} does ${hit.l.min}–${hit.l.max}% to ${who}${hit.l.ko ? `, and knocks it out ${hit.l.ko}% of the time` : ''}.`);
    } else if (move) {
      const mega = !!move[1], calcs = report.calcs.filter(c => c.attackerSide === 0 && (c.variant === 'mega') === mega && (mega ? c.attacker.startsWith(who.replace(/-.*/, '')) : samePokemon(c.attacker, who)) && (!move[3] || samePokemon(c.defender, move[3])));
      for (const c of calcs) {
        const l = c.lines.find(x => x.move === move[2]);
        if (l) out.push(`${who}'s ${l.move} does ${l.min}–${l.max}% to ${c.defender}${c.defenderHp < 100 ? `, which is at ${c.defenderHp}%` : ''}${l.ko ? `: a knockout ${l.ko}% of the time` : l.note ? ` (${l.note})` : ''}.`);
      }
    }
  }
  return out.slice(0, 4);
}

/** The kind of slip that cost the most over the stops. */
export function focusOf(stops: Pick<Stop, 'turn' | 'game' | 'cost' | 'themes'>[]): GuidedReview['focus'] {
  const by = new Map<string, { cost: number; turns: number[]; games: number[] }>();
  for (const s of stops) for (const t of s.themes) {
    const e = by.get(t.text) || { cost: 0, turns: [], games: [] };
    e.cost += s.cost / s.themes.length; e.turns.push(s.turn); if (s.game) e.games.push(s.game);
    by.set(t.text, e);
  }
  const top = [...by].sort((a, b) => b[1].cost - a[1].cost)[0];
  return top ? { text: top[0], turns: top[1].turns, ...(top[1].games.length ? { games: top[1].games } : {}) } : null;
}

/** What the other side was likeliest to do, by the engine's model of human play. Nothing where it can't say. */
async function likelyPlays(engine: RustEngine, board: Parameters<typeof positionLog>[0], factory: SetFactory): Promise<Stop['likely']> {
  const pos = positionLog(board, factory);
  const out = await engine.ask({ op: 'policy', who: 'opp', log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, top: 60 }).catch(() => null);
  if (out?.op !== 'policy' || !Array.isArray(out.policy)) return [];
  return Object.entries(priorFromPolicy(pos, 'opp', out.policy)).sort((a, b) => b[1] - a[1]).slice(0, 3)
    .map(([k, p]) => ({ labels: k.split(' / '), share: Math.round(p * 100) })).filter(x => x.share >= 1);
}

/** `turns`: a review's `key`. `quality` and `rust` are that review's; the search here is longer. */
export async function guidedReview(r: ReplayData, side: 0 | 1, factory: SetFactory, quality: Quality, turns: number[],
  onProgress?: (msg: string, frac: number) => void, rust?: RustReview): Promise<GuidedReview> {
  const t0 = Date.now(), limits = rust ? RUST_LIMITS : TS_LIMITS, engine = rust ? 'rust' : 'ts';
  const again = turns.length ? (await reviewGame(r, side, factory, DEEPER[quality] || 'normal', onProgress, Infinity, rust && { ...rust, ms: rust.ms * LONGER }, { turns, top: TOP })).turns : [];
  const clear = again.filter(t => t.grade && t.grade !== 'good' && t.plays && t.playedLabels && t.regret! > limits.good);
  const sets = inferReplaySets(r, factory), sheets = r.sets[1 - side] ? 'open' : 'closed';
  const stops = await stopsOf(clear.map(t => ({ turn: t.turn, plays: t.plays!, played: t.playedLabels!, best: t.engine!, cost: t.regret!, grade: t.grade!, board: () => boardFromReplay(r, t.turn, side, sets, sheets) })), limits.good, factory, rust);
  return { stops, checked: again.length, dropped: again.length - clear.length, focus: focusOf(stops), guessed: !r.sets[side], engine, ms: Date.now() - t0 };
}

/** A turn whose play still gives up clear ground after the second look. */
interface Slip { turn: number; game?: number; plays: Play[]; played: string[]; best: string[]; cost: number; grade: Grade; board: () => Board; unsure?: boolean }
/** The costliest of them as stops, in the order they were played; of a match, the costliest first. */
async function stopsOf(clear: Slip[], limit: number, factory: SetFactory, rust?: RustReview, match = false): Promise<Stop[]> {
  const worst = [...clear].sort((a, b) => b.cost - a.cost), held = match ? worst.slice(0, MATCH_STOPS) : worst.slice(0, STOPS).sort((a, b) => a.turn - b.turn), stops: Stop[] = [];
  for (const { turn, game, plays, played, best, cost, grade, unsure, ...t } of held) {
    const board = t.board(), fix = smallestFix(plays, played, limit);
    let facts: string[] = [];
    try { facts = factsFor(boardReport(board, factory), fix, played); } catch { /* the panel can't model this board: no facts */ }
    stops.push({
      turn, ...(game ? { game } : {}), options: stopOptions(plays, played, limit), best, played, fix, cost, grade,
      themes: classifyMistake(played, fix).map(kind => ({ kind, text: MISTAKE_TEXT[kind] })), facts,
      likely: rust ? await likelyPlays(rust.engine, board, factory) : [], ...(unsure ? { unsure } : {}),
    });
  }
  return stops;
}

/** A turn of a watched match (watch.ts): the board as the player saw it, and what the video shows of their play. */
export interface WatchedTurn { turn: number; /** Which game of the match, when it's about several. */ game?: number; board: Board; did: Did[]; opening?: boolean }

/**
 * The same for a match on video. `turns` are the ones whose marks say they gave up the most, `marks` those of every
 * turn, for the accuracy. A play the video only shows part of counts if all it can have been comes to one verdict.
 */
export async function guidedWatch(turns: WatchedTurn[], marks: { grade: Grade; cost: number; game?: number }[], guessed: boolean, factory: SetFactory, rust: RustReview,
  onProgress?: (msg: string, frac: number) => void): Promise<GuidedReview> {
  const t0 = Date.now(), limits = RUST_LIMITS, clear: Slip[] = [];
  for (const [i, t] of turns.entries()) {
    onProgress?.(`Looking longer at ${t.game ? `game ${t.game}, ` : ''}turn ${t.turn}`, i / turns.length);
    const fits = (labels: string[]) => couldBe([{ labels, score: 0 }], t.did).length > 0;
    const { best: ranked } = await rustBoardRanking(rust.engine, t.board, factory, rust.ms * LONGER, 300, fits, true), human = await humanPlays(rust.engine, t.board, factory);
    const plays = ranked.map(x => ({ ...x, human: 100 * (human[x.labels.join(' / ')] || 0) })), mark = markPlay(plays, t.did, limits, !!t.opening);
    if (!mark || mark.grade === 'good' || mark.cost <= limits.good) continue;
    const mine = likeliestPlay(plays, t.did, limits, mark.grade, !!t.opening)!;
    clear.push({ turn: t.turn, game: t.game, plays, played: mine.labels, best: mark.best, cost: mark.cost, grade: mark.grade, board: () => t.board, unsure: new Set(couldBe(plays, t.did).map(p => p.labels.join())).size > 1 });
  }
  const games = [...new Set(marks.flatMap(m => m.game || []))], stops = await stopsOf(clear, limits.good, factory, rust, games.length > 1);
  const accuracy = (list: typeof marks) => { const graded = list.filter(m => GRADES.includes(m.grade)); return graded.length ? Math.round(graded.reduce((a, m) => a + creditOf(m.grade, m.cost, limits), 0) / graded.length * 100) : null; };
  return {
    stops, checked: turns.length, dropped: turns.length - clear.length, focus: focusOf(stops), guessed, engine: 'rust', ms: Date.now() - t0,
    accuracy: accuracy(marks), ...(games.length ? { accuracies: Object.fromEntries(games.map(g => [g, accuracy(marks.filter(m => m.game === g))])) } : {}),
  };
}
