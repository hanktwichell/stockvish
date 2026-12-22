// How strong are the finder's teams against opponents it never saw? Every team in the given files (finder-find.ts)
// plays the same games against real opposing teams from the ladder log, with common sets:
// finder-judge.ts <app|engine: whose simulator and players> <opponents> <games each> <teams per run> <file...>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, exportTeam, importTeam, makeRng } from '../src/data/sets.ts';
import { matchupTable, heuristicMatrix, type PickOption } from '../src/engine/preview.ts';
import { solveZeroSum } from '../src/engine/nash.ts';
import { getPool } from '../src/engine/pool.ts';
import { toID, type PokemonSet } from '../src/ps.ts';
import type { GameItem } from '../src/engine/sim.ts';

const [judge, nOpp, nGames, nTop, ...files] = process.argv.slice(2), F = 'gen9championsvgc2026regmd';
const log = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../../ladder/games.json'), 'utf8')).games;
const factory = new SetFactory(F, (await loadUsage(F))!);
const seen = new Set<string>(), opponents: PokemonSet[][] = [], rnd = makeRng(4242);
for (const g of log.filter((g: any) => g.oppTeam.length === 6 && g.oppRating >= 1300).map((g: any) => ({ g, k: rnd() })).sort((a: any, b: any) => a.k - b.k).map((x: any) => x.g)) {
  const names = [...g.oppTeam].sort(), used = new Set<string>(); let megas = 0;
  if (seen.has(names.join()) || opponents.length >= +nOpp) continue;
  seen.add(names.join());
  try {
    opponents.push(names.map((n: string) => {
      let s = factory.likelySet(n, {}, used);
      if (s.item && factory.dex.items.get(s.item).megaStone && ++megas > 2) s = factory.likelySet(n, { item: '' }, used);
      if (s.item) used.add(toID(s.item));
      return s;
    }));
  } catch { /* a Pokémon this app doesn't know */ }
}
const teams = files.flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')).flatMap((r: any) => r.teams.slice(0, +nTop).map((t: any, rank: number) => ({ f: path.basename(f, '.json'), seed: r.seed, rank, said: t.winRate, species: t.species, sets: importTeam(t.paste) as PokemonSet[] }))));
const win = teams.map(() => 0);
let per = opponents.length * +nGames;
if (judge === 'engine') {
  // The main engine's simulator and its player modelled on human games: nothing the finder uses.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'judge-')), file = (name: string, list: PokemonSet[][]) => {
    const f = path.join(dir, name);
    fs.writeFileSync(f, list.map((t, i) => `=== [${F}] T${i} ===\n\n${exportTeam(t)}\n`).join('\n'));
    return f;
  };
  const out = execFileSync(path.join(import.meta.dirname, '../../engine/target/release/teameval'), [file('teams', teams.map(t => t.sets)), file('gauntlet', opponents), `games=${per}`, 'player=human', 'opp=human'], { cwd: path.join(import.meta.dirname, '../../engine'), encoding: 'utf8' });
  if (process.env.DEBUG) console.log(out);
  for (const m of out.matchAll(/([\d.]+)%?[^\n]*\bT(\d+)\b/g)) win[+m[2]] = 100 * +m[1];
  fs.rmSync(dir, { recursive: true });
} else {
const speed = (s: PokemonSet) => factory.dex.species.get(s.species).baseStats.spe;
const items: GameItem[] = [], owner: number[] = [];
const side = (sets: PokemonSet[], o: PickOption) => ({ mons: [...o.lead, ...o.back].map((i, q) => ({ set: sets[i], board: { species: sets[i].species, hp: 100, slot: q < 2 ? q as 0 | 1 : null } })), conditions: { mons: [] } });
teams.forEach((t, ti) => opponents.forEach((o, oi) => {
  const { myOpts, theirOpts, heur } = heuristicMatrix(matchupTable(F, t.sets, o).m, t.sets, o, speed, 4), nash = solveZeroSum(heur, 100);
  for (let g = 0; g < +nGames; g++) {
    const r = makeRng((oi * 512 + g + 1) * 7919), pick = (p: number[]) => { let u = r(), i = 0; while (i < p.length - 1 && (u -= p[i]) > 0) i++; return i; };
    items.push({ board: { formatId: F, leadTurn: true, turn: 1, field: {}, sides: [side(t.sets, myOpts[pick(nash.row)]), side(o, theirOpts[pick(nash.col)])] } as any, seed: (oi * 512 + g + 1) * 104729 });
    owner.push(ti);
  }
}));
const values = await getPool().run({ type: 'games', key: 'finder' }, items);
values.forEach((v, i) => { win[owner[i]] += (Number.isNaN(v) ? 0.5 : v) / per * 100; });
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;
console.log(`${opponents.length} ladder teams, ${per} games per team (each ±${(98 / Math.sqrt(per)).toFixed(0)})`);
for (const f of [...new Set(teams.map(t => t.f))]) {
  const own = teams.map((t, i) => ({ ...t, w: win[i] })).filter(t => t.f === f), first = own.filter(t => !t.rank);
  console.log(`${f.padEnd(18)} first team ${mean(first.map(t => t.w)).toFixed(1)}% (finder said ${mean(first.map(t => t.said)).toFixed(1)}%), all ${mean(own.map(t => t.w)).toFixed(1)}%  [${own.map(t => t.w.toFixed(0)).join(' ')}]`);
}
process.exit(0);
