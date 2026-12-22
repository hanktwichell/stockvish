// The app, started for real: team preview, Best move and a game review on the native engine, then on WebAssembly.
// Needs build/payload (npm run stage). On Linux without a display: xvfb-run -a npm test
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { FIXTURES, launch, menu } from './app.js';

const fixture = f => readFileSync(path.join(FIXTURES, f), 'utf8');
const SHOTS = process.env.STOCKVISH_SHOTS;

test('the app on both engines', { timeout: 240_000 }, async t => {
  const { app, page, errors } = await launch({ threads: 2 });
  const shot = async (p, name) => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `${name}.png`) }); };
  try {
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.selectOption('#quality', 'fast');
    await page.click('text=Battle Assistant');
    await page.fill('#my-paste', fixture('team-mine.txt'));
    await page.fill('#opp-paste', fixture('team-opp.txt'));
    await page.waitForSelector('#my-team .mon-chip');
    await page.waitForSelector('#opp-team .mon-chip');

    // The settings window reports which engine answered last.
    const opened = app.waitForEvent('window');
    await menu(app, process.platform === 'darwin' ? 'Stockvish' : 'File', 'Settings…');
    const settings = await opened;
    const status = async () => {
      await settings.evaluate(() => window.dispatchEvent(new Event('focus')));
      await page.waitForTimeout(200);
      return settings.locator('#engine-status').innerText();
    };
    const bestMove = async () => {
      await page.evaluate(() => { document.querySelector('#move-results').innerHTML = ''; });
      await page.click('#best-move');
      await page.waitForSelector('#move-results .recommend', { timeout: 60_000 });
      assert.match(await page.locator('#move-results h2').innerText(), /Rust engine|Dragonite/);
      assert.ok(await page.locator('#move-results h3:has-text("Opponent") + table tr').count() > 1, "the opponent's likely plays are there");
      return page.locator('#move-results .recommend').innerText();
    };
    const sims = s => Number(/([\d,. ]+) simulations/.exec(s)[1].replace(/\D/g, ''));

    await t.test('team preview', async () => {
      await page.click('#analyse-preview');
      await page.waitForSelector('#preview-results .callout-main', { timeout: 60_000 });
      assert.equal(await page.locator('#preview-results .callout-pick .pk').count(), 4);
      assert.match(await status(), /native engine is running on 2 threads\. Last search/);
      await shot(page, 'preview');
      await page.click('[data-lead="0"]');
    });
    let native;
    await t.test('Best move, native', async () => {
      assert.ok((await bestMove()).trim());
      native = sims(await status());
      await shot(page, 'best-move');
      await shot(settings, 'settings');
    });
    await t.test('a game review reaches the engine through the server', async () => {
      await page.click('#import-card summary');
      await page.fill('#replay-source', fixture('regmc-sample.log'));
      await page.click('#replay-load');
      await page.waitForSelector('#replay-review');
      await page.click('#replay-review');
      await page.waitForSelector('#review-box .review table', { timeout: 120_000 });
      assert.match(await page.locator('#review-box .review-head').innerText(), /Rust engine|Dragonite/);
      assert.ok(await page.locator('#review-box .review td .grade').count() >= 3);
      await shot(page, 'review');
    });
    await t.test('a crash falls back to WebAssembly, and a cancelled search stops', { skip: process.platform === 'win32' }, async () => {
      // The same question the page asks for team preview, straight to the engine service.
      const ask = (ms, abortAfter) => page.evaluate(async ([ms, abortAfter]) => {
        const pos = await api('/api/engine-preview', { format: S.format, sheets: S.sheets, myTeam: S.my.team, oppTeam: S.opp.team });
        const stop = new AbortController();
        if (abortAfter) setTimeout(() => stop.abort(), abortAfter);
        const body = JSON.stringify({ op: 'best', log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, ms, top: 5 });
        return fetch('/desktop/engine', { method: 'POST', body, signal: stop.signal }).then(r => r.json()).catch(e => ({ aborted: e.name }));
      }, [ms, abortAfter]);
      const engines = () => { try { return execFileSync('pgrep', ['-P', String(app.process().pid), '-f', 'stockvish-engine'], { encoding: 'utf8' }).trim().split('\n').map(Number); } catch { return []; } };
      assert.equal((await ask(300)).engine, 'native');

      const before = engines();
      assert.ok(before.length);
      const crashed = ask(1000);
      await page.waitForTimeout(500);
      for (const pid of before) process.kill(pid, 'SIGKILL');
      const r = await crashed;
      assert.equal(r.engine, 'wasm');
      assert.match(r.choice, /^team /);
      assert.equal((await ask(300)).engine, 'native', 'the next question starts it again');

      const [running] = engines();
      assert.equal((await ask(20_000, 500)).aborted, 'AbortError');
      await page.waitForTimeout(1500);
      assert.ok(!engines().includes(running), 'the cancelled search is not left running');
    });
    await t.test('Best move, WebAssembly', async () => {
      await settings.locator('[data-key=native]').uncheck();
      assert.ok((await bestMove()).trim());
      const s = await status();
      assert.match(s, /WebAssembly engine is running/);
      console.log(`  simulations in 1.5 s: native on 2 threads ${native}, WebAssembly ${sims(s)}`);
      assert.ok(native > sims(s), `native (${native}) searches more than WebAssembly (${sims(s)})`);
    });
    await t.test("Stockvish's own search and the Team Finder run on the packed simulator", async () => {
      await page.selectOption('#engine', 'ts');
      await page.evaluate(() => { document.querySelector('#move-results').innerHTML = ''; });
      await page.click('#best-move');
      await page.waitForSelector('#move-results .recommend', { timeout: 60_000 });
      assert.doesNotMatch(await page.locator('#move-results h2').innerText(), /Rust engine|Dragonite/);
      await page.click('text=Team Finder');
      await page.click('#find-teams');
      await page.waitForSelector('#finder-results .team-card', { timeout: 90_000 });
      assert.ok(await page.locator('#curated .event-table').count(), 'tournament teams are there');
      await shot(page, 'team-finder');
    });
    await t.test('the app is quiet when idle', async () => {
      const cpu = () => app.evaluate(() => process.cpuUsage().user + process.cpuUsage().system);
      const before = await cpu();
      await page.waitForTimeout(2000);
      assert.ok(await cpu() - before < 600_000, 'the main process uses little CPU');
    });
    assert.deepEqual(errors.filter(e => !/sprites/.test(e)), []);
  } finally { await app.close(); }
});
