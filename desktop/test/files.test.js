// The app, started for real: teams, notes, replays and positions as files.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FIXTURES, launch, menu } from './app.js';

const fixture = f => readFileSync(path.join(FIXTURES, f), 'utf8');
const SHOTS = process.env.STOCKVISH_SHOTS;
const FORMAT = 'gen9championsvgc2026regmc';

test('files', { timeout: 170_000 }, async t => {
  let run = await launch({ watch: true });
  let { app, page, library, downloads, dir } = run;
  const errors = [run.errors];
  const until = async (fn, what) => { for (let i = 0; i < 100; i++) { const v = await fn(); if (v) return v; await page.waitForTimeout(100); } throw new Error(`timed out: ${what}`); };
  const toast = text => page.locator('#stockvish-desktop-toasts .t', { hasText: text });
  /** Answers the next native dialogs without showing them. */
  const answer = what => app.evaluate(({ dialog }, a) => {
    dialog.showSaveDialog = async () => ({ filePath: a.save });
    dialog.showMessageBox = async (w, o) => { globalThis.asked = (o || w).message; return { response: a.button ?? 0 }; };
    dialog.showOpenDialog = async () => ({ filePaths: a.open ? [a.open] : [] });
  }, what);
  try {
    await page.selectOption('#format', FORMAT);
    await page.selectOption('#quality', 'fast');
    await page.click('text=Battle Assistant');

    await t.test("the page's Save button writes a team file", async () => {
      await page.fill('#my-paste', fixture('team-mine.txt'));
      await page.waitForSelector('#my-team .mon-chip');
      const asks = app.waitForEvent('window');
      const click = page.click('#my-save');
      const prompt = await asks;
      await prompt.waitForFunction(() => document.querySelector('#text').textContent);
      if (SHOTS) await prompt.screenshot({ path: path.join(SHOTS, 'prompt.png') });
      await prompt.fill('#value', 'Sun: test');
      await prompt.press('#value', 'Enter').catch(() => { /* the window closes on the key */ });
      await click;
      const file = path.join(library, 'Teams', 'Sun- test.txt');
      await until(() => existsSync(file), 'team file');
      assert.match(readFileSync(file, 'utf8'), /^=== \[gen9championsvgc2026regmc\] Sun: test ===/);
      assert.equal(await page.locator('#my-saved').inputValue(), 'Sun: test');
    });
    await t.test('a team dropped into the folder shows up in the page', async () => {
      writeFileSync(path.join(library, 'Teams', 'Dropped.txt'), fixture('team-opp.txt'));
      await page.waitForSelector('#my-saved option[value="Dropped"]', { state: 'attached' });
      await page.selectOption('#my-saved', 'Dropped');
      assert.match(await page.locator('#my-paste').inputValue(), /Ability:/);
    });
    await t.test("opening a file asks whose team it is, and remembers it", async () => {
      const file = path.join(dir, 'theirs.txt');
      writeFileSync(file, fixture('team-opp.txt'));
      await answer({ open: file, button: 1 });
      await menu(app, 'File', 'Open…');
      await until(async () => (await page.locator('#opp-paste').inputValue()).includes('Ability:'), "opponent's team");
      assert.equal(await app.evaluate(() => globalThis.asked), 'Whose team is theirs.txt?');
      const recent = await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.find(i => i.label === 'File').submenu.items.find(i => i.label === 'Open Recent').submenu.items.map(i => i.label));
      assert.equal(recent[0], 'theirs.txt');
    });
    await t.test('notes on the opponent are a file', async () => {
      await page.waitForSelector('#opp-notes-wrap:not(.hidden)');
      await page.evaluate(() => { document.querySelector('#opp-notes-wrap').open = true; });
      await page.fill('#opp-notes', 'Always leads Incineroar');
      const notes = path.join(library, 'Notes', FORMAT);
      const [name] = await until(() => existsSync(notes) && readdirSync(notes).filter(f => f.endsWith('.md')), 'notes file');
      assert.match(readFileSync(path.join(notes, name), 'utf8'), /Always leads Incineroar/);
    });
    await t.test('a downloaded replay is offered, opened and archived', async () => {
      writeFileSync(path.join(downloads, 'game.html'), `<!DOCTYPE html><html><script type="text/plain" class="battle-log-data">${fixture('regmc-sample.log')}</script></html>`);
      await toast('New replay:').waitFor();
      if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'new-replay.png') });
      await toast('New replay:').locator('button', { hasText: 'Open' }).click();
      await page.waitForSelector('#replay-apply', { timeout: 30_000 });
      await until(() => readdirSync(path.join(library, 'Replays')).length === 1, 'archived replay');
    });
    const position = path.join(dir, 'turn.stockvish');
    let board;
    await t.test('a position is saved to a file', async () => {
      await page.locator('#replay-turn').fill('4');
      await page.locator('#replay-turn').dispatchEvent('input');
      await page.click('#replay-apply');
      await page.waitForFunction(() => document.querySelector('#turn').value === '4');
      board = await page.locator('#board').innerText();
      await answer({ save: position });
      await menu(app, 'File', 'Save Position…');
      await until(() => existsSync(position), 'position file');
      assert.match(JSON.parse(readFileSync(position, 'utf8')).link, /^#pos=[\w-]+$/);
    });
    await t.test('copied links open the web version', async () => {
      await page.click('#share-position');
      await page.waitForFunction(() => /copied/i.test(document.querySelector('#share-status').textContent));
      const link = await app.evaluate(({ clipboard }) => clipboard.readText());
      assert.match(link, /^https:\/\/hanktwichell\.github\.io\/stockvish\/app\/site\/#pos=[\w-]+$/);
    });
    await t.test('a fresh start with a position file opens it, with the saved teams', async () => {
      await app.close();
      run = await launch({}, { dir, args: [position] });
      ({ app, page } = run);
      errors.push(run.errors);
      await page.waitForSelector('#board-card .notice', { timeout: 30_000 });
      assert.equal(await page.locator('#turn').inputValue(), '4');
      assert.equal(await page.locator('#board').innerText(), board);
      assert.deepEqual(await page.locator('#my-saved option').evaluateAll(o => o.map(x => x.value).filter(Boolean).sort()), ['Dropped', 'Sun: test']);
    });
    await t.test('import from the clipboard', async () => {
      await app.evaluate(({ clipboard }) => clipboard.writeText('nothing useful'));
      await menu(app, 'File', 'Import from Clipboard');
      await toast('The clipboard has no team').waitFor();
      await answer({ button: 0 });
      await app.evaluate(({ clipboard }, text) => clipboard.writeText(text), `${fixture('team-mine.txt').trim()}\n`);
      await page.fill('#my-paste', '');
      await menu(app, 'File', 'Import from Clipboard');
      await until(async () => (await page.locator('#my-paste').inputValue()).includes('Ability:'), 'my team');
    });
    assert.deepEqual(errors.flat().filter(e => !/sprites/.test(e)), []);
  } finally { await app.close(); }
});
