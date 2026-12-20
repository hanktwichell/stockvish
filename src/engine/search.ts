/**
 * Best-move search for a doubles turn.
 *
 * Each turn is a simultaneous-move game. For every determinized world we:
 *  1. enumerate both sides' joint actions,
 *  2. screen them by simulating each against the other side's most likely play,
 *  3. build a payoff matrix for the strongest candidates (Showdown simulates every cell),
 *  4. solve it for a Nash equilibrium, and expand it with best responses (double oracle),
 * then combine worlds, and estimate win chances for the top options with full playouts.
 */
import { createBattle, serializeBattle } from './state.ts';
import { jointActions, describeAction, type JointAction } from './choices.ts';
import { policyChoice } from './policy.ts';
import { solveZeroSum } from './nash.ts';
import { getPool } from './pool.ts';
import { buildWorlds, validateBoard } from './worlds.ts';
import { SetFactory, makeRng } from '../data/sets.ts';
import { loadUsage } from '../data/usage.ts';
import type { Board } from './types.ts';
import { TUNE } from './tuning.ts';
import type { PairItem } from './sim.ts';

export type Quality = 'fast' | 'normal' | 'deep';
const PRESETS: Record<Quality, { worldsOpen: number; worldsClosed: number; k: number; seeds: number; oracle: number; rollouts: number }> = {
  fast: { worldsOpen: 1, worldsClosed: 2, k: 10, seeds: 1, oracle: 1, rollouts: 16 },
  normal: { worldsOpen: 1, worldsClosed: 3, k: 14, seeds: 2, oracle: 2, rollouts: 32 },
  deep: { worldsOpen: 2, worldsClosed: 5, k: 20, seeds: 3, oracle: 3, rollouts: 64 },
};

export interface RankedAction {
  choice: string;
  labels: string[];
  /** Expected position score after the turn vs the opponent's equilibrium play, 0..100. */
  score: number;
  /** Worst position score against the opponent's likely replies, 0..100. */
  worst: number;
  /** Probability of this play in our equilibrium mix. */
  mix: number;
  /** Simulated win chance with this play (top options only), 0..100. */
  winChance?: number;
}
export interface OppPrediction { labels: string[]; prob: number }
export interface SearchResult {
  best: RankedAction[];
  opponent: OppPrediction[];
  worlds: { opponentSets: string[] }[];
  sims: number;
  ms: number;
  notes: string[];
}

interface WorldState {
  json: string;
  key: string;
  mine: JointAction[];
  opp: JointAction[];
  labelsMine: Map<string, string[]>;
  labelsOpp: Map<string, string[]>;
  rows: string[];
  cols: string[];
  cells: Map<string, number>;
  nash?: { row: number[]; col: number[]; value: number };
}

const toScore = (v: number) => Math.round((v + 1) * 500) / 10;

export async function bestMove(board: Board, quality: Quality = 'normal', onProgress?: (msg: string, frac: number) => void, opts: { top?: number } = {}): Promise<SearchResult> {
  const t0 = Date.now();
  const errs = validateBoard(board);
  if (errs.length) throw new Error(errs.join(' '));
  const preset = PRESETS[quality];
  const usage = await loadUsage(board.formatId);
  const factory = new SetFactory(board.formatId, usage);
  const nWorlds = board.sheets === 'open' ? preset.worldsOpen : preset.worldsClosed;
  const concrete = buildWorlds(board, factory, nWorlds, (board.turn || 1) * 31 + 7);
  const pool = getPool();
  const notes: string[] = [];
  if (usage?.borrowedFrom) notes.push(`No usage stats for this regulation yet; opponent sets inferred from ${usage.borrowedFrom}.`);
  let sims = 0;
  let seedCounter = 1;
  const runPairs = async (w: WorldState, pairs: [string, string][], seeds: number) => {
    const items: PairItem[] = [];
    for (const [a, b] of pairs) for (let s = 0; s < seeds; s++) items.push([a, b, seedCounter++]);
    const vals = await pool.run({ type: 'pairs', key: w.key, json: w.json }, items);
    sims += items.length;
    const out: number[] = [];
    for (let i = 0; i < pairs.length; i++) {
      const v = vals.slice(i * seeds, (i + 1) * seeds).filter(x => !Number.isNaN(x));
      out.push(v.length ? v.reduce((a, b) => a + b, 0) / v.length : NaN);
    }
    return out;
  };

  const worlds: WorldState[] = concrete.map((cb, i) => {
    const battle = createBattle(cb, [i + 1, 7, 11, 13]);
    const mine = jointActions(battle, 0);
    const opp = jointActions(battle, 1);
    const lab = (side: number, js: JointAction[]) => new Map(js.map(j => [j.choice, j.actions.map(a => describeAction(battle, side, a))]));
    const json = serializeBattle(battle);
    return { json, key: `w${t0}-${i}`, mine, opp, labelsMine: lab(0, mine), labelsOpp: lab(1, opp), rows: [], cols: [], cells: new Map() };
  });

  const totalSteps = worlds.length * (2 + preset.oracle) + 1;
  let step = 0;
  const progress = (m: string) => onProgress?.(m, Math.min(0.99, ++step / totalSteps));

  for (const [wi, w] of worlds.entries()) {
    const cb = concrete[wi];
    const battle = createBattle(cb, [wi + 1, 7, 11, 13]);
    const rng = makeRng(99 + wi);
    // Likely plays for each side according to the heuristic player.
    const defaults = (side: number) => {
      const set = new Set<string>();
      set.add(policyChoice(battle, side, rng, { temperature: 0 }));
      for (let i = 0; i < 6 && set.size < 3; i++) set.add(policyChoice(battle, side, rng, { temperature: 0.25 }));
      const valid = side === 0 ? w.mine : w.opp;
      return [...set].filter(c => valid.some(j => j.choice === c));
    };
    const d0 = defaults(0), d1 = defaults(1);
    if (!d0.length) d0.push(w.mine[0].choice);
    if (!d1.length) d1.push(w.opp[0].choice);

    // 1. Screening.
    const screenMine = await runPairs(w, w.mine.flatMap(a => d1.map(b => [a.choice, b] as [string, string])), 1);
    const screenOpp = await runPairs(w, w.opp.flatMap(b => d0.map(a => [a, b.choice] as [string, string])), 1);
    progress('Screening options');
    const avgBy = (vals: number[], n: number, i: number) => {
      const v = vals.slice(i * n, (i + 1) * n).filter(x => !Number.isNaN(x));
      return v.length ? v.reduce((a, b) => a + b, 0) / v.length : -Infinity;
    };
    let mineScores = w.mine.map((j, i) => ({ j, s: avgBy(screenMine, d1.length, i) }));
    const oppScores = w.opp.map((j, i) => ({ j, s: -avgBy(screenOpp, d0.length, i) }));
    // Second stage: also screen our options against the opponent's strongest screened replies, not
    // only the heuristic player's guesses, so plays that only shine against real threats survive.
    const extra = [...oppScores].filter(x => x.s > -Infinity).sort((a, b) => b.s - a.s)
      .map(x => x.j.choice).filter(c => !d1.includes(c)).slice(0, TUNE.screenReplies);
    if (extra.length) {
      const more = await runPairs(w, w.mine.flatMap(a => extra.map(b => [a.choice, b] as [string, string])), 1);
      mineScores = w.mine.map((j, i) => {
        const a = avgBy(screenMine, d1.length, i), b = avgBy(more, extra.length, i);
        return { j, s: (a * d1.length + b * extra.length) / (d1.length + extra.length) };
      });
    }
    const pickCandidates = (scored: { j: JointAction; s: number }[], k: number, defaultsList: string[]) => {
      const sorted = [...scored].filter(x => x.s > -Infinity).sort((a, b) => b.s - a.s);
      const chosen = new Set<string>(sorted.slice(0, k).map(x => x.j.choice));
      // Diversity: best joint action for every individual option of each Pokémon.
      const seenOpt = new Set<string>();
      for (const x of sorted) {
        for (const a of x.j.actions) {
          const key = `${a.pos}:${a.kind}:${a.moveId || a.switchTo}`;
          if (!seenOpt.has(key)) { seenOpt.add(key); if (TUNE.coverAllOptions || chosen.size < k * 2) chosen.add(x.j.choice); }
        }
      }
      for (const d of defaultsList) chosen.add(d);
      return [...chosen];
    };
    w.rows = pickCandidates(mineScores, preset.k + TUNE.kBonus, d0);
    w.cols = pickCandidates(oppScores, preset.k, d1);

    // 2. Payoff matrix + 3. double oracle.
    await fillMatrix(w, runPairs, preset.seeds);
    w.nash = solveMatrix(w);
    progress('Solving the turn');
    for (let it = 0; it < preset.oracle; it++) {
      const added = await oracleStep(w, runPairs);
      progress('Checking counter-plays');
      if (!added) break;
      await fillMatrix(w, runPairs, preset.seeds);
      w.nash = solveMatrix(w);
    }
  }

  // Combine worlds: value of each of my candidate plays vs each world's equilibrium opponent.
  const allRows = [...new Set(worlds.flatMap(w => w.rows))];
  const missing: { w: WorldState; pairs: [string, string][] }[] = [];
  for (const w of worlds) {
    const support = supportCols(w);
    const pairs: [string, string][] = [];
    for (const r of allRows) for (const c of support) if (!w.cells.has(`${r}|${c}`)) pairs.push([r, c]);
    if (pairs.length) missing.push({ w, pairs });
  }
  for (const m of missing) {
    const vals = await runPairs(m.w, m.pairs, 1);
    m.pairs.forEach(([r, c], i) => m.w.cells.set(`${r}|${c}`, vals[i]));
  }
  const ranked: RankedAction[] = allRows.map(r => {
    let exp = 0, worst = Infinity, mix = 0;
    for (const w of worlds) {
      const support = supportCols(w);
      let v = 0, tot = 0;
      for (const c of support) {
        const p = w.nash!.col[w.cols.indexOf(c)];
        const cell = w.cells.get(`${r}|${c}`);
        if (cell === undefined || Number.isNaN(cell)) continue;
        v += p * cell; tot += p;
        worst = Math.min(worst, cell);
      }
      exp += tot ? v / tot : -1;
      const ri = w.rows.indexOf(r);
      if (ri >= 0) mix += w.nash!.row[ri];
    }
    exp /= worlds.length;
    mix /= worlds.length;
    return { choice: r, labels: worlds[0].labelsMine.get(r) || [r], score: toScore(exp), worst: toScore(worst === Infinity ? exp : worst), mix: Math.round(mix * 1000) / 10 };
  }).sort((a, b) => b.score - a.score || b.mix - a.mix);

  // 4. Win chances for the leading options by playing games out.
  const top = ranked.slice(0, 4);
  progress('Playing out the top options');
  for (const r of top) {
    const items: { w: WorldState; pair: PairItem }[] = [];
    const per = Math.max(4, Math.round(preset.rollouts / worlds.length));
    for (const w of worlds) {
      const rng = makeRng(seedCounter++);
      const cols = w.cols, probs = w.nash!.col;
      for (let i = 0; i < per; i++) {
        let x = rng(), ci = 0;
        while (ci < probs.length - 1 && (x -= probs[ci]) > 0) ci++;
        items.push({ w, pair: [r.choice, cols[ci], seedCounter++] });
      }
    }
    const results: number[] = [];
    for (const w of worlds) {
      const mine = items.filter(i => i.w === w).map(i => i.pair);
      results.push(...(await pool.run({ type: 'rollouts', key: w.key, json: w.json }, mine)));
      sims += mine.length * 6;
    }
    const ok = results.filter(x => !Number.isNaN(x));
    if (ok.length) r.winChance = Math.round(ok.reduce((a, b) => a + b, 0) / ok.length * 1000) / 10;
  }

  // Opponent's predicted plays (first world's equilibrium, merged by label).
  const opponent: OppPrediction[] = [];
  const merged = new Map<string, OppPrediction>();
  for (const w of worlds) {
    w.cols.forEach((c, i) => {
      const p = w.nash!.col[i] / worlds.length;
      if (p <= 0) return;
      const labels = w.labelsOpp.get(c) || [c];
      const key = labels.join(' / ');
      const cur = merged.get(key) || { labels, prob: 0 };
      cur.prob += p;
      merged.set(key, cur);
    });
  }
  for (const v of merged.values()) opponent.push({ labels: v.labels, prob: Math.round(v.prob * 1000) / 10 });
  opponent.sort((a, b) => b.prob - a.prob);

  const { exportTeam } = await import('../data/sets.ts');
  return {
    best: ranked.slice(0, opts.top ?? 8),
    opponent: opponent.slice(0, 6),
    worlds: concrete.map(c => ({ opponentSets: c.sides[1].mons.map(m => exportTeam([m.set]).trim()) })),
    sims,
    ms: Date.now() - t0,
    notes,
  };
}

function supportCols(w: WorldState): string[] {
  const idx = w.nash!.col.map((p, i) => [p, i] as [number, number]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0]).slice(0, 6);
  return idx.map(([, i]) => w.cols[i]);
}

async function fillMatrix(w: WorldState, runPairs: (w: WorldState, p: [string, string][], s: number) => Promise<number[]>, seeds: number) {
  const pairs: [string, string][] = [];
  for (const r of w.rows) for (const c of w.cols) if (!w.cells.has(`${r}|${c}`)) pairs.push([r, c]);
  const vals = await runPairs(w, pairs, seeds);
  pairs.forEach(([r, c], i) => w.cells.set(`${r}|${c}`, vals[i]));
}

function solveMatrix(w: WorldState) {
  const m = w.rows.map(r => w.cols.map(c => {
    const v = w.cells.get(`${r}|${c}`);
    return v === undefined || Number.isNaN(v) ? -1 : v;
  }));
  // An invalid opponent column (NaN for every row) should never be chosen by them.
  w.cols.forEach((c, j) => {
    if (w.rows.every(r => Number.isNaN(w.cells.get(`${r}|${c}`) ?? NaN))) m.forEach(row => { row[j] = 1; });
  });
  return solveZeroSum(m);
}

/** Add each side's best responses to the other's current mix. Returns how many were added. */
async function oracleStep(w: WorldState, runPairs: (w: WorldState, p: [string, string][], s: number) => Promise<number[]>): Promise<number> {
  const nash = w.nash!;
  const topOf = (probs: number[], names: string[]) => probs.map((p, i) => [p, names[i]] as [number, string]).filter(([p]) => p > 0.02).sort((a, b) => b[0] - a[0]).slice(0, 4);
  const colSupport = topOf(nash.col, w.cols);
  const rowSupport = topOf(nash.row, w.rows);
  const norm = (s: [number, string][]) => { const t = s.reduce((a, [p]) => a + p, 0); return s.map(([p, n]) => [p / t, n] as [number, string]); };
  const cs = norm(colSupport), rs = norm(rowSupport);
  const newRows = w.mine.map(j => j.choice).filter(c => !w.rows.includes(c));
  const newCols = w.opp.map(j => j.choice).filter(c => !w.cols.includes(c));
  const rowPairs = newRows.flatMap(r => cs.map(([, c]) => [r, c] as [string, string]));
  const colPairs = newCols.flatMap(c => rs.map(([, r]) => [r, c] as [string, string]));
  const vals = await runPairs(w, [...rowPairs, ...colPairs], 1);
  const rowVals = vals.slice(0, rowPairs.length), colVals = vals.slice(rowPairs.length);
  const rowScore = newRows.map((r, i) => ({ r, v: cs.reduce((a, [p], k) => a + p * (Number.isNaN(rowVals[i * cs.length + k]) ? -1 : rowVals[i * cs.length + k]), 0) }));
  const colScore = newCols.map((c, i) => ({ c, v: rs.reduce((a, [p], k) => a + p * (Number.isNaN(colVals[i * rs.length + k]) ? 1 : colVals[i * rs.length + k]), 0) }));
  // Store the cells we just computed.
  rowPairs.forEach(([r, c], i) => w.cells.set(`${r}|${c}`, rowVals[i]));
  colPairs.forEach(([r, c], i) => w.cells.set(`${r}|${c}`, colVals[i]));
  const addR = rowScore.filter(x => x.v > nash.value + 0.01).sort((a, b) => b.v - a.v).slice(0, 3).map(x => x.r);
  const addC = colScore.filter(x => x.v < nash.value - 0.01).sort((a, b) => a.v - b.v).slice(0, 3).map(x => x.c);
  w.rows.push(...addR);
  w.cols.push(...addC);
  return addR.length + addC.length;
}
