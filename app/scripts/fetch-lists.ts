// Collects the full team lists of a regulation's online tournaments (public, play.limitlesstcg.com) into
// src/data/lists/<format>.json: how often each Pokémon ran each item, move, nature and whole set, and the exact lists of the
// top cuts the app shows. Reads the tournaments from teambuilder/meta/events; run it after new ones arrive, then rebuild
// the site: fetch-lists.ts [format...]. Downloads are kept in cache/, so only new events are fetched.
import fs from 'node:fs';
import path from 'node:path';
import { SetFactory, exportTeam } from '../src/data/sets.ts';
import { regulationOf } from '../src/data/curated.ts';
import { loadUsage } from '../src/data/usage.ts';
import type { ListedPokemon, Lists } from '../src/data/lists.ts';
import { toID } from '../src/ps.ts';
import { fullSet, realLists } from './real-lists.ts';

const TOP = 8, ROOT = path.join(import.meta.dirname, '..');
const formats = process.argv.slice(2);
if (!formats.length) formats.push('gen9championsvgc2026regmd', 'gen9championsvgc2026regmc');

for (const format of formats) {
  const factory = new SetFactory(format, (await loadUsage(format, false))!);
  const out: Lists = { regulation: regulationOf(format), latest: '', events: 0, teams: 0, pokemon: {}, top: {} };
  const { teams, unreadable } = await realLists(format, factory);
  out.teams = teams.length;
  out.events = new Set(teams.map(t => t.event)).size;
  for (const { event, date, placing, sets } of teams) {
    if (date > out.latest) out.latest = date;
    for (const s of sets) {
      const e: ListedPokemon = out.pokemon[toID(s.name)] ||= { name: s.name, n: 0, items: {}, abilities: {}, natures: {}, moves: {}, mates: {}, sets: [] };
      const add = (o: Record<string, number>, k: string) => { o[k] = (o[k] || 0) + 1; };
      e.n++; if (s.item) add(e.items, s.item); add(e.abilities, s.ability); add(e.natures, s.nature);
      for (const m of s.moves) add(e.moves, m);
      for (const x of sets) if (x !== s) add(e.mates, x.name);
      let set = e.sets.find(x => x.item === s.item && x.moves.join() === s.moves.join());
      if (!set) e.sets.push(set = { item: s.item, moves: s.moves, ability: s.ability, nature: s.nature, n: 0 });
      set.n++;
    }
    if (placing && placing <= TOP) (out.top[event] ||= {})[placing] = exportTeam(sets.map(s => fullSet(factory, s)));
  }
  // One-off choices are noise and most of the bytes.
  for (const [k, e] of Object.entries(out.pokemon)) {
    if (e.n < 3) { delete out.pokemon[k]; continue; }
    e.sets = e.sets.filter(s => s.n >= 2).sort((a, b) => b.n - a.n).slice(0, 12);
    for (const f of ['items', 'abilities', 'natures', 'moves', 'mates'] as const) e[f] = Object.fromEntries(Object.entries(e[f]).filter(([, n]) => n >= 2 || n / e.n >= 0.02).sort((a, b) => b[1] - a[1]));
  }
  const file = path.join(ROOT, 'src/data/lists', `${format}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${format}: ${out.teams} lists from ${out.events} events up to ${out.latest}, ${Object.keys(out.pokemon).length} Pokémon, ${unreadable} unreadable sets; ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}
