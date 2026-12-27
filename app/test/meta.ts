// The Meta tab's data and the teams to test against: complete, legal, without player names, and used by the finder.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fieldAs, testTeam } from '../src/engine/teamfinder.ts';
import { loadCurated } from '../src/data/curated.ts';
import { SetFactory, importTeam } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';

const meta = JSON.parse(fs.readFileSync(new URL('../web/meta.json', import.meta.url), 'utf8')), D = 'gen9championsvgc2026regmd';
assert.equal(meta.history.length, 16);
for (const u of meta.next.usage) assert.ok(u.range[0] <= u.p && u.p <= u.range[1] && u.p < 1, u.name);
assert.ok(Math.abs(meta.next.usage.reduce((a: number, u: any) => a + u.p, 0) - 6) < 0.8, 'about six Pokémon a team');
for (const e of meta.history) { assert.equal(e.top.length, 8, e.title); assert.ok(e.score.forecast > 0.8 && e.score.forecast < e.score.ceiling, e.title); }
// What the page says of the blind test is what the test's own output says.
const blind = JSON.parse(fs.readFileSync(new URL('../scripts/meta/results/champions.json', import.meta.url), 'utf8'));
assert.deepEqual(meta.test, blind.summary);
assert.ok(!/"(player|who|country)"/.test(JSON.stringify(meta)));

for (const [f, least] of [[D, 90], ['gen9championsvgc2026regmc', 90], ['gen9championsvgc2026regmb', 90]] as const) {
  const field = (await loadCurated(f))!.field!, factory = new SetFactory(f, (await loadUsage(f))!);
  assert.ok(field.teams.length >= least, f);
  assert.ok(!/"(player|who|country)"/.test(JSON.stringify(field)));
  for (const t of field.teams) {
    const sets = importTeam(t.paste);
    assert.equal(sets.length, 6);
    for (const s of sets) assert.ok(factory.isLegalSpecies(s.species) && s.moves.length && s.moves.every(m => factory.dex.moves.get(m).exists), `${f} ${s.species}`);
  }
}
// The first teams alone already look like the forecast: that is what a quick test plays.
const field = (await loadCurated(D))!.field!, first = field.teams.slice(0, 30), rilla = meta.next.usage[0];
assert.ok(Math.abs(first.filter(t => t.species.includes(rilla.name)).length / 30 - rilla.p) < 0.12);

// Each way of counting the Victory Road teams has a field of its own, and the first teams of each look like its forecast.
assert.equal(field.views!.length, 7);
for (const v of field.views!) {
  const f = fieldAs(field, `field:${v.teams}:${v.weight}`)!, want = meta.next.views.find((x: any) => x.teams === v.teams && x.weight === v.weight);
  assert.ok(f.teams.length >= 80 && f.teams.every(Boolean) && new Set(f.teams).size === f.teams.length, `${v.teams} ${v.weight}`);
  assert.deepEqual(f.setting, { teams: v.teams, weight: v.weight });
  for (const n of [30, f.teams.length]) for (const [name, p] of want.usage.slice(0, 6)) assert.ok(Math.abs(f.teams.slice(0, n).filter(t => t.species.some(s => s.replace(/-Mega.*/, '') === name)).length / n - p) < (n === 30 ? 0.12 : 0.05), `${v.teams} ${v.weight} ${name}`);
}
assert.deepEqual(fieldAs(field, `field:${field.setting!.teams}:${field.setting!.weight}`)!.teams, field.teams);
assert.equal(fieldAs(field, 'field:nobody:2'), field);
for (const t of field.more!) assert.equal(importTeam(t.paste).length, 6);

const mine = importTeam(meta.next.roster[meta.next.bring[0]].paste);
const r = await testTeam(D, mine, 'fast');
assert.equal(r.field?.forecast, meta.next.title);
assert.ok(r.metaSource!.every(Boolean), 'every opponent is a real team');
assert.deepEqual((await testTeam(D, mine, 'fast', undefined, 'field:day2:6')).field?.setting, { teams: 'day2', weight: 6 });
assert.equal((await testTeam(D, mine, 'fast', undefined, 'recent')).field, undefined);
console.log('Meta data, field files and their use in the finder passed');
process.exit(0);
