/**
 * Builds src/data/battle-text.json: what the game writes on the screen during a battle, in every language, as
 * templates for reading it off a video (src/engine/battle-text.ts).
 *
 *   npx tsx scripts/build-battle-text.ts
 *
 * The wording comes from the text files in the pokemon-showdown package, which hold the games' own messages (those of
 * Champions where it has them). Run it again when that package is updated.
 */
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { LANGS, type Lang } from '../src/data/team-image.ts';
import NAMES from '../src/data/names.json' with { type: 'json' };
import type { Effect, Rule, TextFile } from '../src/engine/battle-text.ts';

const load = createRequire(import.meta.url);
const DIRS: Partial<Record<Lang, string>> = { en: '', fr: 'fr/', de: 'de/', es: 'es/', it: 'it/', ja: 'ja/', ko: 'ko/', 'zh-hant': 'zh-tw/', 'zh-hans': 'zh-cn/' };
type Block = Record<string, unknown>;
const file = (lang: Lang, name: string): Record<string, Block> => {
  const m = load(`pokemon-showdown/dist/data/text/${DIRS[lang]}${name}.js`);
  return Object.fromEntries(Object.values(m).flatMap(x => Object.entries(x as Record<string, Block>))) as Record<string, Block>;
};
const langs = LANGS.filter(l => DIRS[l] !== undefined);
const texts = Object.fromEntries(langs.map(l => [l, { default: file(l, 'default'), moves: file(l, 'moves'), items: file(l, 'items'), abilities: file(l, 'abilities') }])) as unknown as Record<Lang, Record<string, Record<string, Block>>>;

// ---- which messages, and what each means ----

const rules: { from: string; rule: Rule }[] = [];
const add = (from: string, kind: Rule['kind'], more: Partial<Rule> = {}) => rules.push({ from, rule: { kind, ...more } as Rule });
const D = 'default/default/';
add(D + 'move', 'move');
for (const k of ['switchIn', 'switchInOwn', 'drag']) add(D + k, 'in');
for (const k of ['switchOut', 'switchOutOwn']) add(D + k, 'out');
add(D + 'faint', 'faint');
add(D + 'transformMega', 'mega');
for (const k of ['mega', 'megaNoItem']) add(D + k, 'mega');
add(D + 'fail', 'fail');
for (const [k, n] of [['boost', 1], ['boost2', 2], ['boost3', 3], ['unboost', -1], ['unboost2', -2], ['unboost3', -3]] as const) { add(D + k, 'boost', { n }); add(D + k + 'FromItem', 'boost', { n, uses: true }); }
for (const k of ['boost0', 'unboost0']) add(D + k, 'boost', { n: 0 });
add('default/unboost/fail', 'boost', { n: 0 });
for (const [k, kind] of [['clearBoost', 'clear'], ['clearAllBoost', 'clearall'], ['copyBoost', 'copy'], ['invertBoost', 'invert']] as const) add(D + k, kind);
add('moves/haze/activate', 'clearall');
add('moves/bellydrum/boost', 'maxatk');
add('abilities/angerpoint/boost', 'maxatk');
for (const k of ['addItem']) add(D + k, 'gets');
for (const k of ['eatItem', 'eatItemWeaken', 'activateWeaken', 'removeItem', 'healFromEffect']) add(D + k, 'item', { uses: true });
add('moves/knockoff/removeItem', 'item', { uses: true });
add(D + 'takeItem', 'steal');
add('abilities/frisk/activate', 'itemof');
add('abilities/frisk/activateNoTarget', 'none');
add(D + 'damageFromPokemon', 'itemof');
add(D + 'damageFromItem', 'item');
for (const k of ['brn', 'par', 'psn', 'slp', 'frz', 'confusion']) add(`default/${k}/endFromItem`, 'item', { uses: true });
for (const [id, block] of Object.entries(texts.en.items)) {
  if (!(NAMES.items as Record<string, unknown>)[id] && id !== 'lifeorb' && id !== 'rockyhelmet') continue;
  for (const k of ['start', 'heal', 'damage', 'block', 'activate', 'end']) if (typeof block[k] === 'string') add(`items/${id}/${k}`, id === 'rockyhelmet' && k === 'damage' ? 'itemof' : 'item', { item: id, ...(k === 'end' || (k === 'activate' && /berry|herb/.test(id)) ? { uses: true } : {}) });
}
for (const [id, on, off] of [['taunt', 'start', 'end'], ['encore', 'start', 'end'], ['substitute', 'start', 'end'], ['leechseed', 'start', 'end'], ['yawn', 'start', ''], ['disable', 'start', 'end'], ['saltcure', 'start', '']] as [Effect, string, string][]) {
  add(`moves/${id}/${on}`, 'on', { effect: id });
  if (off) add(`moves/${id}/${off}`, 'off', { effect: id });
}
add('moves/substitute/alreadyStarted', 'on', { effect: 'substitute' });
add('moves/leechseed/damage', 'on', { effect: 'leechseed' });
add('moves/saltcure/damage', 'on', { effect: 'saltcure' });
for (const k of ['start', 'startFromFatigue', 'activate', 'alreadyStarted']) add(`default/confusion/${k}`, 'on', { effect: 'confusion' });
for (const k of ['end', 'endFromItem']) add(`default/confusion/${k}`, 'off', { effect: 'confusion' });
add('moves/perishsong/start', 'perishall');
add('moves/perishsong/activate', 'perish');
for (const k of ['start', 'block']) add(`moves/protect/${k}`, 'protect');
add('abilities/unburden/start', 'none');
// Who an attack hit and how, and why a Pokémon did nothing: these change no state, but tell a turn's story.
for (const k of ['crit', 'critSpread']) add(D + k, 'crit');
for (const k of ['miss', 'missNoPokemon']) add(D + k, 'miss');
for (const k of ['superEffective', 'resisted', 'extremelyEffective', 'mostlyIneffective', 'immune']) for (const x of ['', 'Spread', 'NoPokemon']) if (typeof texts.en.default.default[k + x] === 'string') add(D + k + x, 'hit');
for (const why of ['par', 'slp', 'frz', 'flinch', 'recharge']) add(`default/${why}/cant`, 'cant', { why });
for (const k of ['brn', 'psn', 'sandstorm', 'recoil', 'confusion']) add(`default/${k}/damage`, 'hurt');
add(D + 'damageFromPartialTrapping', 'hurt');
// The end of a game.
add(D + 'winBattle', 'end');
add(D + 'forfeit', 'end', { why: 'forfeit' });
// Messages that change nothing here, so that they aren't taken for the ones they resemble.
const known = new Set(rules.map(r => r.from));
const quiet = (from: string) => { if (!known.has(from)) add(from, 'none'); };
for (const k of ['winBattle', 'swap', 'cant', 'cantNoMove', 'typeChange', 'heal', 'healFromZEffect', 'superEffective', 'superEffectiveSpread', 'resisted', 'resistedSpread', 'extremelyEffective', 'extremelyEffectiveSpread', 'mostlyIneffective', 'mostlyIneffectiveSpread', 'crit', 'critSpread', 'immune', 'immuneNoPokemon', 'miss', 'missNoPokemon', 'hitCount', 'transform', 'damageFromPartialTrapping']) quiet(D + k);
quiet('default/ui/whatDo');
for (const k of ['brn', 'par', 'psn', 'tox', 'slp', 'frz', 'confusion', 'flinch', 'drain', 'recoil', 'recharge', 'heal', 'trapped', 'sandstorm', 'sunnyday', 'raindance', 'snowscape', 'electricterrain', 'grassyterrain', 'mistyterrain', 'psychicterrain', 'trickroom', 'gravity']) for (const x of ['start', 'startFromItem', 'alreadyStarted', 'end', 'cant', 'damage', 'heal', 'fail', 'activate', 'block', 'upkeep']) quiet(`default/${k}/${x}`);
for (const k of ['taunt', 'disable', 'substitute', 'protect', 'wideguard', 'quickguard', 'tailwind', 'reflect', 'lightscreen', 'auroraveil', 'followme', 'ragepowder', 'helpinghand', 'throatchop', 'endure', 'healblock', 'imprison', 'destinybond', 'allyswitch', 'psychup', 'trick']) for (const x of ['start', 'end', 'cant', 'activate', 'block', 'fail', 'startOwn', 'startTeamEffect', 'endTeamEffect']) quiet(`moves/${k}/${x}`);

// ---- the wording ----

/** "{POKEMON:de}" to "{P}", and forms that agree with a name to their singular. */
const SLOTS: Record<string, string> = { POKEMON: 'P', NICKNAME: 'P', FULLNAME: 'P', TARGET: 'Q', SOURCE: 'Q', TRAINER: 'T', STAT: 'S', MOVE: 'M', ITEM: 'I', EFFECT: 'I', ABILITY: 'A', NUMBER: 'N', SPECIES: 'X', TYPE: 'X', TEAM: 'X', PARTY: 'X' };
const simple = (text: string) => text.replace(/\*\*|^\s*\(?|\)\s*$/g, '').replace(/\{INFLECT:[^}]*?s=([^:}]*)[^}]*\}/g, '$1').replace(/\{(\w+)[^}]*\}/g, (_, k) => `{${SLOTS[k] || 'X'}}`).replace(/\s+/g, ' ').trim();
/** Japanese can also be played in kana only. */
const KANA: [RegExp, string][] = [[/上が/g, 'あが'], [/下が/g, 'さが'], [/挑発/g, 'ちょうはつ'], [/乗って/g, 'のって'], [/受けた/g, 'うけた'], [/身代わり/g, 'みがわり'], [/現れた/g, 'あらわれた'], [/消えて/g, 'きえて'], [/決まらなかった/g, 'きまらなかった'], [/繰り出した/g, 'くりだした'], [/引っこめた/g, 'ひっこめた'], [/眠気/g, 'ねむけ'], [/誘った/g, 'さそった'], [/攻撃から 身を守った/g, 'こうげきから みを まもった'], [/守りの 体勢に 入った/g, 'まもりの たいせいに はいった'], [/少し回復/g, 'すこし かいふく'], [/元に戻した/g, 'もとに もどした'], [/元に戻った|元に 戻った/g, 'もとに もどった'], [/全ての/g, 'すべての'], [/能力変化/g, 'のうりょくへんか'], [/混乱/g, 'こんらん'], [/相手/g, 'あいて']];
const kana = (s: string) => KANA.reduce((a, [re, to]) => a.replace(re, to), s);

/** Seen on the screen, and not in those files. */
const MORE: Record<string, Partial<Record<Lang, string[]>>> = { 'default/default/healFromEffect': { en: ['{P} restored its health using its {I}!'] }, // Only its English wording is known.
  'default/default/forfeit': { en: ['The battle has ended due to a forfeit.'] }, 'default/default/mega': { en: ["{P}'s {I} is reacting to {T}'s Omni Ring!", "{P}'s {I} is reacting to {T}'s Key Stone!"] } };

const get = (lang: Lang, from: string): string | null => {
  const [f, id, key] = from.split('/'), x = texts[lang][f]?.[id]?.[key];
  return typeof x === 'string' && !x.startsWith('#') ? x : null;
};
const out: TextFile = { langs: {}, rules: [] };
for (const lang of langs) {
  const stats = load(`pokemon-showdown/dist/data/text/${DIRS[lang]}names.js`), own = (k: string) => get(lang, D + k) || '';
  const row = (id: string) => [...new Set([stats.StatNames[id], stats.StatMediumNames?.[id]].filter((x): x is string => typeof x === 'string'))];
  const ours: string[] = [], theirs = [simple(own('opposingPokemon'))];
  if (lang === 'ja') theirs.push(kana(theirs[0]));
  out.langs[lang] = { ours, theirs, stats: Object.fromEntries(['atk', 'def', 'spa', 'spd', 'spe', 'accuracy', 'evasion'].map(id => [id, row(id)])) };
}
const seen = new Map<string, number>();
for (const { from, rule } of rules) {
  const text: Record<string, string[]> = {};
  for (const lang of langs) {
    const x = get(lang, from);
    if (!x) { if (MORE[from]?.[lang]) text[lang] = MORE[from][lang]!; continue; }
    const t = simple(x), all = lang === 'ja' ? [...new Set([t, kana(t)])] : [t];
    // Nothing but names: that fits anything.
    if (!all[0].replace(/\{\w\}|[^\p{L}]/gu, '')) continue;
    text[lang] = [...all, ...(MORE[from]?.[lang] || [])];
  }
  if (!Object.keys(text).length) { if (rule.kind !== 'none') console.log(`No text: ${from}`); continue; }
  const key = JSON.stringify([rule, text.en]);
  if (seen.has(key)) continue;
  seen.set(key, 1);
  out.rules.push({ ...rule, text });
}
writeFileSync(new URL('../src/data/battle-text.json', import.meta.url), JSON.stringify(out).replace(/\},\{"kind"/g, '},\n{"kind"') + '\n');
console.log(`${out.rules.length} messages, ${langs.length} languages.`);
for (const lang of langs) console.log(lang, out.rules.filter(r => r.text[lang]).length, out.langs[lang]!.theirs.join(' / '), JSON.stringify(out.langs[lang]!.stats).slice(0, 160));
