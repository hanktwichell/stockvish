/**
 * What an opponent did in earlier games, and what that says about their next team preview. Measured on 900 public
 * best-of-three battles (docs/BENCHMARKS.md): someone who won the last game of a set brought and led exactly the same again
 * 41% of the time, someone who lost it 18%.
 */
import { speciesKey } from '../data/teams.ts';
import { PLANS } from './quick-preview.ts';

export interface SeenGame {
  /** Species, as logged. The lead has two; brought has all that showed up, leads included. */
  lead: string[];
  brought: string[];
  /** They won it. */
  won?: boolean;
  /** An earlier game of the set you're in. Otherwise the same team another day, maybe with someone else playing it. */
  sameSet: boolean;
}

/** How much one earlier game weighs, against 1 for what people in general would bring. */
const WEIGHT = { setWon: 1.5, setLost: 0.32, before: 0.12 };
/** Where that weight goes: to plans with the same lead, with the same Pokémon, and with both. */
const SAME = { lead: 0.2, four: 0.3, both: 0.5 };
/** The model of what people bring is too sure of itself: over 1,785 previews this power of its answer fits best. */
const FLATTEN = 0.6;

/**
 * How likely each plan is (adds up to 1), from `weights` (what people bring, by plan) and what this opponent did before.
 * `team`: their six, in the order the plans count them.
 */
export function learnPicks(weights: number[], team: string[], games: SeenGame[]): number[] {
  const norm = (w: number[]) => { const t = w.reduce((a, b) => a + b, 0); return t > 0 ? w.map(x => x / t) : w; };
  // No plan is impossible: people do bring what the model gives nothing.
  const base = norm(norm(weights).map(x => (x + 1e-5) ** FLATTEN)), out = [...base];
  const keys = team.map(speciesKey), at = (names: string[]) => [...new Set(names.map(n => keys.indexOf(speciesKey(n))).filter(i => i >= 0))];
  for (const g of games) {
    const lead = at(g.lead), brought = at([...g.lead, ...g.brought]);
    if (lead.length !== 2 || brought.length > 4) continue;
    const w = g.sameSet ? (g.won ? WEIGHT.setWon : WEIGHT.setLost) : WEIGHT.before;
    const led = PLANS.map(p => lead.every(i => p.slice(0, 2).includes(i))), came = PLANS.map(p => brought.every(i => p.includes(i)));
    const add = (share: number, like: (i: number) => boolean) => norm(base.map((x, i) => (like(i) ? x : 0))).forEach((x, i) => { out[i] += w * share * x; });
    add(SAME.lead, i => led[i]);
    add(SAME.four, i => came[i]);
    add(SAME.both, i => led[i] && came[i]);
  }
  return norm(out);
}
