/**
 * Reading a team from a picture: the text the reader really gave for screenshots of the game in eight
 * languages (test/fixtures/team-pictures.json), against what the pictures show.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { listVgcFormats } from '../src/data/formats.ts';
import { SetFactory, exportTeam, importTeam } from '../src/data/sets.ts';
import { languageOf, readTeam, likeness, plain, finalStat, typeOf, LANGS } from '../src/data/team-image.ts';
import { handleApi } from '../src/api.ts';

const pics = JSON.parse(readFileSync(new URL('./fixtures/team-pictures.json', import.meta.url), 'utf8'));
const format = listVgcFormats().find(f => f.champions)!.id, factory = new SetFactory(format, null);
const read = (k: string) => readTeam(factory, pics[k].script, pics[k].moves, pics[k].stats);
const brief = (k: string) => read(k).mons.map(m => `${m.set.species} @ ${m.set.item || '-'} / ${m.set.ability} / ${m.set.moves.join(', ')}`);
const points = (k: string) => read(k).mons.map(m => `${m.set.nature} ${Object.values(m.set.evs).join('/')}`);

// Whole teams, checked by eye against the pictures.
assert.deepEqual(brief('de'), [
  'Quaquaval @ Focus Sash / Moxie / Aqua Step, Close Combat, Coaching, Protect',
  "Regidrago @ Life Orb / Dragon's Maw / Draco Meteor, Earth Power, Dragon Energy, Protect",
  'Metagross @ Metagrossite / Clear Body / Steel Roller, Psychic Fangs, Stomping Tantrum, Protect',
  'Rillaboom @ Assault Vest / Grassy Surge / Wood Hammer, U-turn, Grassy Glide, Fake Out',
  'Talonflame @ Sharp Beak / Gale Wings / Dual Wingbeat, Flare Blitz, Tailwind, Protect',
  'Indeedee-F @ Rocky Helmet / Psychic Surge / Psychic, Follow Me, Helping Hand, Trick Room',
]);
assert.deepEqual(brief('zhHant'), [
  'Whimsicott @ Focus Sash / Prankster / Tailwind, Moonblast, Encore, Protect',
  'Charizard @ Charizardite Y / Solar Power / Heat Wave, Weather Ball, Solar Beam, Protect',
  'Garchomp @ Garchompite Z / Rough Skin / Draco Meteor, Earth Power, Power Gem, Protect',
  'Farigiraf @ Sitrus Berry / Armor Tail / Expanding Force, Thunderbolt, Helping Hand, Trick Room',
  'Annihilape @ Choice Scarf / Defiant / Storm Throw, Phantom Force, Ice Punch, Gunk Shot',
  'Tyranitar @ Life Orb / Sand Stream / Rock Slide, Knock Off, Low Kick, Protect',
]);
assert.equal(brief('it')[4], 'Raichu @ Raichunite Y / Lightning Rod / Focus Blast, Zap Cannon, Fake Out, Protect', 'the game’s own Italian name');
assert.equal(brief('it')[2], 'Arcanine-Hisui @ Focus Sash / Rock Head / Head Smash, Flare Blitz, Protect, Extreme Speed', 'a regional form, shown under the plain name');
assert.equal(brief('fr')[4], 'Gholdengo @ Life Orb / Good as Gold / Make It Rain, Shadow Ball, Nasty Plot, Protect');
assert.equal(brief('en')[3], 'Emolga @ - / Static / Nuzzle, Encore, Eerie Impulse, Acrobatics', 'no item is no item');
assert.equal(brief('nickname')[2], 'Meowscarada @ Choice Scarf / Protean / Flower Trick, Knock Off, Play Rough, U-turn', 'a nickname: the rest of the panel decides');
assert.ok(read('nickname').mons[2].unsure.some(u => u.field === 'Pokémon'), 'and it says so');

// The Stats tab: every number checked by eye.
assert.deepEqual(points('ko'), ['Jolly 11/19/4/0/0/32', 'Modest 0/0/1/32/1/32', 'Modest 32/0/10/7/3/14', 'Calm 32/0/10/17/5/2', 'Careful 32/1/8/0/20/5', 'Adamant 32/15/0/0/18/1']);
assert.deepEqual(points('small'), ['Adamant 32/32/2/0/0/0', 'Bold 32/0/14/0/20/0', 'Calm 32/0/2/0/32/0', 'Bold 32/0/32/0/2/0', 'Careful 32/0/2/0/32/0', 'Adamant 2/32/0/0/0/32'], 'too small to see the nature marks: the numbers give it away');
assert.equal(read('ko').mons[0].set.item, 'Absolite Z', 'a Z read as a 2');
assert.equal(points('es419')[0], 'Adamant 31/5/0/0/24/6', 'a 6 read as a 5, mended by the final stat and the total');
for (const k of ['en', 'de', 'ko', 'ja', 'es419']) for (const m of read(k).mons) assert.equal(Object.values(m.set.evs).reduce((a, b) => a + b, 0), 66, `${k} ${m.set.species}`);
assert.ok(read('ja').mons.every(m => m.exactPoints) && !read('ja').notes.length);
assert.equal(finalStat('spe', 100, 32, 1.1), 167);
assert.equal(finalStat('hp', 95, 2, 1), 172);

// Another team's Stats tab is not used; without one the usual points are.
const mixed = readTeam(factory, 'eng', pics.de.moves, pics.en.stats);
assert.ok(mixed.notes[0] && !mixed.mons[0].exactPoints);
assert.ok(read('fr').mons.every(m => !m.exactPoints && Object.values(m.set.evs).some(x => x > 0)));
assert.throws(() => read('blurry'), /too small or blurry/);

// Language and lookalikes.
for (const [k, lang] of [['en', 'en'], ['de', 'de'], ['fr', 'fr'], ['it', 'it'], ['es419', 'es-419'], ['ja', 'ja'], ['ko', 'ko'], ['zhHant', 'zh-hant']]) assert.equal(read(k).lang, lang);
const names = (k: string) => pics[k].moves.map((m: any) => m.name);
assert.ok(languageOf('jpn', names('ja')).fit > 0.75);
assert.ok(languageOf('eng', names('ja')).fit < 0.3, 'Japanese text is no European language');
assert.ok(likeness(plain('チャリザードナイトX'), plain('リザードナイトＸ')) > likeness(plain('チャリザードナイトX'), plain('リザードナイトＹ')));
assert.equal(typeOf([213, 38, 39]), 'Fire');
assert.equal(typeOf([102, 86, 184]), '');

// Every name is there in every language, and what comes out is a paste the app reads back.
const file = JSON.parse(readFileSync(new URL('../src/data/names.json', import.meta.url), 'utf8'));
for (const kind of ['species', 'moves', 'abilities', 'items']) for (const [id, row] of Object.entries<string[]>(file[kind])) assert.ok(row.length === LANGS.length && row.every(Boolean), `${kind} ${id}`);
assert.deepEqual(importTeam(exportTeam(read('ja').mons.map(m => m.set))).map(s => s.species), read('ja').mons.map(m => m.set.species));

// Through the API, as the page does it.
const post = async (body: any) => (await handleApi('POST', '/api/read-team', new URLSearchParams(), { format, ...body })).body as any;
assert.equal((await post({ script: 'kor', names: names('ko') })).lang, 'ko');
const r = await post({ script: 'kor', moves: pics.ko.moves, stats: pics.ko.stats });
assert.match(r.paste, /Absol @ Absolite Z/);
assert.equal(r.mons.length, 6);
const old = listVgcFormats().find(f => !f.champions);
if (old) await assert.rejects(post({ format: old.id, names: ['x'] }), /Pokémon Champions/);
console.log('Team pictures: all good.');
