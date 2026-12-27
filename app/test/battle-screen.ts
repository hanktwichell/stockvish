/** The spectator's screen of a battle in the simulator, as the page reads one (web/battle-image.js): for the Watch tests. */
import { Battle, dexFor, type PokemonSet } from '../src/ps.ts';
import { makeRng } from '../src/data/sets.ts';
import { policyChoice } from '../src/engine/policy.ts';
import type { Reading, WatchPast } from '../src/engine/watch.ts';
import type { Said } from '../src/engine/battle-text.ts';
import { linesOf } from './battle-lines.ts';
import NAMES from '../src/data/names.json' with { type: 'json' };

const names = NAMES as unknown as { species: Record<string, string[]> }, format = 'gen9championsvgc2026regmc', dex = dexFor(format);
const nameOf = (species: string, lang: number) => { const n = names.species[String(dex.species.get(species).num)]; return n[lang] || n[0]; };
const TIMERS: Record<string, [string, number]> = { tailwind: ['Tailwind', 4], reflect: ['Reflect', 5], lightscreen: ['Light Screen', 5], auroraveil: ['Aurora Veil', 5] };
const ROOMS: Record<string, string> = { trickroom: 'Trick Room', gravity: 'Gravity' };
const WEATHER: Record<string, string> = { raindance: 'Rain', sunnyday: 'Harsh Sunlight', sandstorm: 'Sandstorm', snowscape: 'Snow' };

/** The spectator's screen of a battle at a moment of choice. `order`: whose icon is where. */
export function screen(battle: any, all: PokemonSet[][], order: number[][], lang: number, flipped: boolean): Reading {
  const sides = flipped ? [1, 0] : [0, 1], pct = (p: any) => Math.max(1, Math.floor(p.hp / p.maxhp * 100));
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
      ...Object.entries(battle.field.pseudoWeather).filter(([id]) => ROOMS[id]).map(([id, c]: any) => ({ zone: 'field', text: ROOMS[id], count: `${c.duration}/5` })),
      ...sides.flatMap((s, k) => Object.entries(battle.sides[s].sideConditions).filter(([id]) => TIMERS[id]).map(([id, c]: any) => ({ zone: k ? 'right' : 'left', text: TIMERS[id][0], count: `${c.duration}/${TIMERS[id][1]}` }))),
    ],
  };
}

export type Past = WatchPast & { reading: Reading };
/** A game as the page would read it: one reading a turn, with the lines before it. */
export function record(all: PokemonSet[][], g: number): { steps: Past[]; /** What is written after the last screen. */ rest: Said[]; /** The side that won. */ won: 0 | 1 | null } {
  const rng = makeRng(g + 1), pick = all.map(t => t.map((_, i) => i).sort(() => rng() - 0.5).slice(0, 4)), order = all.map(t => t.map((_, i) => i).sort(() => rng() - 0.5));
  const battle = new Battle({ formatid: format as any, seed: [g + 1, 2, 3, 4] }), steps: Past[] = [];
  all.forEach((t, s) => battle.setPlayer(s ? 'p2' : 'p1', { name: `P${s}`, team: t.map(x => ({ ...x })) }));
  if (battle.requestState === 'teampreview') battle.makeChoices(...pick.map(p => 'team ' + p.map(i => i + 1).join('')));
  let turn = 0, at = 0, said: Said[] = [];
  const on = new Map<string, string>();
  for (let guard = 0; guard < 80 && !battle.ended; guard++) {
    said.push(...linesOf(battle.log.slice(at).filter((_: string, i: number, a: string[]) => !a[i - 2]?.startsWith('|split')), dex, 'en', false, on));
    at = battle.log.length;
    if (battle.requestState === 'move' && battle.turn !== turn) { turn = battle.turn; steps.push({ reading: screen(battle, all, order, 0, false), said, script: 'eng' }); said = []; }
    const choices = [0, 1].map(s => (battle.sides[s].requestState || (battle.sides[s].activeRequest && !battle.sides[s].activeRequest.wait) ? policyChoice(battle, s, rng) : ''));
    battle.log.length = at; // the policy's damage estimates write there too
    battle.makeChoices(...choices);
  }
  said.push(...linesOf(battle.log.slice(at).filter((_: string, i: number, a: string[]) => !a[i - 2]?.startsWith('|split')), dex, 'en', false, on));
  return { steps, rest: said, won: !battle.ended || !battle.winner ? null : battle.winner === 'P0' ? 0 : 1 };
}
