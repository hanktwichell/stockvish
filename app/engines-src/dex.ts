/**
 * What the harness (engine/harness) reads of Showdown's dex, as one JSON file for the browser: every entry as the simulator has it for the
 * format, less its functions. engines-src/sd.cjs answers from it as the simulator would.
 */
import { Dex, toID } from '../src/ps.ts';

const FORMAT = 'gen9championsvgc2026regmd';
/** An entry's own data. Texts and what only the simulator's site uses stay out. */
const SKIP = new Set(['desc', 'shortDesc', 'spriteid', 'sheetspriteid', 'effectType', 'fullname', 'eventData', 'encounters', 'contestType', 'zMove', 'maxMove', 'color', 'eggGroups', 'tags', 'rating', 'doublesTier', 'natDexTier', 'tier', 'formeOrder']);
const plain = (x: any) => JSON.parse(JSON.stringify(Object.fromEntries(Object.entries(x).filter(([k, v]) => !SKIP.has(k) && typeof v !== 'function' && v !== false && v !== null && v !== ''))));

export function dexTable(): string {
  const dex: any = Dex.forFormat(Dex.formats.get(FORMAT));
  if (!dex.formats.get(FORMAT).exists) throw new Error(`Showdown has no ${FORMAT}`);
  const species = dex.species.all().flatMap((s: any) => [s, ...(s.cosmeticFormes ?? []).map((f: string) => dex.species.get(f))]);
  const chart = Object.fromEntries(dex.types.all().map((t: any) => [t.id, t.damageTaken]));
  const aliases: Record<string, string> = {};
  const kinds = { species, moves: dex.moves.all(), items: dex.items.all(), abilities: dex.abilities.all(), natures: dex.natures.all(), types: dex.types.all() } as Record<string, any[]>;
  for (const [alias, to] of (dex.loadAliases?.() ?? new Map()) as Map<string, string>) aliases[alias] = toID(to);
  return JSON.stringify({ ...Object.fromEntries(Object.entries(kinds).map(([k, l]) => [k, l.map(plain)])), chart, aliases });
}
