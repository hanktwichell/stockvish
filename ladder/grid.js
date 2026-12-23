// Ranks team × play style combos that were shuffled together. A combo alone has few games, so each estimate also leans on
// what its team does with the other styles and what its style does with the other teams: rating = overall + team + style +
// what is special about the pair, fitted together to every game's result and opponent rating. The priors keep each part
// near 0 until the games say otherwise (standard deviations in rating points: team 60, style 30, pair 30).
(function (root) {
  const SD = {all: 400, team: 60, arm: 30, pair: 30}, K = Math.LN10 / 400;
  /** games: [{team, arm, result, oppRating}] → [{team, arm, w, l, rating, se}], best first; also .teams and .arms with their own estimates. */
  function rank(games, combos) {
    const G = games.filter(g => g.oppRating != null && (g.result === 'win' || g.result === 'loss'));
    const teams = [...new Set(combos.map(c => c.team))], arms = [...new Set(combos.map(c => c.arm))], key = c => c.team + '|' + c.arm;
    const pair = new Map(combos.map((c, i) => [key(c), i])), T = teams.length, A = arms.length, N = 1 + T + A + combos.length;
    const cols = c => [0, 1 + teams.indexOf(c.team), 1 + T + arms.indexOf(c.arm), 1 + T + A + pair.get(key(c))];
    const prec = Array.from({length: N}, (_, i) => 1 / (i === 0 ? SD.all : i <= T ? SD.team : i <= T + A ? SD.arm : SD.pair) ** 2);
    const X = G.filter(g => pair.has(key(g))).map(g => ({c: cols(g), y: g.result === 'win' ? 1 : 0, o: g.oppRating}));
    const base = 1500, b = new Array(N).fill(0); let inv = null;
    for (let it = 0; it < 12; it++) {
      const H = Array.from({length: N}, (_, i) => { const r = new Array(2 * N).fill(0); r[i] = prec[i]; r[N + i] = 1; return r; }), g = b.map((x, i) => -x * prec[i]);
      for (const x of X) { const r = base + x.c.reduce((s, i) => s + b[i], 0), p = 1 / (1 + 10 ** ((x.o - r) / 400)), w = K * K * p * (1 - p); for (const i of x.c) { g[i] += K * (x.y - p); for (const j of x.c) H[i][j] += w; } }
      for (let i = 0; i < N; i++) { const d = H[i][i]; for (let k = i; k < 2 * N; k++) H[i][k] /= d; for (let r = 0; r < N; r++) if (r !== i && H[r][i]) { const f = H[r][i]; for (let k = i; k < 2 * N; k++) H[r][k] -= f * H[i][k]; } }   // Gauss-Jordan; H is positive definite
      inv = H.map(r => r.slice(N)); let big = 0;
      for (let i = 0; i < N; i++) { const s = inv[i].reduce((a, x, j) => a + x * g[j], 0); b[i] += s; big = Math.max(big, Math.abs(s)); }
      if (big < .01) break;
    }
    const est = is => ({rating: base + is.reduce((s, i) => s + b[i], 0), se: Math.sqrt(is.reduce((s, i) => s + is.reduce((t, j) => t + inv[i][j], 0), 0))});
    const wl = f => { const x = games.filter(f); return {w: x.filter(g => g.result === 'win').length, l: x.filter(g => g.result === 'loss').length}; };
    const out = combos.map(c => ({...c, ...wl(g => g.team === c.team && g.arm === c.arm), ...est(cols(c))})).sort((x, y) => y.rating - x.rating);
    out.teams = teams.map((t, i) => ({team: t, ...wl(g => g.team === t && arms.includes(g.arm)), ...est([0, 1 + i])})).sort((x, y) => y.rating - x.rating);
    out.arms = arms.map((a, i) => ({arm: a, ...wl(g => g.arm === a && teams.includes(g.team)), ...est([0, 1 + T + i])})).sort((x, y) => y.rating - x.rating);
    return out;
  }
  /** The grid's own games: this version's, dealt since the grid started. */
  const played = (games, v) => games.filter(g => g.version === v.version && inGrid(v, g.date) && v.grid.arms.includes(g.arm) && v.grid.teams.includes(g.team));
  const inGrid = (v, date) => !!v.grid && date >= v.grid.start && (!v.grid.end || date < v.grid.end);
  const combos = v => v.grid.teams.flatMap(team => v.grid.arms.map(arm => ({team, arm})));
  const api = {rank, played, inGrid, combos};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Grid = api;
})(this);
