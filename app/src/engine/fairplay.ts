/**
 * The fair play check: do a player's decisions look more like an engine's or like a strong person's?
 *
 * After Ken Regan's method for chess. Playing well isn't evidence by itself: some positions play themselves, and good
 * people find good moves. So there are two models of how likely each legal play is in a position, one fitted to
 * tournament and top ladder players, one to engines, other people's bots and simulated people who follow Stockvish
 * (scripts/fairplay, fairplay-model.json). A decision's evidence is how much likelier the play is from
 * somebody who asks an engine on some turns, in bits, and turns on which people often go wrong count more. The human
 * model also says how much evidence a person would give by chance in the very same positions, which turns the sum into
 * "how unusual is this for a person".
 *
 * It says how unusual, never that somebody cheated. How often it's wrong is in docs/BENCHMARKS.md, "Fair play".
 */
import type { SetFactory } from '../data/sets.ts';
import type { ReplayData } from '../data/replay.ts';
import type { RustEngine } from './rust-search.ts';
import { decisionAt, freesChoice, MatchGuesses, type Decision, type DecisionOptions } from './decisions.ts';
import model from './fairplay-model.json' with { type: 'json' };

const EPS = 3e-4;
/** No turn counts for more than 8 to 1, whatever the models say: a rebuilt position can be wrong. */
const CAP = 3;
/** Somebody with an engine at hand asks it on this share of the turns, for all we know; `stake` is what people give up on an average turn (scripts/fairplay/model.py). */
const { help: HELP, stake: STAKE } = model;
const capped = (bits: number) => Math.max(-CAP, Math.min(CAP, bits));
const PROTECTS = /: (Mega Evolve \+ )?(Protect|Detect|Spiky Shield|King's Shield|Baneful Bunker|Silk Trap|Burning Bulwark)\b/;
const odds = (p: number) => { const x = Math.min(0.98, Math.max(0.02, p)); return Math.log(x / (1 - x)); };

/** What the two models weigh a play by, in the order of the model file's weights (scripts/fairplay/model.py, facts()). */
export function facts(d: Decision): number[][] {
  // As the study stored them, so that both get the same numbers.
  const round = (x: number, n: number) => Math.round(x * n) / n;
  const seen = d.plays.flatMap(p => p.value === undefined ? [] : [round(p.value, 1e4)]), low = seen.length ? Math.min(...seen) : 0;
  const v = d.plays.map(p => p.value === undefined ? low : round(p.value, 1e4)), best = Math.max(...v);
  const h = d.plays.map(p => round(p.human, 1e5)), m = d.plays.map(p => round(p.mix, 1e3));
  const hs = Math.max(h.reduce((a, b) => a + b, 0), 1e-9), ms = Math.max(m.reduce((a, b) => a + b, 0), 1e-9);
  const top = d.plays.map((p, i) => p.value !== undefined && best - v[i] < 1e-9 ? 1 : 0), tops = Math.max(top.reduce((a: number, b) => a + b, 0), 1);
  return d.plays.map((p, i) => {
    const lost = best - v[i], count = (fits: (l: string) => boolean) => p.labels.filter(fits).length;
    return [Math.log(h[i] / hs + EPS), 10 * lost, 20 * Math.min(lost, 0.05), odds(best) - odds(v[i]), top[i] / tops, m[i] / ms,
      count(l => l.includes(': switch to ')), count(l => PROTECTS.test(l)), +p.labels.some(l => l.includes('Mega Evolve +')), +freesChoice(d, p.labels)];
  });
}

/** How likely each play is under a model's weights. */
function chances(x: number[][], w: number[]): number[] {
  const z = x.map(f => f.reduce((t, a, i) => t + a * w[i], 0)), top = Math.max(...z), e = z.map(a => Math.exp(a - top)), sum = e.reduce((a, b) => a + b, 0);
  return e.map(a => a / sum);
}

/** What the page shows about the study: everything in the model file but the plays' weights. */
export const fairStudy = (({ weights: _, ...rest }) => rest)(model);

/**
 * How much a turn counts: more where people typically give up more, by the engine's values. That's where help pays.
 * It goes by the position alone, not by what was played.
 */
export function stakes(x: number[][]): number {
  const usual = x.reduce((t, f) => t + (Math.exp(f[0]) - EPS) * f[1] / 10, 0);
  return Math.max(0.4, Math.min(1.6, Math.sqrt(Math.max(usual, 0) / STAKE)));
}

export interface Evidence { bits: number; mean: number; variance: number }
/**
 * A decision's evidence for an engine's help in bits, and what a strong person would give there: the mean and the variance.
 * Only for a decision whose one play is known (clear()): the chances of several plays added up would count against the player.
 * Somebody who asks on some turns plays like a person on the others. So a human play says little against help, and an engine's play much for it.
 */
export function evidenceOf(d: Decision, weights: { people: number[]; engines: number[] } = model.weights): Evidence {
  const x = facts(d), person = chances(x, weights.people), engine = chances(x, weights.engines), did = d.played[0];
  const weight = stakes(x), each = person.map((p, i) => weight * Math.log2(1 - HELP + HELP * 2 ** capped(Math.log2(Math.max(engine[i], 1e-300) / Math.max(p, 1e-300))))), mean = person.reduce((t, p, i) => t + p * each[i], 0);
  return { bits: each[did], mean, variance: person.reduce((t, p, i) => t + p * each[i] ** 2, 0) - mean ** 2 };
}

/** The log shows exactly one play: everyone acted, and no other choice looks the same. */
export const clear = (d: Pick<Decision, 'whole' | 'played'>) => d.whole && d.played.length === 1;

export interface FairTurn {
  gameId: string; side: 0 | 1; opponent: string; turn: number;
  played: string[]; engine: string[];
  /** Win chance given up against the engine's best, in points. */
  cost: number;
  /** How likely a person was to play it, in per cent. */
  human: number;
  /** Evidence for an engine beyond what a strong person gives in this position, in bits. */
  bits: number;
  /** It took a Pokémon out that a Choice item held to one move. */
  frees?: boolean;
}
export interface FairPerson {
  name: string;
  games: { id: string; side: 0 | 1; opponent: string; decisions: number }[];
  /** Matches these games belong to. */
  matches: number;
  /** Turns that could be judged, and turns that couldn't, by why. */
  decisions: number; skipped: Record<string, number>;
  excess: number; variance: number;
  /** The excess in standard deviations of strong people: 0 is usual. */
  z: number;
  /** One strong person in this many scores this high without help: by the curve or by those we tested, whichever is more lenient. */
  oneIn: number;
  /** Over the open turns (game not decided) with the whole play in the log: win chance given up, share of engine picks. */
  open: number; givenUp: number | null; picks: number | null;
  /** How often the check notices, with this many turns and in per cent: engines playing on their own, and people who follow Stockvish on every turn. What "nothing unusual" is worth. */
  caught: number; followed: number;
  turns: FairTurn[];
}
export interface FairReport { people: FairPerson[]; left: { id: string; why: string }[]; ms: number }

const toId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
/** The chance that a standard normal passes z. */
export function tail(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
  const p = d * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? p : 1 - p;
}
/** Is the game still open enough for a play to cost something? The same bounds as the study's. */
const isOpen = (best: number) => best > 0.05 && best < 0.97;
/** Straight lines between the measured points. */
function between(points: [number, number][], x: number): number {
  const i = points.findIndex(p => p[0] >= x);
  if (i === 0) return points[0][1] * x / points[0][0];
  if (i < 0) return points[points.length - 1][1];
  const [[a, u], [b, v]] = [points[i - 1], points[i]];
  return u + (v - u) * (x - a) / (b - a);
}
export function scoreOf(excess: number, variance: number, decisions: number) {
  const { phi, tau, count, highest } = model.people, z = decisions ? excess / Math.sqrt(phi * variance + (tau * decisions) ** 2) : 0;
  return { z, oneIn: Math.min(1 / tail(z), (count + 1) / (highest.filter(x => x >= z).length + 1)), caught: between(model.caught as [number, number][], decisions), followed: between(model.followed as [number, number][], decisions) };
}

/** Was the check measured on this regulation? A best-of-three format is the same regulation. */
export const measured = (formatId: string) => model.formats.includes(formatId.replace(/bo\d$/, ''));

/** Check one player's games (`player`), or both players of every game. Only open team sheets and the regulations in the model file: that's what was measured. */
export async function checkFairPlay(engine: RustEngine, games: { id: string; load: () => Promise<{ replay: ReplayData; factory: SetFactory }> }[], player: string | undefined,
  onProgress?: (msg: string, frac: number) => void, o: DecisionOptions = {}): Promise<FairReport> {
  const t0 = Date.now(), people = new Map<string, FairPerson>(), left: FairReport['left'] = [];
  // Read them all first: the games of one match tell each other how everyone's stat points are spread.
  type Loaded = { r: ReplayData; factory: SetFactory; i: number };
  const read: (Loaded | { error: string })[] = [];
  for (const [i, game] of games.entries()) {
    onProgress?.(`Loading game ${i + 1} of ${games.length}`, 0.05 * i / games.length);
    try { const { replay, factory } = await game.load(); read.push({ r: replay, factory, i }); } catch (e: any) { read.push({ error: e.message || String(e) }); }
  }
  const matchOf = (r: ReplayData) => r.players.map((p, s) => `${toId(p)}: ${r.teams[s].map(toId).sort().join()}`).sort().join(' | ');
  const matches = new Map<string, Loaded[]>(), guesses = new Map<string, MatchGuesses>(), met = new Map<string, Set<string>>();
  for (const x of read) if ('r' in x && x.r.sets[0] && x.r.sets[1]) matches.set(matchOf(x.r), [...(matches.get(matchOf(x.r)) || []), x].sort((a, b) => (a.r.playedAt || 0) - (b.r.playedAt || 0) || a.i - b.i));
  for (const [g, game] of games.entries()) {
    const tell = (msg: string, frac: number) => onProgress?.(`${games.length > 1 ? `Game ${g + 1} of ${games.length}: ` : ''}${msg}`, 0.05 + 0.95 * (g + frac) / games.length);
    try {
      const loaded = read[g];
      if ('error' in loaded) throw new Error(loaded.error);
      const { r, factory } = loaded, id = r.id || game.id;
      if (!measured(r.formatId)) throw new Error('not checked: the check was only measured on Champions Reg M-C and M-D');
      if (!r.sets[0] || !r.sets[1]) throw new Error('closed team sheets: the check was only measured on open ones');
      const sides = ([0, 1] as const).filter(s => !player || toId(r.players[s]) === toId(player));
      if (!sides.length) throw new Error(`${player} didn't play in it`);
      const match = matchOf(r), mates = matches.get(match)!;
      if (!guesses.has(match)) { tell('learning the stat points', 0); guesses.set(match, new MatchGuesses(mates.map(m => m.r), factory, o.looks ?? 2, 1)); }
      const known = guesses.get(match)!, nth = mates.findIndex(m => m.r === r);
      for (const side of sides) {
        const key = toId(r.players[side]) || `player ${side + 1}`, opponent = r.players[1 - side];
        if (!people.has(key)) people.set(key, { name: r.players[side], games: [], matches: 0, decisions: 0, skipped: {}, excess: 0, variance: 0, z: 0, oneIn: 2, open: 0, givenUp: 0, picks: 0, caught: 0, followed: 0, turns: [] });
        const p = people.get(key)!, entry = { id, side, opponent, decisions: 0 };
        p.games.push(entry);
        met.set(key, (met.get(key) || new Set()).add(match)); p.matches = met.get(key)!.size;
        for (const { turn } of r.turns) {
          tell(`turn ${turn} of ${r.turns.length}, ${r.players[side]}`, (sides.indexOf(side) + (turn - 1) / r.turns.length) / sides.length);
          const d = await decisionAt(engine, r, turn, side, known.at(nth, turn, side), factory, o).catch((e: any) => ({ skipped: e.message as string }));
          const why = 'skipped' in d ? d.skipped : clear(d) ? '' : d.whole ? "more than one choice fits the log" : "a Pokémon never got to act";
          if ('skipped' in d || why) { p.skipped[why] = (p.skipped[why] || 0) + 1; continue; }
          const e = evidenceOf(d), values = d.plays.map(x => x.value ?? -1), top = values.indexOf(Math.max(...values)), mine = d.played[0];
          p.decisions++; entry.decisions++;
          p.excess += e.bits - e.mean; p.variance += e.variance;
          const cost = Math.round((values[top] - Math.max(0, values[mine])) * 1000) / 10;
          if (isOpen(d.best)) { p.open++; p.givenUp! += cost; if (values[top] - values[mine] < 1e-9) p.picks!++; }
          p.turns.push({ gameId: id, side, opponent, turn, played: d.plays[mine].labels, engine: d.plays[top].labels, cost, human: Math.round(100 * d.plays[mine].human), bits: Math.round((e.bits - e.mean) * 100) / 100, ...(freesChoice(d, d.plays[mine].labels) ? { frees: true } : {}) });
        }
      }
    } catch (e: any) { left.push({ id: game.id, why: e.message || String(e) }); }
  }
  for (const p of people.values()) {
    Object.assign(p, scoreOf(p.excess, p.variance, p.decisions), p.open ? { givenUp: Math.round(10 * p.givenUp! / p.open) / 10, picks: Math.round(100 * p.picks! / p.open) } : { givenUp: null, picks: null });
  }
  return { people: [...people.values()].sort((a, b) => b.decisions - a.decisions), left, ms: Date.now() - t0 };
}
