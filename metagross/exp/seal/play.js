// Imprison endings: our Farigiraf (D48) against a random player whose Farigiraf (D31) seals our moves whenever it can. Prints every answer Showdown would not take,
// with the options it offered and, with DUMP=DIR, the command the engine was given. ONLY=N: teams of N, Farigiraf first (short of six the ending comes at once). play.js GAMES [SEED]; MG_BIN, MG_SET, MG_NET as in match/mg.sh.
const path = require('path'), fs = require('fs'), H = path.join(__dirname, '../../../engine/harness');
const {fromSpec} = require(path.join(H, 'engine_player.js')), {runBattle} = require(path.join(H, 'battle.js')), {randomChoice} = require(path.join(H, 'lib/choices')), {loadTeams} = require(path.join(H, 'lib/teams'));
const T = loadTeams(path.join(__dirname, '../../teams/dev.txt')), team = n => T.find(t => t.name.includes(n)).sets;
const bin = process.env.MG_BIN || path.join(__dirname, '../../target/release/metagross-engine'), N = +process.argv[2] || 40, S = process.argv[3] || 'seal';
const lead = (sets, k) => { k = Math.min(k, sets.length); const i = sets.findIndex(s => s.species.startsWith('Farigiraf')) + 1; return 'team ' + [i, ...[1, 2, 3, 4, 5, 6].filter(x => x !== i)].slice(0, k).join(''); };
(async () => {
  const A = fromSpec(`eng:150:cts:pv=150:ad:path=${bin}`), only = +process.env.ONLY || 6, cut = t => { const f = t.filter(s => s.species.startsWith('Farigiraf')); return [...f, ...t.filter(s => !f.includes(s))].slice(0, only); }, a = cut(team('D48')), b = cut(team('D31'));
  const ours = {stats: A.stats, choose: async (q, c) => {
    if (q.teamPreview) { await A.choose(q, c); return lead(a, 4); }
    const n = [A.stats.illegal, A.stats.corrected], r = await A.choose(q, c);
    if (A.stats.illegal > n[0] || A.stats.corrected > n[1]) {
      const t = (c.memo.thinking || []).slice(-1)[0] || {};
      console.log(JSON.stringify({why: t.why, sent: r, turn: t.turn, corrected: A.stats.corrected - n[1], moves: q.active && q.active.map(x => x && x.moves), hp: q.side.pokemon.map(p => p.ident + ' ' + p.condition + (p.active ? ' *' : ''))}));
      if (process.env.DUMP) fs.writeFileSync(path.join(process.env.DUMP, `${A.stats.decisions}.txt`), c.memo.lastCmd || '');
    }
    return r; }};
  const foe = {choose: (q, c) => {
    if (q.teamPreview) return lead(b, 4);
    const r = randomChoice(q, c.rng), act = q.active && q.active[0];
    return act && !act.trapped && act.moves.some(m => m.id === 'imprison' && !m.disabled) && q.side.pokemon[0].ident.includes('Farigiraf') && !c.memo.used ? (c.memo.used = true, r.replace(/^[^,]+/, 'move imprison')) : r; }};
  for (let g = 0; g < N; g++) await runBattle({seed: S + g, p1: {name: 'mg', team: a, player: ours}, p2: {name: 'x', team: b, player: foe}});
  console.log(JSON.stringify({...A.stats, lastInfo: undefined})); if (A.close) await A.close(); process.exit(0);
})();
