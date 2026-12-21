/**
 * Speed tiers: your team, the opponent's and the metagame's most-used Pokémon, by their actual
 * Speed at level 50 with their sets (most common spread for the metagame). Mega Stone holders get
 * both speeds: Mega Evolution happens before moves, so the Mega's Speed sets the order on that
 * turn and after. Choice Scarf's 1.5x is applied.
 */
import type { PokemonSet, PSPokemon } from '../ps.ts';
import type { SetFactory } from '../data/sets.ts';
import type { UsageData } from '../data/usage.ts';
import { calcBattle } from './preview.ts';

export interface SpeedRow {
  species: string;
  /** Speed in battle (the Mega's when the set holds its stone). */
  speed: number;
  /** Speed before Mega Evolving, when it holds a Mega Stone. */
  before?: number;
  who: 'mine' | 'opp' | 'meta';
  /** Usage share for metagame rows (0-100). */
  usage?: number;
  scarf?: boolean;
}

const CHUNK = 20;

/** Each set's Speed as calcBattle() sees it (Mega Evolved where it can, items applied). */
function speeds(formatId: string, sets: PokemonSet[]): { species: string; speed: number }[] {
  const out: { species: string; speed: number }[] = [];
  for (let i = 0; i < sets.length; i += CHUNK) {
    const part = sets.slice(i, i + CHUNK);
    // Team preview needs a few Pokémon per side: pad short lists with copies and read only the real ones.
    const padded = [...part, ...Array(Math.max(0, 4 - part.length)).fill(part[0])];
    const b = calcBattle(formatId, padded, padded);
    b.sides[0].pokemon.slice(0, part.length).forEach((p: PSPokemon) => out.push({ species: p.species.name, speed: p.getStat('spe', false, false) }));
  }
  return out;
}

export function speedTiers(formatId: string, factory: SetFactory, usage: UsageData, mine: PokemonSet[], opp: PokemonSet[], top = 30): SpeedRow[] {
  const isStone = (set: PokemonSet) => !!(set.item && factory.dex.items.get(set.item).megaStone);
  const rows: SpeedRow[] = [];
  const add = (sets: PokemonSet[], who: SpeedRow['who'], usageOf?: (i: number) => number) => {
    if (!sets.length) return;
    const after = speeds(formatId, sets);
    // Before Mega Evolving: the same set without its stone.
    const stoneIdx = sets.map((s, i) => (isStone(s) ? i : -1)).filter(i => i >= 0);
    const before = new Map(stoneIdx.map((i, k) => [i, k]));
    const plain = stoneIdx.length ? speeds(formatId, stoneIdx.map(i => ({ ...sets[i], item: '' }))) : [];
    sets.forEach((s, i) => {
      // The stat outside battle doesn't apply Choice Scarf, so it's done here.
      const scarf = factory.dex.items.get(s.item || '').id === 'choicescarf';
      rows.push({
      species: after[i].species, speed: scarf ? Math.floor(after[i].speed * 1.5) : after[i].speed,
      ...(before.has(i) ? { before: plain[before.get(i)!].speed } : {}),
      who, ...(usageOf ? { usage: usageOf(i) } : {}),
      ...(scarf ? { scarf: true } : {}),
      });
    });
  };
  add(mine, 'mine');
  add(opp, 'opp');
  // The metagame's most-used Pokémon not already listed.
  const listed = new Set([...mine, ...opp].map(s => factory.baseSpeciesOf(s.species)));
  const meta: { set: PokemonSet; usage: number }[] = [];
  for (const e of usage.entries) {
    if (meta.length >= top) break;
    if (!factory.isLegalSpecies(e.species) || listed.has(factory.baseSpeciesOf(e.species))) continue;
    try {
      const set = factory.likelySet(e.species);
      if (!set.moves.length) continue;
      listed.add(factory.baseSpeciesOf(e.species));
      meta.push({ set, usage: Math.round(e.usage * 1000) / 10 });
    } catch { /* no set data */ }
  }
  add(meta.map(x => x.set), 'meta', i => meta[i].usage);
  return rows.sort((a, b) => b.speed - a.speed);
}
