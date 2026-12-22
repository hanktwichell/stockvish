// Do the finder's scores agree with real results? Every distinct team of the regulation's online tournaments (six
// species and Megas are known, so each gets its common sets, as in the finder) plays quick games against a field drawn
// from them. finder-vs-tournaments.py then compares those win rates, and ratings of the Pokémon, with the teams' records:
// finder-vs-tournaments.ts <out.json> [field size] [games per opponent] [format]
import fs from 'node:fs';
import path from 'node:path';
import { regulationOf } from '../src/data/curated.ts';
import { loadUsage } from '../src/data/usage.ts';
import { SetFactory, exportTeam, makeRng } from '../src/data/sets.ts';
import { getPool } from '../src/engine/pool.ts';
import type { MatchItem } from '../src/engine/fast-games.ts';
import { toID, type PokemonSet } from '../src/ps.ts';

const [out, nField = '30', nGames = '4', F = 'gen9championsvgc2026regmd'] = process.argv.slice(2);
const dir = path.join(import.meta.dirname, '../../teambuilder/meta/events');
const factory = new SetFactory(F, (await loadUsage(F))!);
type Row = { event: string; player: string; w: number; l: number };
const teams = new Map<string, { species: string[]; sets: PokemonSet[]; rows: Row[] }>();
let bad = 0;
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
  const e = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  if (e.regulation !== regulationOf(F) || e.kind !== 'online') continue;
  for (const t of e.teams) {
    if (!t.record || t.pokemon.length !== 6) { bad++; continue; }
    const megas: string[] = t.megaForms ?? [];
    const species = t.pokemon.map((n: string) => megas.find(m => toID(factory.dex.species.get(m).baseSpecies) === toID(factory.dex.species.get(n).baseSpecies)) ?? n).sort();
    const key = species.join('/');
    if (!teams.has(key)) {
      const used = new Set<string>();
      try {
        const order = [...species].sort((a, b) => +factory.dex.species.get(b).isMega! - +factory.dex.species.get(a).isMega! || 0);
        const sets = order.map(n => { const s = factory.likelySet(n, factory.dex.species.get(n).isMega ? {} : { noMega: true }, used); if (s.item) used.add(toID(s.item)); return s; });
        teams.set(key, { species, sets, rows: [] });
      } catch { bad++; continue; }
    }
    const [w, l] = t.record.split('-').map(Number);
    teams.get(key)!.rows.push({ event: f.slice(0, -5), player: t.player.toLowerCase(), w, l });
  }
}
const list = [...teams.values()], rng = makeRng(77), entries = list.flatMap((t, i) => t.rows.map(() => i));
const field: number[] = []; while (field.length < +nField) { const i = entries[Math.floor(rng() * entries.length)]; if (!field.includes(i)) field.push(i); }
console.log(`${list.length} teams, ${entries.length} entries, ${bad} skipped`);
const res: any = { teams: list.map(t => ({ species: t.species, rows: t.rows, paste: exportTeam(t.sets) })), field };
const n = +nGames, blocks = res.teams.flatMap((t: any) => field.map(o => ({ a: t.paste, b: res.teams[o].paste, seed: o, lo: 0, hi: n, scout: 0 })));
const values = await getPool().run<MatchItem>({ type: 'matches', key: 'finder' }, blocks);
res.fast = list.map((_, a) => { let sum = 0; for (let k = a * field.length * n; k < (a + 1) * field.length * n; k++) sum += values[k]; return sum / field.length / n; });
fs.writeFileSync(out, JSON.stringify(res));
process.exit(0);
