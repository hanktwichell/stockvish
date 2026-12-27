// Makes the Meta tab's data from scripts/meta/publish.py's output (cache/meta/publish.json), with proper names and whole
// Showdown exports: web/meta.json (the forecast, teams to bring, every major of the season, the blind test) and
// src/data/field/<format>.json (real teams to test against: the forecast field, or a past regulation's top cuts).
// No player names. Run: python3 scripts/meta/publish.py && npx tsx scripts/build-meta.ts
import fs from 'node:fs';
import path from 'node:path';
import { SetFactory, exportTeam } from '../src/data/sets.ts';
import { loadUsage, loadLists } from '../src/data/usage.ts';
import { toID, type PokemonSet } from '../src/ps.ts';
import { fullSet } from './real-lists.ts';

type Mon = { s: string; mega: string | null; item: string; ability: string; moves: string[]; nature: string };
const ROOT = path.join(import.meta.dirname, '..'), raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'cache/meta/publish.json'), 'utf8'));
const FORMATS: Record<string, string> = { 'M-D': 'gen9championsvgc2026regmd', 'M-C': 'gen9championsvgc2026regmc', 'M-B': 'gen9championsvgc2026regmb' };
const factories = new Map<string, SetFactory>();
for (const [r, f] of Object.entries(FORMATS)) factories.set(r, new SetFactory(f, (await loadUsage(f))!));
const main = factories.get('M-D')!, { dex } = main;

const ODD: Record<string, string> = { 'tauros-aqua-paldea': 'Tauros-Paldea-Aqua', 'tauros-blaze-paldea': 'Tauros-Paldea-Blaze', 'tauros-paldea': 'Tauros-Paldea-Combat', gourgeistsize: 'Gourgeist', vivillonsavannapattern: 'Vivillon', 'floette-eternal-mega': 'Floette-Mega', 'meowstic-mega': 'Meowstic-M-Mega', 'meowstic-f-mega': 'Meowstic-F-Mega' };
const unknown = new Set<string>();
/** "raichu-megay" → "Raichu-Mega-Y" */
function name(id: string): string {
  const sp = dex.species.get(ODD[id] || id);
  if (!sp.exists) { unknown.add(id); return id; }
  return sp.name;
}
const natures = new Map<string, string>();
/** A list as full sets, or null if something in it can't be read. Majors' lists don't say the nature: the usual one with that item. */
function sets(team: Mon[], reg: string): PokemonSet[] | null {
  const factory = factories.get(reg) || main, lists = loadListsOnce(reg), out: PokemonSet[] = [];
  for (const m of team) {
    const species = name(m.s), sp = dex.species.get(species), item = dex.items.get(m.item), ability = dex.abilities.get(m.ability), moves = m.moves.map(x => dex.moves.get(x));
    if (process.env.SAY && (!sp.exists || !factory.isLegalSpecies(sp.name) || (m.item && !item.exists) || !ability.exists || moves.some(x => !x.exists))) console.log(reg, m, sp.exists, factory.isLegalSpecies(sp.name));
    if (!sp.exists || !factory.isLegalSpecies(sp.name) || (m.item && !item.exists) || !ability.exists || !moves.length || moves.some(x => !x.exists)) return null;
    const mega = item.megaStone?.[sp.name] || sp.name;
    let nature = dex.natures.get(m.nature).exists ? dex.natures.get(m.nature).name : '';
    if (!nature) {
      const k = key(reg, mega, m.item);
      if (!natures.has(k)) {
        const listed = lists?.pokemon[toID(mega)], same = new Map<string, number>();
        for (const s of listed?.sets || []) if (s.item === m.item) same.set(s.nature, (same.get(s.nature) || 0) + s.n);
        const best = [...same].sort((a, b) => b[1] - a[1])[0]?.[0] || Object.entries(listed?.natures || {}).sort((a, b) => b[1] - a[1])[0]?.[0] || factory.entriesFor(mega)[0]?.spreads[0]?.[0].split(':')[0] || 'Hardy';
        natures.set(k, best);
      }
      nature = natures.get(k)!;
    }
    out.push(fullSet(factory, { name: mega, species: sp.name, item: item.exists ? item.id : '', ability: ability.id, nature, moves: moves.map(x => x.id) }));
  }
  return out;
}
function key(reg: string, mega: string, item: string) { return `${reg}|${mega}|${item}`; }
const listCache = new Map<string, ReturnType<typeof loadLists>>();
function loadListsOnce(reg: string) { if (!listCache.has(reg)) listCache.set(reg, FORMATS[reg] ? loadLists(FORMATS[reg]) : null); return listCache.get(reg)!; }

const PLACES: [RegExp, string][] = [[/World/, 'Worlds'], [/North America/, 'NAIC'], [/Latin America/, 'LAIC'], [/Europe/, 'EUIC'], [/^(?:\d{4} )?(.+?) Pok/, '$1']];
const event = (t: string) => { for (const [re, to] of PLACES) { const m = re.exec(t); if (m) return to.replace('$1', m[1] || '').replace('Gdansk', 'Gdańsk'); } return clean(t); };
const clean = (t: string) => t.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, '').replace(/\s+/g, ' ').replace(/\s*\|.*$/, '').trim();
const label = (x: any) => ({ event: /Pok.mon VGC? .*(Champ|Spec|Inter|Reg)|World Champ/.test(x.event) ? event(x.event) : clean(x.event), date: x.date, place: x.place });
/** The six as they fight: Megas as Megas. */
const six = (team: Mon[]) => team.map(m => { const n = name(m.s), it = dex.items.get(m.item); return it.megaStone?.[n] || n; });
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** The teams to bring, each once; a view of the forecast names its own by their place in this list. */
const roster: any[] = [], places = new Map<string, number | null>();
const bring = (l: any[]) => l.flatMap(b => {
  if (!places.has(b.n)) { const s = sets(b.team, raw.next.reg); places.set(b.n, s ? roster.push({ ...label(b), species: six(b.team), played: b.played, near: b.near, paste: exportTeam(s) }) - 1 : null); }
  const k = places.get(b.n)!; return k === null ? [] : [k];
}).slice(0, 8);
const builds = (l: any) => Object.entries<any[]>(l).flatMap(([s, b]) => b.filter(x => x.item && dex.items.get(x.item).exists && x.share >= 0.1 && Math.abs(x.worth) >= 1).map(x => ({ name: name(s), item: dex.items.get(x.item).name, share: r3(x.share), worth: Math.round(x.worth * 10) / 10 }))).sort((a, b) => b.worth - a.worth);
const n = raw.next, short = (l: any[]) => l.map(u => [name(u.id), r3(u.p), ...u.range.map(r3)]);
const out = {
  next: {
    ...n, last: event(n.last), usage: n.usage.map((u: any) => ({ name: name(u.id), p: r3(u.p), range: u.range.map(r3), now: r3(u.now), before: r3(u.before), major: r3(u.major), ...(u.vr == null ? {} : { vr: r3(u.vr), day2: r3(u.day2), rest: r3(u.rest) }) })),
    ...(n.views ? { views: n.views.map(({ field: _, ...v }: any) => ({ ...v, builds: builds(v.builds), usage: short(v.usage), megas: short(v.megas), pairs: v.pairs.map((x: any) => ({ names: x.ids.map(name), p: r3(x.p) })), bring: bring(v.bring) })) } : {}),
    megas: n.megas.map((u: any) => ({ name: name(u.id), p: r3(u.p), range: u.range.map(r3) })),
    pairs: n.pairs.map((x: any) => ({ names: x.ids.map(name), p: r3(x.p), lift: r3(x.lift) })),
    builds: builds(n.builds),
    bring: bring(n.bring), roster,
  },
  test: raw.test, response: raw.response,
  history: raw.history.map((e: any) => ({ ...e, title: event(e.title), usage: e.usage.map(([id, ...v]: any) => [name(id), ...v]), megas: e.megas.map(([id, ...v]: any) => [name(id), ...v]), foreseen: Object.fromEntries(Object.entries(e.foreseen).map(([id, v]) => [name(id), r3(v as number)])), top: e.top.map((t: any) => ({ place: t.place, rec: t.rec, species: six(t.team) })) })),
};
delete (out.next as any).field;
fs.writeFileSync(path.join(ROOT, 'web/meta.json'), JSON.stringify(out));
fs.mkdirSync(path.join(ROOT, 'src/data/field'), { recursive: true });
for (const [reg, teams] of Object.entries<any[]>(raw.field)) {
  const read = (l: any[]) => { const seen = new Set<string>(); return l.flatMap(t => {
    const s = sets(t.team, reg); if (!s) return [];
    const species = six(t.team), k = [...species].sort().join(); if (seen.has(k)) return []; seen.add(k);
    return [{ ...label(t), species, paste: exportTeam(s) }];
  }).slice(0, 96); };
  const list = read(teams), all = [...list], at = new Map(list.map((t, i) => [JSON.stringify(t), i]));
  // The forecast's other settings draw other teams: each once, after the default's, and a setting's as places in that list.
  const views = reg === n.reg && n.views ? n.views.map((v: any) => ({ teams: v.teams, weight: v.weight, order: read(v.field).map(t => { const k = JSON.stringify(t); if (!at.has(k)) at.set(k, all.push(t) - 1); return at.get(k)!; }) })) : null;
  const file = path.join(ROOT, 'src/data/field', `${FORMATS[reg]}.json`);
  fs.writeFileSync(file, JSON.stringify({ regulation: reg, ...(reg === n.reg ? { forecast: n.title, date: n.date, made: n.made } : {}), teams: list, ...(views ? { setting: n.setting, more: all.slice(list.length), views } : {}) }));
  console.log(reg, views ? `${all.length} in all settings,` : '', list.length, 'of', teams.length, 'teams readable;', (fs.statSync(file).size / 1024).toFixed(0), 'KB');
}
console.log('web/meta.json', (fs.statSync(path.join(ROOT, 'web/meta.json')).size / 1024).toFixed(0), 'KB; names not known:', [...unknown].join(', ') || 'none');
