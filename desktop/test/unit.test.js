import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { classify, describeLog, fileName, formatNote, formatPosition, formatTeam, parseNote, parseTeams } from '../src/main/documents.js';
import { Library } from '../src/main/library.js';
import { clean, Settings } from '../src/main/settings.js';
import { watchReplays } from '../src/main/watcher.js';

const APP = path.resolve(import.meta.dirname, '..', '..', 'app');
// Git may check the fixtures out with Windows line endings.
const fixture = f => readFileSync(path.join(APP, 'test', 'fixtures', f), 'utf8').replace(/\r\n/g, '\n');
const temp = () => mkdtempSync(path.join(os.tmpdir(), 'stockvish-unit-'));
const until = async (fn, ms = 5000) => { for (const t0 = Date.now(); Date.now() - t0 < ms;) { const v = fn(); if (v) return v; await new Promise(r => setTimeout(r, 25)); } throw new Error(`timed out: ${fn}`); };
const M = 'gen9championsvgc2026regmd';
const team = (name, paste = 'Pikachu @ Light Ball\nAbility: Static\n- Fake Out') => ({ name, paste, format: M, at: 1 });
const store = (lib, list) => lib.pageStored('vgc.savedTeams', JSON.stringify(list));

test('tells teams, replays and positions apart', () => {
  const log = fixture('regmc-sample.log');
  assert.equal(classify(fixture('team-mine.txt')).kind, 'teams');
  assert.equal(classify(log).source, log.trim());
  assert.equal(classify(log.replace(/\n/g, '\r\n')).source, log.trim());
  assert.equal(classify(`<!DOCTYPE html>\n<div>x</div><script type="text/plain" class="battle-log-data">${log.replace(/<\//g, '<\\/')}</script>`).source, log.trim());
  assert.equal(classify(JSON.stringify({ id: 'x', log })).kind, 'replay');
  assert.deepEqual(classify(' https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834640?p2 '), { kind: 'replay', source: 'https://replay.pokemonshowdown.com/gen9championsvgc2026regmd-2731834640' });
  for (const link of ['stockvish://app/#pos=ab_-9', 'https://hanktwichell.github.io/stockvish/app/site/#pos=ab_-9', formatPosition('#pos=ab_-9', 'Turn 3')]) assert.deepEqual(classify(link), { kind: 'position', hash: '#pos=ab_-9' });
  for (const other of ['', 'hello', '{"a":1}', '<html><body>hi</body></html>', 'a shopping list\n- milk\n- eggs', "https://evil.example/#pos=x');alert(1)"]) assert.equal(classify(other), null, other);
});

test('reads and writes Showdown team files', () => {
  const backup = parseTeams(readFileSync(path.join(APP, '..', 'teams', 'showdown-teams.txt'), 'utf8'));
  assert.ok(backup.length >= 10 && backup.every(t => t.format === M && t.name && t.paste.includes('Ability:')));
  assert.deepEqual(parseTeams(backup.map(formatTeam).join('\n\n')), backup);
  assert.equal(parseTeams('Pikachu\n- Surf')[0].name, '');
});

test('notes survive the trip through Markdown', () => {
  const key = `${M}:garchomp,incineroar`;
  const note = { text: 'Leads **Incineroar**.\n\n## Game 2\nScarf Chomp', games: [{ result: 'W', theirLead: ['Incineroar', 'Garchomp'] }] };
  assert.deepEqual(parseNote(formatNote(key, note)), { key, note });
  assert.deepEqual(parseNote(formatNote(key, { text: 'x' })), { key, note: { text: 'x', games: [] } });
  assert.equal(parseNote('# My own file'), null);
});

test('file names are safe everywhere', () => {
  assert.equal(fileName('Stockvish/Team: S?'), 'Stockvish-Team- S-');
  assert.equal(fileName('con'), '_con');
  assert.ok(!/[\\/]/.test(fileName('../../etc')));
});

test('describes a battle log', () => {
  const d = describeLog('|t:|1766275200\n|player|p1|A/b|1\n|player|p2|C|2\n|tier|[Gen 9] X\n');
  assert.deepEqual(d, { title: 'A/b vs C', tier: '[Gen 9] X', baseName: '2025-12-21 A-b vs C' });
});

test('saved teams become files, and files saved teams', async () => {
  const root = temp();
  let changes = 0;
  const lib = new Library(root, { format: () => M, onChange: () => { changes++; } });
  const dir = path.join(root, 'Teams');
  await store(lib, [team('Rain'), team('A/B'), team('A-B')]);
  assert.deepEqual(readdirSync(dir).sort(), ['A-B (2).txt', 'A-B.txt', 'Rain.txt']);
  assert.match(readFileSync(path.join(dir, 'Rain.txt'), 'utf8'), /^=== \[gen9championsvgc2026regmd\] Rain ===\n\nPikachu/);

  // A team dropped into the folder, named by its file and with no regulation; and an edit.
  writeFileSync(path.join(dir, 'Sun.txt'), 'Torkoal\nAbility: Drought\n- Eruption');
  writeFileSync(path.join(dir, 'Rain.txt'), formatTeam(team('Rain', 'Pelipper\n- Tailwind')));
  await until(() => changes === 1 && lib.teams.has('Sun'));
  assert.equal(lib.teams.get('Sun').format, M);
  assert.equal(lib.teams.get('Rain').paste, 'Pelipper\n- Tailwind');

  // Its own writes are not changes from outside.
  const list = JSON.parse(lib.storage()['vgc.savedTeams']);
  await store(lib, list.filter(t => t.name !== 'A/B'));
  await new Promise(r => setTimeout(r, 600));
  assert.equal(changes, 1);
  assert.deepEqual(readdirSync(dir).sort(), ['A-B (2).txt', 'Rain.txt', 'Sun.txt']);
  lib.close();
  const again = new Library(root);
  assert.deepEqual([...again.teams.keys()].sort(), ['A-B', 'Rain', 'Sun']);
  again.close();
});

test('a file with several teams keeps the others when one is deleted', async () => {
  const root = temp();
  mkdirSync(path.join(root, 'Teams'));
  const file = path.join(root, 'Teams', 'backup.txt');
  writeFileSync(file, [team('One'), team('Two')].map(formatTeam).join('\n'));
  const lib = new Library(root);
  await store(lib, [team('Two')]);
  assert.deepEqual(parseTeams(readFileSync(file, 'utf8')).map(t => t.name), ['Two']);
  assert.deepEqual(await lib.addTeams([team('Two'), team('Two', 'Ditto\n- Transform')]), ['Two', 'Two (2)']);
  lib.close();
});

test('notes are files too', async () => {
  const root = temp();
  const lib = new Library(root);
  const key = `${M}:garchomp,incineroar`;
  await lib.pageStored('vgc.oppNotes', JSON.stringify({ [key]: { text: 'Fast', at: 1, games: [] } }));
  const file = path.join(root, 'Notes', M, 'garchomp, incineroar.md');
  assert.match(readFileSync(file, 'utf8'), /Fast/);
  assert.equal(JSON.parse(lib.storage()['vgc.oppNotes'])[key].text, 'Fast');
  await lib.pageStored('vgc.oppNotes', '{}');
  assert.ok(!existsSync(file));
  await lib.pageStored('vgc.oppNotes', 'not json');
  lib.close();
});

test('an archived game is one file, however often it is loaded', () => {
  const root = temp();
  const lib = new Library(root);
  const log = fixture('regmc-sample.log');
  assert.equal(lib.archive(log), lib.archive(log));
  assert.notEqual(lib.archive(log), lib.archive(`${log}\n|-message|another game`));
  assert.equal(readdirSync(path.join(root, 'Replays')).length, 2);
  lib.close();
});

test('notices replays that arrive, and nothing else', async () => {
  const dir = temp();
  const log = fixture('regmc-sample.log');
  writeFileSync(path.join(dir, 'old.log'), log);
  const seen = [];
  const stop = watchReplays(dir, r => seen.push(path.basename(r.file)), { settle: 50 });
  writeFileSync(path.join(dir, 'notes.html'), '<html>hi</html>');
  writeFileSync(path.join(dir, 'new.log'), log.slice(0, 100));
  await new Promise(r => setTimeout(r, 30));
  writeFileSync(path.join(dir, 'new.log'), log);
  await until(() => seen.length);
  await new Promise(r => setTimeout(r, 300));
  assert.deepEqual(seen, ['new.log']);
  stop();
});

test('settings are checked, and survive a damaged file', () => {
  const file = path.join(temp(), 'settings.json');
  writeFileSync(file, '{"threads": ');
  const s = new Settings(file, { library: '/lib' });
  assert.equal(s.value.library, '/lib');
  s.set({ threads: '3', think: { fast: '', normal: -4, deep: 99999 }, native: 'yes', junk: 1 });
  assert.deepEqual(new Settings(file, {}).value, clean({ threads: 3, think: { fast: 1.5, normal: 0.2, deep: 600 }, library: '/lib' }));
});
