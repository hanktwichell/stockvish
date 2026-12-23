/**
 * Builds src/data/names.json: the names of everything legal in Pokémon Champions, in every language
 * of the game, for reading a team from a picture (src/data/team-image.ts).
 *
 *   npx tsx scripts/build-names.ts [--from DIR]
 *
 * The names come from PokéAPI's public tables (github.com/PokeAPI/pokeapi, data/v2/csv). --from reads
 * already downloaded copies. Run it again when a regulation adds Pokémon, moves or items; it lists
 * what has no name.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { listVgcFormats, formatDex } from '../src/data/formats.ts';
import { SetFactory } from '../src/data/sets.ts';
import { LANGS, type NameFile } from '../src/data/team-image.ts';

const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
/** PokéAPI's language numbers, in the order of LANGS. */
const LANG_IDS: Record<(typeof LANGS)[number], number> = { en: 9, fr: 5, de: 6, es: 7, 'es-419': 14, it: 8, ja: 11, ko: 3, 'zh-hant': 4, 'zh-hans': 12 };

const from = process.argv.includes('--from') ? process.argv[process.argv.indexOf('--from') + 1] : null;

async function table(name: string): Promise<string[][]> {
  const text = from ? readFileSync(join(from, name + '.csv'), 'utf8') : await (await fetch(BASE + name + '.csv')).text();
  return text.trim().split('\n').slice(1).map(line => {
    const out: string[] = [];
    for (const m of line.replace(/\r$/, '').matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)) out.push(m[1] !== undefined ? m[1].replace(/""/g, '"') : m[2]);
    return out;
  });
}

/** Names by Showdown id: the identifier table gives the number, the names table the words. */
async function names(idTable: string | null, nameTable: string): Promise<Map<string, string[]>> {
  const ids = new Map<string, string>();
  if (idTable) for (const r of await table(idTable)) ids.set(r[0], r[1].replace(/[^a-z0-9]/g, ''));
  const out = new Map<string, string[]>();
  const order = LANGS.map(l => String(LANG_IDS[l]));
  for (const [id, lang, name] of await table(nameTable)) {
    const key = idTable ? ids.get(id) : id;
    const at = order.indexOf(lang);
    if (!key || at < 0) continue;
    // "10 000 000 Volt Thunderbolt" and other names carry odd spaces; one plain space reads the same.
    (out.get(key) || out.set(key, LANGS.map(() => '')).get(key)!)[at] = name.replace(/\s+/g, ' ').trim();
  }
  return out;
}

const formats = listVgcFormats().filter(f => f.champions);
const wanted = { species: new Set<string>(), moves: new Set<string>(), abilities: new Set<string>(), items: new Set<string>() };
const english = new Map<string, string>();
for (const f of formats) {
  const dex = formatDex(f.id);
  const factory = new SetFactory(f.id, null);
  for (const sp of dex.species.all()) {
    if (!sp.exists || sp.num <= 0 || sp.battleOnly || sp.isMega || !factory.isLegalSpecies(sp.name)) continue;
    wanted.species.add(String(sp.num));
    english.set('s' + sp.num, sp.baseSpecies);
    for (const a of Object.values(sp.abilities) as string[]) { const id = dex.abilities.get(a).id; wanted.abilities.add(id); english.set('a' + id, a); }
    for (const m of factory.learnableMoves(sp)) { const move = dex.moves.get(m); if (move.exists && !move.isNonstandard) { wanted.moves.add(move.id); english.set('m' + move.id, move.name); } }
  }
  for (const it of dex.items.all()) if (it.exists && !it.isNonstandard && !it.isPokeball) { wanted.items.add(it.id); english.set('i' + it.id, it.name); }
}

const sources = {
  species: await names(null, 'pokemon_species_names'),
  moves: await names('moves', 'move_names'),
  abilities: await names('abilities', 'ability_names'),
  items: await names('items', 'item_names'),
};
sources.items.set('leek', sources.items.get('leek') || sources.items.get('stick') || []); // renamed in Generation VIII
/** Where the game's own screen shows another name than PokéAPI's table, as seen on real screenshots. */
const ON_SCREEN: ['species' | 'moves' | 'abilities' | 'items', string, (typeof LANGS)[number], string][] = [
  ['moves', 'zapcannon', 'it', 'Elettrocannone'],
];
for (const [kind, id, lang, name] of ON_SCREEN) sources[kind].get(id)![LANGS.indexOf(lang)] = name;
const out = { langs: LANGS, species: {}, moves: {}, abilities: {}, items: {} } as unknown as NameFile;
for (const kind of ['species', 'moves', 'abilities', 'items'] as const) {
  const gaps: string[] = [];
  for (const id of [...wanted[kind]].sort()) {
    const row = sources[kind].get(id) || LANGS.map(() => '');
    row[0] ||= english.get(kind[0] + id)!;
    row[LANGS.indexOf('es-419')] ||= row[LANGS.indexOf('es')];
    const missing = LANGS.filter((_, i) => !row[i]);
    if (missing.length) gaps.push(`${row[0]} (${missing.join(' ')})`);
    out[kind][id] = row;
  }
  console.log(`${kind}: ${Object.keys(out[kind]).length} names${gaps.length ? `, ${gaps.length} with gaps: ${gaps.join(', ')}` : ', complete'}`);
}
writeFileSync(new URL('../src/data/names.json', import.meta.url), '{\n' + Object.entries(out).map(([k, v]) => k === 'langs' ? `"langs":${JSON.stringify(v)}` : `"${k}":{\n${Object.entries(v).map(([id, row]) => `${JSON.stringify(id)}:${JSON.stringify(row)}`).join(',\n')}\n}`).join(',\n') + '\n}\n');
