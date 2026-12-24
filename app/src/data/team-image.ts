/**
 * A team from a picture of Pokémon Champions' team screen. The page finds the panels and reads the
 * raw text (web/team-image.js); this turns that text into a real team, whatever the game's language.
 *
 * What the reader gives is close but rarely exact ("ゴリ ラン ダー", "Doppelfliigel"), so every
 * field is matched against the names it could be: the Pokémon first, then only the abilities and moves
 * that Pokémon can have. The Stats tab shows each stat twice, as the final value and as its points,
 * so a misread number is found and mended by the other.
 */
import { toID, type PokemonSet } from '../ps.ts';
import type { SetFactory } from './sets.ts';
import NAMES from './names.json' with { type: 'json' };

/** The game's languages, in the order of the names in names.json (scripts/build-names.ts). */
export const LANGS = ['en', 'fr', 'de', 'es', 'es-419', 'it', 'ja', 'ko', 'zh-hant', 'zh-hans'] as const;
export type Lang = (typeof LANGS)[number];
type Table = Record<string, string[]>;
export interface NameFile { langs: readonly string[]; species: Table; moves: Table; abilities: Table; items: Table }

/** The languages each of the reader's scripts can be. */
const SCRIPT_LANGS: Record<string, Lang[]> = {
  eng: ['en', 'fr', 'de', 'es', 'es-419', 'it'], jpn: ['ja'], kor: ['ko'], chi_tra: ['zh-hant'], chi_sim: ['zh-hans'],
};

type StatId = 'hp' | 'atk' | 'def' | 'spa' | 'spd' | 'spe';
const STAT_IDS: StatId[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export type Rgb = [number, number, number];
/** One panel of the Moves tab, as read. `icons`: the colours of the gender mark and the two types; `moveIcons`: of each move's type. */
export interface PanelText { name: string; ability: string; item: string; moves: string[]; icons?: Rgb[]; moveIcons?: Rgb[]; /** A broadcast's team sheet names the nature too, in English. */ nature?: string }
/** One stat of the Stats tab: the two numbers, and how much of the raised / lowered mark is there. */
export interface StatText { value: string; points: string; up: number; down: number }
export interface PanelStats { name?: string; stats: Record<StatId, StatText> }

export interface ReadMon {
  set: PokemonSet;
  /** Fields the reader wasn't sure of, with what the picture seemed to say. */
  unsure: { field: string; read: string; got: string }[];
  /** Nature and stat points come from the picture's Stats tab, not from the usual ones. */
  exactPoints: boolean;
}
export interface ReadTeam { lang: Lang; mons: ReadMon[]; notes: string[] }

// ---- matching text to names ----

/** Text as it's compared: no accents, spaces or marks; the letters readers mix up made one. */
export function plain(text: string): string {
  let s = text.replace(/¥/g, 'Y').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss').replace(/œ/g, 'oe').replace(/æ/g, 'ae')
    // Katakana and hiragana share shapes (リ/り, ヘ/へ), and small kana read as large ones.
    .replace(/[\u30a1-\u30f6]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[ぁぃぅぇぉっゃゅょゎ]/g, c => String.fromCharCode(c.charCodeAt(0) + 1))
    .replace(/[一—–‐-]/g, 'ー');
  // The long mark only matters in Japanese; elsewhere it's a hyphen.
  if (!/[\u3040-\u309f]/.test(s)) s = s.replace(/ー/g, '');
  return s.replace(/[^\p{L}\p{N}\u3099\u309aー]/gu, '');
}

/**
 * How alike a read text and a name are, 0 to 1. Stray letters at the end of a line (a panel's edge) cost
 * little, and so do letters read twice, the reader's usual slip on small Japanese text ("だ た だ べ の こし").
 */
const LOOKALIKES = new Set(['2z', 'z2', 'yv', 'vy', 'o0', '0o', 'l1', '1l', 'i1', '1i', 'il', 'li']);
export function likeness(read: string, name: string): number {
  if (!read || !name) return 0;
  if (read === name) return 1;
  const n = name.length;
  let prev = Array.from({ length: n + 1 }, (_, j) => j), best = Infinity;
  for (let i = 1; i <= read.length; i++) {
    const c = read[i - 1], extra = c === '\u3099' || c === '\u309a' || c === read[i - 2] || c === read[i - 3] ? 0.4 : 1;
    const row = [prev[0] + extra];
    for (let j = 1; j <= n; j++) row[j] = Math.min(prev[j] + extra, row[j - 1] + 1, prev[j - 1] + (c === name[j - 1] ? 0 : LOOKALIKES.has(c + name[j - 1]) ? 0.3 : 1));
    // The name could end here, with the rest of the text being noise.
    best = Math.min(best, row[n] + (read.length - i) * 0.35);
    prev = row;
  }
  return Math.max(0, 1 - best / Math.max(n, 3));
}

const names = NAMES as unknown as NameFile;
const plainNames = new Map<string, string>();
/** A thing's name in a language, ready to compare; English where the language has none. */
function nameIn(kind: 'species' | 'moves' | 'abilities' | 'items', id: string, lang: Lang): string {
  const key = `${lang}/${kind}/${id}`;
  let out = plainNames.get(key);
  if (out === undefined) {
    const row = names[kind][id];
    plainNames.set(key, out = row ? plain(row[LANGS.indexOf(lang)] || row[0]) : '');
  }
  return out;
}

const best = (read: string, kind: 'species' | 'moves' | 'abilities' | 'items', lang: Lang): number => {
  const text = plain(read);
  let score = 0;
  for (const id of Object.keys(names[kind])) score = Math.max(score, likeness(text, nameIn(kind, id, lang)));
  return score;
};

/** Which of a script's languages the six Pokémon names are in, and how well they fit it (0 to 1). */
export function languageOf(script: string, read: string[]): { lang: Lang; fit: number } {
  let out = { lang: (SCRIPT_LANGS[script] || SCRIPT_LANGS.eng)[0], fit: 0 };
  const seen = read.filter(t => plain(t).length > 1);
  for (const lang of SCRIPT_LANGS[script] || []) {
    const fit = seen.reduce((a, t) => a + best(t, 'species', lang), 0) / Math.max(3, seen.length);
    if (fit > out.fit + 1e-9) out = { lang, fit };
  }
  return out;
}

/** European languages share many Pokémon names, so the language is decided on everything that was read. */
function languageOfPanels(script: string, panels: PanelText[]): Lang {
  const langs = SCRIPT_LANGS[script] || SCRIPT_LANGS.eng;
  if (langs.length === 1) return langs[0];
  const total = (lang: Lang) => panels.reduce((a, p) => a + best(p.name, 'species', lang) + best(p.ability, 'abilities', lang) + best(p.item, 'items', lang) + p.moves.reduce((b, m) => b + best(m, 'moves', lang), 0), 0);
  return langs.map(lang => ({ lang, t: total(lang) })).reduce((a, b) => (b.t > a.t + 1e-9 ? b : a)).lang;
}

// ---- types and gender, from the icons' colours ----

/** The icons' colours, from real screens: a phone's and a Switch's differ a little. */
const TYPE_COLOURS: [string, Rgb][] = [
  ['Normal', [163, 163, 164]], ['Fire', [212, 39, 39]], ['Fire', [197, 4, 39]], ['Water', [41, 128, 240]], ['Grass', [72, 155, 54]], ['Grass', [5, 150, 39]],
  ['Electric', [251, 190, 6]], ['Ice', [72, 214, 251]], ['Fighting', [251, 129, 6]], ['Poison', [139, 69, 199]], ['Poison', [164, 55, 248]],
  ['Ground', [139, 82, 40]], ['Ground', [166, 75, 8]], ['Flying', [133, 184, 234]], ['Flying', [122, 203, 252]], ['Psychic', [232, 69, 121]], ['Psychic', [248, 5, 105]],
  ['Bug', [142, 157, 38]], ['Bug', [153, 180, 6]], ['Rock', [174, 168, 135]], ['Rock', [187, 183, 134]], ['Ghost', [108, 67, 108]], ['Ghost', [90, 45, 90]],
  ['Dragon', [85, 99, 216]], ['Dragon', [73, 99, 251]], ['Dark', [80, 67, 66]], ['Steel', [102, 157, 184]], ['Steel', [87, 179, 202]], ['Fairy', [232, 118, 233]], ['Fairy', [250, 80, 240]],
  ['', [102, 86, 184]], ['', [90, 72, 175]], ['', [125, 112, 200]],
];
/** The type of an icon by its colour; '' where there's no icon, undefined if it could be anything. */
export function typeOf(c: Rgb | undefined): string | undefined {
  if (!c) return undefined;
  let best = '', near = Infinity, other = Infinity;
  for (const [type, t] of TYPE_COLOURS) {
    const d = Math.hypot(c[0] - t[0], c[1] - t[1], c[2] - t[2]);
    if (d < near) { if (type !== best) other = near; near = d; best = type; } else if (type !== best && d < other) other = d;
  }
  return near < 48 && near < 0.7 * other ? best : undefined;
}
const isFemale = (c: Rgb | undefined) => !!c && c[0] > 150 && c[2] < 90 && c[1] < 90;

// ---- the team ----

/** Below this a text isn't taken for the name it's closest to. */
const READABLE = 0.45;
/** Above this there's nothing to check. Latin letters read almost perfectly, so a difference there means more. */
const sure = (lang: Lang) => (SCRIPT_LANGS.eng.includes(lang) ? 0.8 : 0.7);
/** What a move's type icon adds when it agrees, and takes when it doesn't. */
const ICON_AGREES = 0.1, ICON_DIFFERS = 0.15;

interface Forme { sp: any; name: string; num: string; abilities: string[]; moves: Set<string> }
const formes = new WeakMap<SetFactory, Forme[]>();
/** Every Pokémon the screen can show, in the formes a team can have (the game shows only the species' name). */
function formesOf(factory: SetFactory): Forme[] {
  let out = formes.get(factory);
  if (out) return out;
  const byNum = new Map<string, any[]>();
  for (const sp of factory.dex.species.all()) {
    const num = String(sp.num);
    if (!names.species[num] || !sp.exists || sp.battleOnly || sp.isMega || /Gmax|Totem|Starter/.test(sp.forme || '')) continue;
    (byNum.get(num) || byNum.set(num, []).get(num)!).push(sp);
  }
  out = [];
  for (const [num, all] of byNum) {
    const legal = all.filter(sp => factory.isLegalSpecies(sp.name));
    for (const sp of legal.length ? legal : all) {
      out.push({ sp, name: sp.name, num, abilities: (Object.values(sp.abilities) as string[]).map(a => toID(a)), moves: new Set(factory.learnableMoves(sp)) });
    }
  }
  formes.set(factory, out);
  return out;
}

/** A line read more than once (at two sizes) comes as several lines; whichever fits a name best counts. */
const tries = (read: string) => read.split('\n').map(plain);
const scores = (read: string, kind: 'species' | 'moves' | 'abilities' | 'items', lang: Lang) => {
  const texts = tries(read);
  return new Map(Object.keys(names[kind]).map(id => [id, Math.max(...texts.map(t => likeness(t, nameIn(kind, id, lang))))]));
};
const top = (all: Map<string, number>, ids: Iterable<string> = all.keys()): { id: string; score: number } => {
  let id = '', score = 0;
  for (const x of ids) { const s = all.get(x) || 0; if (s > score) { score = s; id = x; } }
  return { id, score };
};

function readMon(factory: SetFactory, lang: Lang, p: PanelText): ReadMon | null {
  const dex = factory.dex;
  if (!plain(p.name) && !p.moves.some(m => plain(m))) return null;
  const nameFit = scores(p.name, 'species', lang), abilityFit = scores(p.ability, 'abilities', lang);
  // A move's icon shows its type, which settles close calls between moves.
  const moveFit = p.moves.map((read, i) => {
    const all = scores(read, 'moves', lang), type = typeOf(p.moveIcons?.[i]);
    if (type) for (const [id, s] of all) all.set(id, s + (dex.moves.get(id).type === type ? ICON_AGREES : -ICON_DIFFERS));
    return all;
  });
  const types = [typeOf(p.icons?.[1]), typeOf(p.icons?.[2])], female = isFemale(p.icons?.[0]);
  const icons = (sp: any) => types.reduce((a, t, i) => a + (t === undefined ? 0 : t === (sp.types[i] || '') ? 0.4 : -0.4), 0) + (sp.gender === 'F' ? (female ? 0.4 : -0.4) : 0);
  // The name shown can be a nickname, so every Pokémon is in the running and the whole panel decides.
  let best: { f: Forme; score: number } | null = null;
  for (const f of formesOf(factory)) {
    const name = Math.max(0, (nameFit.get(f.num)! - 0.4) / 0.6);
    const score = 3 * name + top(abilityFit, f.abilities).score + moveFit.reduce((a, m) => a + top(m, f.moves).score, 0) / 2 + icons(f.sp);
    if (!best || score > best.score + 1e-9) best = { f, score };
  }
  const { sp, abilities, moves, num } = best!.f, unsure: ReadMon['unsure'] = [];
  const check = (field: string, read: string, got: string, score: number) => { if (score < sure(lang)) unsure.push({ field, read: read.replace(/\s+/g, ' ').trim(), got }); };
  check('Pokémon', p.name, sp.name, nameFit.get(num)!);
  const set = factory.blankSet(sp.name);
  const ability = top(abilityFit, abilities);
  if (ability.score >= READABLE) set.ability = dex.abilities.get(ability.id).name;
  check('ability', p.ability, set.ability, ability.score);
  const item = top(scores(p.item, 'items', lang));
  set.item = item.score >= READABLE ? dex.items.get(item.id).name : '';
  if (plain(p.item)) check('item', p.item, set.item || 'no item', item.score);
  set.moves = [];
  p.moves.forEach((read, i) => {
    if (!plain(read)) return;
    let m = top(moveFit[i], moves);
    // A move it can't learn by our data is still what the picture says, if the picture is that clear.
    const any = top(moveFit[i]);
    if (any.score > m.score + 0.25) m = any;
    const name = m.score >= READABLE ? dex.moves.get(m.id).name : '';
    check('move', read, name || 'left out', name ? Math.max(...tries(read).map(t => likeness(t, nameIn('moves', m.id, lang)))) : 0);
    if (name && !set.moves.includes(name)) set.moves.push(name);
  });
  return { set, unsure, exactPoints: false };
}

const NATURE_STATS: StatId[] = ['atk', 'def', 'spa', 'spd', 'spe'];
/** A stat at level 50 with full IVs, as Champions counts it: one point is one more before the nature. */
export function finalStat(stat: StatId, base: number, points: number, nature: number): number {
  return stat === 'hp' ? base + 75 + points : Math.floor((base + 20 + points) * nature);
}

/**
 * Nature and stat points of one panel of the Stats tab, for a known Pokémon. Each stat is shown as its
 * final value and as its points, and the nature as two small marks. In a small picture any of them can be
 * misread, so every nature is tried with every number of points, and the one that fits all of it best is right.
 */
export function readPoints(dex: any, species: string, read: Record<StatId, StatText>): { nature: string; evs: Record<StatId, number>; unsure: ReadMon['unsure'] } {
  const base = dex.species.get(species).baseStats, unsure: ReadMon['unsure'] = [];
  const most = (side: 'up' | 'down') => NATURE_STATS.map(s => ({ s, n: read[s][side] })).reduce((a, b) => (b.n > a.n ? b : a));
  const up = most('up'), down = most('down');
  // How badly a number of points fits a stat: the final value counts a little more than the points, as it has more digits.
  const fitsOf = (s: StatId, mult: number) => {
    const seen = /^\d+$/.test(read[s].points) && Number(read[s].points) <= 32;
    return Array.from({ length: 33 }, (_, p) => ({ p, cost: 1.2 * editCost(read[s].value, String(finalStat(s, base[s], p, mult))) + (seen ? editCost(read[s].points, String(p)) : 1) }))
      .sort((a, b) => a.cost - b.cost || a.p - b.p);
  };
  const cache = new Map<string, ReturnType<typeof fitsOf>>();
  const fitsFor = (s: StatId, mult: number) => cache.get(s + mult) || cache.set(s + mult, fitsOf(s, mult)).get(s + mult)!;
  const tries = [{ name: 'Serious', plus: '', minus: '' }, ...dex.natures.all().filter((n: any) => n.plus && n.minus)].map((n: any) => {
    const fits = STAT_IDS.map(s => fitsFor(s, s === n.plus ? 1.1 : s === n.minus ? 0.9 : 1)), pick = fits.map(() => 0);
    const total = () => fits.reduce((a, f, i) => a + f[pick[i]].p, 0);
    // Nearly every team spends all 66 points: where one stat has a second reading about as good that makes it so, that's the one.
    if (total() !== 66) {
      let better: { i: number; k: number; more: number } | undefined;
      fits.forEach((f, i) => {
        const k = f.findIndex(x => x.p === f[0].p + 66 - total()), more = k > 0 ? f[k].cost - f[0].cost : Infinity;
        if (f[0].cost > 0 && more <= 0.5 && (!better || more < better.more)) better = { i, k, more };
      });
      if (better) pick[better.i] = better.k;
    }
    const marks = (up.n ? (n.plus === up.s ? 0 : 1.5) : n.plus ? 0.5 : 0) + (down.n ? (n.minus === down.s ? 0 : 1.5) : n.minus ? 0.5 : 0);
    const cost = fits.reduce((a, f, i) => a + f[pick[i]].cost, 0) + marks + (total() > 66 ? 2 : total() < 66 ? 0.5 : 0);
    return { nature: n.name as string, points: fits.map((f, i) => f[pick[i]]), total: total(), cost };
  });
  const best = tries.reduce((a, b) => (b.cost < a.cost - 1e-9 ? b : a));
  const evs = Object.fromEntries(STAT_IDS.map((s, i) => [s, best.points[i].p])) as Record<StatId, number>;
  if (best.total !== 66) STAT_IDS.forEach((s, i) => {
    if (best.points[i].cost > 0.9) unsure.push({ field: 'stat points', read: `${read[s].value || '?'} / ${read[s].points || '?'}`, got: `${evs[s]} ${s.toUpperCase()}` });
  });
  if (best.total > 66) unsure.push({ field: 'stat points', read: `${best.total} in all`, got: 'more than the 66 allowed' });
  return { nature: best.nature, evs, unsure };
}
/** 0 for the same digits, 1 for one digit off, and so on. */
function editCost(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/** The team in a picture: the text of its Moves tab and, if there was one, the numbers of its Stats tab. */
export function readTeam(factory: SetFactory, script: string, moves: PanelText[], stats?: PanelStats[]): ReadTeam {
  const lang = languageOfPanels(script, moves), notes: string[] = [], mons: ReadMon[] = [], at: number[] = [];
  moves.forEach((p, i) => { const r = readMon(factory, lang, p); if (r) { mons.push(r); at.push(i); } });
  if (!mons.length) throw new Error('Could not read any Pokémon in that picture.');
  const written = moves.reduce((a, p) => a + [p.name, p.ability, p.item, ...p.moves].filter(t => plain(t)).length, 0);
  if (mons.reduce((a, m) => a + m.unsure.length, 0) > 0.35 * written) throw new Error('That picture is too small or blurry to read. Use the screenshot itself rather than a photo of the screen.');
  const team = mons.map(m => m.set.species);
  mons.forEach((m, k) => {
    const s = stats?.[at[k]], set = m.set;
    // The Stats tab repeats the names (nicknames too): a picture of another team would give the wrong points.
    const same = s && (!s.name || !plain(s.name) || likeness(plain(s.name), plain(moves[at[k]].name)) >= READABLE || likeness(plain(s.name), nameIn('species', String(factory.dex.species.get(set.species).num), lang)) >= READABLE);
    if (s && same) {
      const r = readPoints(factory.dex, set.species, s.stats);
      set.nature = r.nature; set.evs = r.evs as any; m.exactPoints = true;
      m.unsure.push(...r.unsure);
      return;
    }
    const nature = moves[at[k]].nature && factory.dex.natures.all().map((n: any) => ({ n: n.name as string, score: likeness(plain(moves[at[k]].nature!), plain(n.name)) })).reduce((a: any, b: any) => (b.score > a.score ? b : a));
    const known = nature?.score >= 0.6 ? nature.n as string : undefined;
    const usual = factory.likelySet(set.species, { item: set.item || undefined, ability: m.unsure.some(u => u.field === 'ability') && !tries(moves[at[k]].ability).some(Boolean) ? undefined : set.ability, moves: set.moves, team, nature: known });
    set.ability = usual.ability || set.ability;
    for (const u of m.unsure) if (u.field === 'ability') u.got = set.ability;
    set.nature = known || usual.nature; set.evs = usual.evs;
  });
  if (stats && mons.some(m => !m.exactPoints)) notes.push(mons.some(m => m.exactPoints) ? 'Some Pokémon on the Stats picture are not the ones on the Moves picture, so theirs are the usual stat points.' : 'The Stats picture shows another team, so the stat points are the usual ones.');
  return { lang, mons, notes };
}

const speciesCache = new Map<string, string[]>();
/** A Pokémon's names as a battle shows them (the species' name, whatever the forme), in the languages of a script. */
export function speciesNames(factory: SetFactory, species: string, script: string): string[] {
  const sp = factory.dex.species.get(species), num = String(sp.num), key = `${script}/${num}`;
  let out = speciesCache.get(key);
  if (!out) speciesCache.set(key, out = names.species[num] ? [...new Set((SCRIPT_LANGS[script] || SCRIPT_LANGS.eng).map(l => nameIn('species', num, l)))] : [plain(sp.baseSpecies)]);
  return out;
}
/** The Pokémon a name on the screen is, of all in the regulation, or null. The plain forme where there are several. */
export function speciesOfName(factory: SetFactory, name: string, script: string): string | null {
  const text = plain(name);
  let best = { name: '', score: 0 };
  if (text.length < 2) return null;
  for (const f of formesOf(factory)) for (const n of speciesNames(factory, f.name, script)) {
    const score = likeness(text, n);
    if (score > best.score + 1e-9) best = { name: f.name, score };
  }
  return best.score >= 0.7 ? best.name : null;
}
