/**
 * Zero-sum matrix game solver (row player maximises). Uses regret matching+ with linear averaging,
 * which converges quickly on the small matrices produced by the search.
 */
export interface NashResult {
  row: number[];
  col: number[];
  value: number;
}

export function solveZeroSum(m: number[][], iterations = 4000): NashResult {
  const R = m.length, C = m[0]?.length || 0;
  if (!R || !C) return { row: [], col: [], value: 0 };
  const rReg = new Float64Array(R), cReg = new Float64Array(C);
  const rAvg = new Float64Array(R), cAvg = new Float64Array(C);
  const rS = new Float64Array(R), cS = new Float64Array(C);
  const used = new Int32Array(C);
  const strat = (reg: Float64Array, out: Float64Array) => {
    let sum = 0;
    for (let i = 0; i < reg.length; i++) sum += reg[i] > 0 ? reg[i] : 0;
    for (let i = 0; i < reg.length; i++) out[i] = sum > 0 ? Math.max(0, reg[i]) / sum : 1 / reg.length;
  };
  for (let t = 1; t <= iterations; t++) {
    strat(rReg, rS);
    strat(cReg, cS);
    // Row utilities vs column strategy, column utilities vs row strategy.
    let v = 0;
    const ru = new Float64Array(R), cu = new Float64Array(C);
    // Most options drop out quickly: only the ones still played are summed.
    let live = 0;
    for (let j = 0; j < C; j++) if (cS[j] !== 0) used[live++] = j;
    for (let i = 0; i < R; i++) {
      let u = 0;
      const row = m[i];
      for (let q = 0; q < live; q++) u += row[used[q]] * cS[used[q]];
      ru[i] = u;
      const p = rS[i];
      if (p === 0) continue;
      v += p * u;
      for (let j = 0; j < C; j++) cu[j] -= row[j] * p;
    }
    for (let i = 0; i < R; i++) rReg[i] = Math.max(0, rReg[i] + ru[i] - v);
    for (let j = 0; j < C; j++) cReg[j] = Math.max(0, cReg[j] + cu[j] + v);
    for (let i = 0; i < R; i++) rAvg[i] += t * rS[i];
    for (let j = 0; j < C; j++) cAvg[j] += t * cS[j];
  }
  const norm = (a: Float64Array) => { const s = a.reduce((x, y) => x + y, 0); return Array.from(a, x => x / s); };
  const row = norm(rAvg), col = norm(cAvg);
  // Clean tiny probabilities.
  const clean = (p: number[]) => { const q = p.map(x => (x < 0.01 ? 0 : x)); const s = q.reduce((a, b) => a + b, 0); return q.map(x => x / s); };
  const rc = clean(row), cc = clean(col);
  let value = 0;
  for (let i = 0; i < R; i++) for (let j = 0; j < C; j++) value += rc[i] * cc[j] * m[i][j];
  return { row: rc, col: cc, value };
}
