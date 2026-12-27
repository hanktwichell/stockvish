/** "How to play this team": the guide writer with the app's own sets and damage, on every common team. */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { handleApi } from '../src/api.ts';
import { TEAMBUILDER_DIR } from '../src/data/curated.ts';
import meta from '../src/data/guide/meta.json' with { type: 'json' };

const format = 'gen9championsvgc2026regmd', q = new URLSearchParams();
const post = async (p: string, body: unknown) => (await handleApi('POST', p, q, body)).body as any;
const parse = async (paste: string) => (await post('/api/parse-team', { format, paste })).team;
let slowest = 0;
for (const [k, t] of meta.teams.entries()) {
  const team = await parse(t.paste), t0 = Date.now(), { guide, foes, guessed } = await post('/api/team-guide', { format, team });
  if (k) slowest = Math.max(slowest, Date.now() - t0);
  assert.equal(foes.length, 16); assert.deepEqual(guessed, []);
  assert.equal(guide.pokemon.length, 6); assert.ok(guide.plan.length && guide.rules.length && guide.speeds.length === 6);
  assert.ok(guide.pokemon.filter((m: any) => m.beats.length + m.fears.length).length >= 4, t.name);
  assert.doesNotMatch(JSON.stringify(guide), /undefined|NaN|\[object/, t.name);
}

// What the opening tests found goes into the words, whichever way the names are written.
const team = await parse(meta.teams[0].paste), foe = meta.teams[1];
const matchups = meta.teams.map(t => ({ id: t.id, name: t.name, share: t.share, lead: ['Incineroar', 'Floette-Eternal'], back: ['garchomp', 'Sneasler'], win: 55, margin: 6 }));
const { guide } = await post('/api/team-guide', { format, team, matchups });
assert.equal(guide.matchups.length, 16);
assert.deepEqual(guide.matchups[1].back, ['Garchomp', 'Sneasler']);
assert.match(guide.pokemon.find((m: any) => m.species === 'Incineroar').where, /^Usually lead it/);
assert.match(guide.pokemon.find((m: any) => m.species === 'Rillaboom').where, /specialist/);
assert.ok(guide.matchups.some((m: any) => m.name === foe.name && m.tip));

// Two teams are too few to say who rarely comes.
const early = (await post('/api/team-guide', { format, team, matchups: matchups.slice(0, 2) })).guide;
assert.equal(early.matchups.length, 2);
assert.doesNotMatch(JSON.stringify(early.pokemon), /specialist|Usually/);

// An aura counts only for the two that meet: a teammate in front changes nobody else's list.
const beats = (g: any, sp: string) => g.pokemon.find((m: any) => m.species === sp);
const turned = (await post('/api/team-guide', { format, team: [...team].reverse() })).guide;
for (const s of team) for (const k of ['beats', 'fears']) assert.deepEqual(beats(turned, s.species)[k], beats(guide, s.species)[k], `${s.species} ${k}`);

// Sets without stat points get the usual ones, and the page can say whose.
const bare = await post('/api/team-guide', { format, team: team.map((s: any, i: number) => (i ? s : { ...s, evs: {} })) });
assert.deepEqual(bare.guessed, [team[0].species]);
await assert.rejects(post('/api/team-guide', { format, team: team.slice(0, 4) }), /six/);
await assert.rejects(post('/api/team-guide', { format: 'gen9vgc2025regi', team }), /Champions/);

const theirs = path.join(TEAMBUILDER_DIR, 'src/guide.mjs');
if (existsSync(theirs) && readFileSync(theirs, 'utf8') !== readFileSync(path.join(import.meta.dirname, '../src/data/guide/guide.mjs'), 'utf8')) console.log('  note: the Teams project has a newer guide writer (npm run guide)');
console.log(`guide: ${meta.teams.length} teams, at most ${slowest} ms each`);
process.exit(0);
