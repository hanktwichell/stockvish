// Does the finder's view of a matchup predict real results? Every ladder game (../ladder/games.json) with
// the finder's estimates for its two teams: finder-vs-ladder.ts <out> <games per matchup> [file for the matchups' pastes]. Read with finder-vs-ladder.py.
import fs from 'node:fs';
import path from 'node:path';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, exportTeam, importTeam, makeRng } from '../src/data/sets.ts';
import { matchupTable, heuristicMatrix, type PickOption } from '../src/engine/preview.ts';
import { solveZeroSum } from '../src/engine/nash.ts';
import { getPool } from '../src/engine/pool.ts';
import { toID, type PokemonSet } from '../src/ps.ts';
import type { GameItem } from '../src/engine/sim.ts';

const [out, kArg, dump] = process.argv.slice(2), K = Number(kArg || 2), F = 'gen9championsvgc2026regmd';
const root = path.join(import.meta.dirname, '../..');
const games = JSON.parse(fs.readFileSync(path.join(root, 'ladder/games.json'), 'utf8')).games
  .filter((g: any) => g.oppTeam.length === 6 && g.oppRating && g.rating && /^(win|loss)$/.test(g.result));
const usage = (await loadUsage(F))!, factory = new SetFactory(F, usage);
const fill = (species: string[]): PokemonSet[] | null => {
  const used = new Set<string>(); let megas = 0;
  try {
    return species.map(n => {
      let s = factory.likelySet(n, {}, used);
      // At most two Mega Stones, as people build.
      if (s.item && factory.dex.items.get(s.item).megaStone && ++megas > 2) s = factory.likelySet(n, { item: '' }, used);
      if (s.item) used.add(toID(s.item));
      return s;
    });
  } catch { return null; }
};
// Our teams' real sets, by the team name in games.json: every team file here holds "=== [format] folder/name ===" blocks or one paste.
const ours = new Map<string, PokemonSet[]>(), pastes = new Map<string, string>();
const read = (f: string) => fs.readFileSync(path.join(root, f), 'utf8');
for (const f of ['engine/teams/recommended.txt', 'teams/showdown-teams.txt', 'teams/added/garchomp-z-floette.txt']) {
  for (const b of read(f).split(/^=== /m).slice(1)) pastes.set(b.split(' ===')[0].replace(/^\[.*?\]\s*/, '').replace(/^.*\//, '').trim(), b.slice(b.indexOf('\n')));
}
for (const g of games) {
  if (ours.has(g.team)) continue;
  const f = path.join(root, 'teambuilder/teams', `${g.teamId}.txt`);
  const text = pastes.get(g.team) || (g.teamId && fs.existsSync(f) ? read(`teambuilder/teams/${g.teamId}.txt`) : '');
  if (!text) continue;
  const team = importTeam(text.split('\n').filter(l => !l.startsWith('#')).join('\n'));
  // Only when it holds what we brought.
  if (team.length === 6 && g.ourBrought.every((n: string) => team.some(t => factory.baseSpeciesOf(t.species) === factory.baseSpeciesOf(n)))) ours.set(g.team, team);
}
console.log('our teams found:', [...ours.keys()].join(', '));
type M = { mine: PokemonSet[]; theirs: PokemonSet[]; heur: number; fit: number; my: PickOption[]; their: PickOption[]; row: number[]; col: number[]; sim: number };
const matchups = new Map<string, M>();
const rows: any[] = [], items: GameItem[] = [], owner: M[] = [];
const t0 = Date.now();
for (const g of games) {
  const mine = ours.get(g.team); if (!mine) continue;
  const names = [...g.oppTeam].sort(), key = g.team + '|' + names.join();
  let x = matchups.get(key);
  if (!x) {
    const theirs = fill(names); if (!theirs) continue;
    let t; try { t = matchupTable(F, mine, theirs); } catch { continue; }
    const speed = new Map<PokemonSet, number>();
    const sp = (s: PokemonSet) => { const v = speed.get(s) ?? factory.dex.species.get(s.species).baseStats.spe; speed.set(s, v); return v; };
    const { myOpts, theirOpts, heur } = heuristicMatrix(t.m, mine, theirs, sp, 4);
    const n = solveZeroSum(heur, 300);
    // The finder's fast score against this one team, from our side.
    let answer = 0, exposed = 0;
    for (let j = 0; j < 6; j++) answer += Math.max(...t.m.map(r => r[j]));
    for (const r of t.m) { const s = [...r].sort((a, b) => a - b); exposed += (s[0] + s[1]) / 2; }
    x = { mine, theirs, heur: n.value, fit: (answer + exposed) / 12, my: myOpts, their: theirOpts, row: n.row, col: n.col, sim: 0 };
    matchups.set(key, x);
    for (let k = 0; k < K; k++) {
      const r = makeRng((k + 1) * 7919), pick = (p: number[]) => { let u = r(), i = 0; while (i < p.length - 1 && (u -= p[i]) > 0) i++; return i; };
      const side = (sets: PokemonSet[], o: PickOption) => ({ mons: [...o.lead, ...o.back].map((i, q) => ({ set: sets[i], board: { species: sets[i].species, hp: 100, slot: q < 2 ? q as 0 | 1 : null } })), conditions: { mons: [] } });
      items.push({ board: { formatId: F, leadTurn: true, turn: 1, field: {}, sides: [side(mine, myOpts[pick(n.row)]), side(theirs, theirOpts[pick(n.col)])] } as any, seed: (k + 1) * 104729 });
      owner.push(x);
    }
  }
  const e = (n: string) => factory.entriesFor(n).reduce((a, u) => a + u.usage, 0);
  const lift = names.flatMap((a, i) => names.slice(i + 1).map(b => Math.log(0.25 + (factory.entriesFor(a)[0]?.teammates.find(([s]) => factory.baseSpeciesOf(s) === factory.baseSpeciesOf(b))?.[1] || 0) / Math.max(0.01, e(b)))));
  rows.push({ room: g.room, team: g.team, v: g.version, arm: g.arm, win: g.result === 'win' ? 1 : 0, r: g.rating, or: g.oppRating, opp: names, key, usage: names.reduce((a, n) => a + Math.log(e(n) + 0.005), 0) / 6, lift: lift.reduce((a, b) => a + b, 0) / lift.length });
}
console.log(`${rows.length} games, ${matchups.size} matchups, ${((Date.now() - t0) / 1000).toFixed(0)}s of setup`);
if (items.length) {
  const res = await getPool().run({ type: 'games', key: 'finder' }, items);
  res.forEach((v, i) => { owner[i].sim += (Number.isNaN(v) ? 0.5 : v) / K; });
}
const keys = [...matchups.keys()];
for (const r of rows) { const x = matchups.get(r.key)!; r.heur = x.heur; r.fit = x.fit; r.sim = K ? x.sim : null; r.m = keys.indexOf(r.key); delete r.key; }
if (dump) fs.writeFileSync(dump, JSON.stringify([...matchups.values()].map(x => ({ a: exportTeam(x.mine), b: exportTeam(x.theirs) }))));
fs.writeFileSync(out, JSON.stringify(rows));
console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(0);
