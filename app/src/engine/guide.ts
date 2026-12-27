/**
 * How to play a team: the Teams project's guide writer (src/data/guide/guide.mjs) with this app's sets and damage. The
 * words come from the sets; `matchups` are what the page has found so far about whom to lead (web/guide.js).
 */
import { toID, type PokemonSet, type PSBattle, type PSPokemon } from '../ps.ts';
import { importTeam, type SetFactory } from '../data/sets.ts';
import { loadCurated } from '../data/curated.ts';
import { regulationOf } from '../data/formats.ts';
import { teamGuide, type GuideMatchup, type TeamGuide } from '../data/guide/guide.mjs';
import meta from '../data/guide/meta.json' with { type: 'json' };
import { estimateDamage, isSpread } from './calc.ts';
import { calcBattle } from './preview.ts';
import { completeSet } from './worlds.ts';

export interface GuideFoe { id: string; name: string; share: number; species: string[]; paste: string }

const FOES = 16;
/** Who usually leads and who rarely comes is said only once this many teams have been played (or all there are). */
const ENOUGH = 6;
const WEATHER: Record<string, string> = { drought: 'sunnyday', orichalcumpulse: 'sunnyday', drizzle: 'raindance', sandstream: 'sandstorm', snowwarning: 'snowscape' };
const TERRAIN: Record<string, string> = { grassysurge: 'grassyterrain', psychicsurge: 'psychicterrain', electricsurge: 'electricterrain', hadronengine: 'electricterrain', mistysurge: 'mistyterrain' };

/** Whom to prepare for: the common teams by their share of the field, or where none are named, tournament lists (each counts the same). */
export async function guideFoes(formatId: string): Promise<GuideFoe[]> {
  if (regulationOf(formatId) === meta.regulation) return meta.teams.slice(0, FOES);
  const c = await loadCurated(formatId), seen = new Set<string>(), out: GuideFoe[] = [];
  const lists = c?.field?.teams?.length ? c.field.teams.map(t => ({ species: t.species, paste: t.paste }))
    : (c?.events || []).flatMap(e => e.teams.flatMap(t => (t.paste ? [{ species: t.pokemon, paste: t.paste }] : [])));
  for (const t of lists) {
    const key = t.species.map(toID).sort().join();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ id: key, name: t.species.slice(0, 3).join(' / '), share: 1, ...t });
    if (out.length === FOES) break;
  }
  return out;
}

/** Damage in % of full HP between your six and theirs: nobody lowered or boosted, in the weather and terrain the two bring themselves. */
function damageTable(formatId: string, mine: PokemonSet[], foes: PokemonSet[][]) {
  const at = new Map<PokemonSet, { b: PSBattle; p: PSPokemon }>(), field = (p: PSPokemon) => [WEATHER[p.ability], TERRAIN[p.ability]];
  const mineIn = new Map<PSBattle, Map<PokemonSet, PSPokemon>>();
  for (const team of foes) {
    const b = calcBattle(formatId, mine, team);
    for (const side of b.sides) for (const p of side.pokemon) p.clearBoosts();
    mineIn.set(b, new Map(mine.map((s, i) => [s, b.sides[0].pokemon[i]])));
    team.forEach((s, i) => at.set(s, { b, p: b.sides[1].pokemon[i] }));
  }
  return (a: PokemonSet, d: PokemonSet, move: string): [number, number] => {
    const foe = at.get(a) || at.get(d)!, { b } = foe, own = mineIn.get(b)!, x = own.get(a) || foe.p, y = own.get(d) || foe.p;
    const [wx, tx] = field(x), [wy, ty] = field(y), was = b.sides.map((side: any) => side.active);
    b.field.weather = wx || wy || ''; b.field.terrain = tx || ty || '';
    b.field.weatherState = { id: b.field.weather }; b.field.terrainState = { id: b.field.terrain };
    // Only these two are on the field: nobody else's aura or ability counts.
    for (const side of b.sides) { for (const p of side.active) if (p) p.isActive = false; side.active = [x, y].filter(p => p.side === side); }
    x.isActive = y.isActive = true;
    try {
      const m = b.dex.moves.get(move), e = estimateDamage(b, x, y, m.id, { spread: isSpread(m.target) });
      return [Math.floor(100 * e.min / y.maxhp), Math.floor(100 * e.max / y.maxhp)];
    } finally { x.isActive = y.isActive = false; b.sides.forEach((side: any, i: number) => { side.active = was[i]; }); }
  };
}

export async function guideFor(formatId: string, factory: SetFactory, team: PokemonSet[], matchups: GuideMatchup[] = []): Promise<{ guide: TeamGuide; foes: GuideFoe[]; guessed: string[] }> {
  if (!factory.champions) throw new Error('These guides are for Pokémon Champions regulations. Choose one at the top.');
  if (team.length !== 6) throw new Error('A guide needs a team of six.');
  const foes = await guideFoes(formatId), mine = team.map(s => completeSet(s, factory));
  const opponents = foes.map(f => ({ id: f.id, name: f.name, share: f.share, team: importTeam(f.paste).map(s => completeSet({ ...s, name: s.name || s.species }, factory)) }));
  const own = (names: string[]) => names.map(n => mine.find(s => toID(s.species) === toID(n))?.species || n);
  const known = matchups.map(m => ({ ...m, lead: own(m.lead), back: own(m.back) }));
  const damage = opponents.length ? damageTable(formatId, mine, opponents.map(o => o.team)) : null;
  const write = (matchups: GuideMatchup[]) => teamGuide({ team: mine, dex: factory.dex, matchups, opponents, damage });
  const guide = write(known);
  if (known.length && known.length < Math.min(ENOUGH, foes.length)) guide.pokemon = write([]).pokemon;
  return { guide, foes, guessed: team.filter((s, i) => STATS_LEFT(s) && !STATS_LEFT(mine[i])).map(s => s.species) };
}
/** No stat points given. */
const STATS_LEFT = (s: PokemonSet) => !Object.values(s.evs || {}).some(Boolean);
