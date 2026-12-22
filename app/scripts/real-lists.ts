/** The full team lists of a regulation's online tournaments, for fetch-lists.ts and tune-sets.ts (public, play.limitlesstcg.com). */
import fs from 'node:fs';
import path from 'node:path';
import type { SetFactory } from '../src/data/sets.ts';
import { TEAMBUILDER_DIR, regulationOf } from '../src/data/curated.ts';
import { CACHE_DIR } from '../src/data/usage.ts';
import { spreadFor } from '../src/data/lists.ts';
import type { PokemonSet } from '../src/ps.ts';

/** `name`: the Mega, for one holding its stone. Items, abilities and moves are ids. */
export interface RealSet { name: string; species: string; item: string; ability: string; nature: string; moves: string[] }
export interface RealTeam { event: string; date: string; placing: number | null; sets: RealSet[] }

/** One tournament's lists. Downloads are kept in cache/, so only new events are fetched. */
async function standings(id: string): Promise<any[] | null> {
  const p = path.join(CACHE_DIR, 'standings', `${id}.json`);
  if (fs.existsSync(p)) return JSON.parse(fs.readFileSync(p, 'utf8'));
  await new Promise(r => setTimeout(r, 1000));
  const res = await fetch(`https://play.limitlesstcg.com/api/tournaments/${id}/standings`);
  if (!res.ok) { console.warn(`  ${id}: HTTP ${res.status}`); return null; }
  const json = await res.json() as any[];
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, JSON.stringify(json));
  return json;
}

/** Every readable list from the tournaments in teambuilder/meta/events, and how many sets couldn't be read. */
export async function realLists(format: string, factory: SetFactory): Promise<{ teams: RealTeam[]; unreadable: number }> {
  const { dex } = factory, dir = path.join(TEAMBUILDER_DIR, 'meta/events'), regulation = regulationOf(format), teams: RealTeam[] = [];
  let unreadable = 0;
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const text = fs.readFileSync(path.join(dir, f), 'utf8'), event = JSON.parse(text), id = /limitlesstcg\.com\/tournament\/([0-9a-f]{24})/.exec(text)?.[1];
    if (event.regulation !== regulation || event.kind !== 'online' || !id) continue;
    for (const p of await standings(id) || []) {
      if (p.decklist?.length !== 6) continue;
      const sets: RealSet[] = p.decklist.flatMap((d: any) => {
        const sp = dex.species.get(d.id), item = dex.items.get(d.item || ''), ability = dex.abilities.get(d.ability || ''), moves = (d.attacks || []).map((m: string) => dex.moves.get(m)).filter((m: any) => m.exists);
        if (!sp.exists || !factory.isLegalSpecies(sp.name) || (d.item && !item.exists) || !ability.exists || moves.length !== (d.attacks || []).length || !moves.length || !dex.natures.get(d.nature || '').exists) return [];
        return [{ name: item.megaStone?.[sp.name] || sp.name, species: sp.name, item: item.exists ? item.id : '', ability: ability.id, nature: d.nature, moves: moves.map((m: any) => m.id).sort() }];
      });
      unreadable += 6 - sets.length;
      if (sets.length === 6) teams.push({ event: f.slice(0, -5), date: event.date, placing: p.placing || null, sets });
    }
  }
  return { teams, unreadable };
}

/** A listed set as a full one, with the usual stat points for its nature: lists don't give them. */
export function fullSet(factory: SetFactory, s: RealSet): PokemonSet {
  const { dex } = factory;
  return {
    name: s.species, species: s.species, item: s.item ? dex.items.get(s.item).name : '', ability: dex.abilities.get(s.ability).name, moves: s.moves.map(m => dex.moves.get(m).name), nature: s.nature,
    evs: spreadFor(s.nature, factory.entriesFor(s.name)[0]?.spreads || [], s.moves.map(m => dex.moves.get(m).category), dex.natures.get(s.nature)), level: 50, gender: '', ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
  } as PokemonSet;
}
