/** The spectator's screen of a battle in the simulator, as the page reads one (web/battle-image.js): for the Watch tests. */
import { dexFor, type PokemonSet } from '../src/ps.ts';
import type { Reading } from '../src/engine/watch.ts';
import NAMES from '../src/data/names.json' with { type: 'json' };

const names = NAMES as unknown as { species: Record<string, string[]> }, dex = dexFor('gen9championsvgc2026regmc');
const nameOf = (species: string, lang: number) => { const n = names.species[String(dex.species.get(species).num)]; return n[lang] || n[0]; };
const TIMERS: Record<string, [string, number]> = { tailwind: ['Tailwind', 4], reflect: ['Reflect', 5], lightscreen: ['Light Screen', 5], auroraveil: ['Aurora Veil', 5] };
const WEATHER: Record<string, string> = { raindance: 'Rain', sunnyday: 'Harsh Sunlight', sandstorm: 'Sandstorm', snowscape: 'Snow' };

/** The spectator's screen of a battle at a moment of choice. `order`: whose icon is where. */
export function screen(battle: any, all: PokemonSet[][], order: number[][], lang: number, flipped: boolean): Reading {
  const sides = flipped ? [1, 0] : [0, 1], pct = (p: any) => Math.max(1, Math.ceil(p.hp / p.maxhp * 100));
  const base = (p: any) => dex.species.get(p.set.species).name;
  return {
    view: 'spectator',
    slots: sides.flatMap(s => [0, 1].map(k => {
      const p = battle.sides[s].active[k];
      return p && !p.fainted && p.hp > 0 ? { name: nameOf(base(p), lang), number: String(pct(p)), bar: p.hp / p.maxhp * 0.98, status: p.status === 'tox' ? 'psn' : p.status || '' } : null;
    })),
    icons: sides.map(s => order[s].map(i => {
      const p = battle.sides[s].pokemon.find((q: any) => base(q) === all[s][i].species);
      const active = !!p && !p.fainted && battle.sides[s].active.includes(p), seen = !!p && (p.previouslySwitchedIn > 0 || p.fainted);
      return { active, fainted: !!p?.fainted, hp: seen ? p.hp / p.maxhp : null, status: seen && !p.fainted ? (p.status === 'tox' ? 'psn' : p.status || '') : '' };
    })),
    conditions: [
      ...(WEATHER[battle.field.weather] ? [{ zone: 'field', text: WEATHER[battle.field.weather], count: `${battle.field.weatherState.duration}/5` }] : []),
      ...(battle.field.terrain ? [{ zone: 'field', text: dex.moves.get(battle.field.terrain).name, count: `${battle.field.terrainState.duration}/5` }] : []),
      ...sides.flatMap((s, k) => Object.entries(battle.sides[s].sideConditions).filter(([id]) => TIMERS[id]).map(([id, c]: any) => ({ zone: k ? 'right' : 'left', text: TIMERS[id][0], count: `${c.duration}/${TIMERS[id][1]}` }))),
    ],
  };
}
