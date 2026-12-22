// Collects the whole teams people played in a regulation into src/data/teams/<format>.json, for guessing closed teams' sets:
// the full lists of its online tournaments (as in fetch-lists.ts) and the Engine project's ladder teams (open sheets of
// public Bo3 replays: engine/teams/ladder/README.md says how to refresh them). Teams only, no players. Run it after
// either changes, then rebuild the site: fetch-teams.ts [format...]
import fs from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';
import { SetFactory, importTeam } from '../src/data/sets.ts';
import { regulationOf } from '../src/data/curated.ts';
import { loadUsage } from '../src/data/usage.ts';
import { speciesKey, type TeamsFile } from '../src/data/teams.ts';
import { toID } from '../src/ps.ts';
import { realLists } from './real-lists.ts';

const ROOT = path.join(import.meta.dirname, '..');
const LADDER: Record<string, { file: string; date: string }> = { gen9championsvgc2026regmd: { file: 'regmd-bo3.txt.gz', date: '2026-12-20' } };
const formats = process.argv.slice(2);
if (!formats.length) formats.push('gen9championsvgc2026regmd');

for (const format of formats) {
  const factory = new SetFactory(format, (await loadUsage(format, false))!), { dex } = factory;
  const out: TeamsFile = { regulation: regulationOf(format), lists: 0, ladder: 0, latest: '', pokemon: [], items: [], abilities: [], natures: [], moves: [], sets: [], teams: [] };
  const index = (list: string[]) => { const at = new Map<string, number>(); return (x: string) => { let i = at.get(x); if (i === undefined) { at.set(x, i = list.length); list.push(x); } return i; }; };
  const pokemon = index(out.pokemon), items = index(out.items), abilities = index(out.abilities), natures = index(out.natures), moves = index(out.moves);
  const sets = new Map<string, number>(), teams = new Map<string, number>();
  const add = (team: { species: string; item: string; ability: string; nature: string; moves: string[] }[], date: string) => {
    const ids = team.map(s => {
      const item = dex.items.get(s.item || ''), base = factory.baseSpeciesOf(s.species), sp = item.megaStone ? Object.keys(item.megaStone).find(b => dex.species.get(b).baseSpecies === dex.species.get(base).baseSpecies) || base : base;
      const row = [pokemon(speciesKey(sp)), items(item.exists ? item.id : ''), abilities(toID(s.ability)), natures(s.nature || 'Serious'), ...s.moves.map(toID).sort().map(moves)], key = row.join();
      let i = sets.get(key);
      if (i === undefined) { sets.set(key, i = out.sets.length); out.sets.push(row); }
      return i;
    }).sort((a, b) => a - b), key = ids.join(), at = teams.get(key);
    if (at === undefined) { teams.set(key, out.teams.length); out.teams.push([...ids, 1]); } else out.teams[at][6]++;
    if (date > out.latest) out.latest = date;
  };
  for (const t of (await realLists(format, factory)).teams) { add(t.sets, t.date); out.lists++; }
  const from = LADDER[format];
  if (from) {
    const text = gunzipSync(fs.readFileSync(path.join(ROOT, '../engine/teams/ladder', from.file))).toString('utf8');
    for (const paste of text.split(/^===.*===\s*$/m)) {
      if (!paste.trim()) continue;
      const team = importTeam(paste);
      if (team.length !== 6 || team.some(s => !factory.isLegalSpecies(s.species) || !s.moves.length || s.moves.some(m => !dex.moves.get(m).exists))) continue;
      add(team as any, from.date); out.ladder++;
    }
  }
  const file = path.join(ROOT, 'src/data/teams', `${format}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${format}: ${out.lists} tournament lists and ${out.ladder} ladder teams, ${out.teams.length} different, ${out.sets.length} different sets; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
