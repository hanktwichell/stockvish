// Browser test of the Play page: node test/play.cjs, or with --site <dir> on the web build.
// Plays real games against the bots: one to its end, one given up, a few turns against an engine if the build has any.
const assert = require('node:assert/strict');
const path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Play test skipped: Playwright is not installed.'); process.exit(0); }
const { base, start, ready } = require('./serve.cjs');
/** --shots <dir>: pictures of each step. */
const at = process.argv.indexOf('--shots'), SHOTS = at > 0 ? path.resolve(process.argv[at + 1]) : null;

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push(`dialog: ${d.message()}`); d.dismiss(); });
    // What the page tells about a choice before the bot has made its own: nothing.
    const asked = [];
    page.on('request', r => { if (/\/api\/play\/(ask|decide)$/.test(r.url())) asked.push(JSON.parse(r.postData()).record); });
    // The web build answers in the page itself.
    await page.exposeFunction('sawAsk', r => { asked.push(r); });
    const listen = () => page.evaluate(() => { const real = window.stockvishApi; if (real) window.stockvishApi = (p, b) => { if (/play\/(ask|decide)$/.test(p)) window.sawAsk(b.record); return real(p, b); }; });
    const shot = name => SHOTS && page.screenshot({ path: path.join(SHOTS, `play-${name}.png`) });
    const sideways = async where => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), 0, `nothing scrolls sideways: ${where}`);
    const open = async () => { await page.goto(`${base}/`); await page.waitForFunction(() => document.querySelectorAll('#format option').length, null, { timeout: 60000 }); await listen(); await page.click('[data-tab=play]'); };
    const text = sel => page.locator(sel).innerText();
    const waits = () => page.waitForSelector('[data-bring], .pl-move, .pl-ask .pl-switch, .pl-end', { timeout: 60000 });
    /** One tap: the first or a random thing on offer. Says what was asked. */
    const tap = any => page.evaluate(any => {
      const list = [...document.querySelectorAll('.pl-ask :is(.pl-move:not(:disabled), .pl-switch)')], q = document.querySelector('.pl-q h3')?.textContent || '';
      list[any ? Math.floor(Math.random() * list.length) : 0]?.click();
      return q;
    }, any);
    const bring = async () => { await page.waitForSelector('[data-bring]'); for (const k of ['2', '1', '4', '3']) await page.keyboard.press(k); await page.waitForSelector('#pl-bring-go:not(:disabled)'); };
    const turnNow = () => page.evaluate(() => Number(document.querySelector('.pl-mid b')?.textContent.replace(/\D/g, '')) || 0);
    // How often somebody had to come in for a fallen one, in the whole game: both can fall as early as turn 2.
    let switched = 0;
    const play = async any => { if (/comes in/.test(await tap(any))) switched++; };
    const nextTurn = async () => { const was = await turnNow(); for (let i = 0; i < 30 && await turnNow() === was && !await page.locator('.pl-end').count(); i++) { await waits(); await play(); await page.waitForTimeout(80); } await waits(); };

    // 1. Junk from another version of the app is no obstacle.
    await page.goto(`${base}/`);
    await page.evaluate(() => { localStorage.setItem('vgc.play.game', '{"record":{"choices":[{}],"teams":[],"seed":[],"bot":"pip"}}'); localStorage.setItem('vgc.play.record', '[1'); localStorage.setItem('vgc.play.set', '{"team":7,"botTeam":null}'); });
    await open();
    await page.waitForSelector('#pl-go');
    await page.waitForFunction(() => document.querySelectorAll('#pl-my-six .sprite').length >= 4, null, { timeout: 60000 });
    await sideways('the gallery');

    // 2. The slider brings you to a bot; both ends are different ones.
    const slide = to => page.evaluate(to => { const l = document.querySelector('#pl-level'); l.value = to < 0 ? l.min : l.max; l.dispatchEvent(new Event('input')); return document.querySelector('#pl-chosen h2').textContent; }, to);
    const hardest = await slide(1), easiest = await slide(-1);
    assert.notEqual(hardest, easiest, 'the slider changes the opponent');
    assert.equal(await page.locator('.pl-gallery [aria-pressed=true]').count(), 1, 'and marks it in the gallery');
    await shot('gallery');
    console.log(`  slider: ${easiest} to ${hardest}, ${await page.locator('.pl-gallery [data-bot]').count()} opponents`);

    // 3. Team preview (against somebody careful, for a game of some length), then a turn that plays out and can be skipped.
    await page.click('[data-bot=wen]');
    await page.click('#pl-go');
    await bring();
    await shot('preview');
    await page.keyboard.press('Enter');
    await page.waitForSelector('.pl-move', { timeout: 60000 });
    assert.equal(await page.locator('.pl-spot:not(.empty) .pl-plate').count(), 4, 'four Pokémon on the field');
    assert.match(await text('#pl-log'), /came in[\s\S]*Turn 1/, 'the log tells it');
    await shot('turn');

    // 4. The first one's choice can be undone.
    await tap(); if (await page.locator('#pl-other').count()) { await page.click('#pl-other'); await tap(); await tap(); }
    await page.waitForSelector('#pl-undo');
    await page.click('#pl-undo');
    assert.equal(await page.locator('.pl-done').count(), 0, 'undone');

    // A turn plays out event by event, and can be skipped.
    for (let i = 0; i < 6 && !await page.locator('#pl-skip:not(.hidden)').count(); i++) { await tap(); await page.waitForTimeout(400); }
    await page.waitForFunction(() => document.querySelector('#pl-caption')?.textContent, null, { timeout: 30000 });
    await shot('playing');
    await page.click('#pl-skip');
    await waits();

    // 5. Two turns on, a reload brings the game back as it was; then a turn is taken back.
    await page.check('#pl-quick');
    await nextTurn(); await nextTurn();
    const turn = await turnNow(), log = await text('#pl-log');
    await open();
    await page.waitForSelector('.pl-game');
    await waits();
    assert.equal(await turnNow(), turn, 'the same turn after a reload');
    assert.equal(await text('#pl-log'), log, 'and the same log');
    await page.click('#pl-back');
    await page.waitForFunction(() => /not counted/.test(document.querySelector('#pl-score').textContent), null, { timeout: 30000 });
    await waits();
    assert.ok((await text('#pl-log')).length < log.length, 'the last turn is off the log');

    // 6. To the end, with who comes in for a fallen one on the way.
    for (let i = 0; i < 400 && !await page.locator('.pl-end').count(); i++) { await waits(); await play(true); await page.waitForTimeout(30); }
    assert.ok(await page.locator('.pl-end').count(), 'the game ends');
    assert.match(await text('.pl-end'), /won|tie/);
    assert.match(await text('.pl-end'), /Not counted/);
    assert.ok(switched, 'and somebody had to come in');
    assert.equal(await page.evaluate(() => localStorage.getItem('vgc.play.game')), null, 'an ended game isn’t kept');
    await shot('end');
    console.log(`  a whole game: ${(await text('#pl-end-title')).trim()}, ${await turnNow()} turns, ${switched} forced switches`);
    assert.ok(asked.length > 5, 'the bot was asked');
    // Alone, you only ever choose who comes in; anything else without the bot's part would be a choice still waiting for it.
    assert.ok(asked.every(r => r.choices.every(c => c.bot || !/move|team/.test(c.you))), 'and never told of a choice of yours before its own was in');

    // 7. The review has it from your side.
    await page.click('#pl-review');
    await page.waitForSelector('#replay-review', { timeout: 60000 });
    assert.ok(await page.locator('#tab-battle').isVisible());
    assert.match(await text('#replay-view'), /turns/);
    assert.ok(await page.locator('input[name=replay-side][value="0"]').isChecked(), 'from your side');

    // 8. Rematch, on a phone: nothing off the side, a resignation that asks first, and counts.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-tab=play]');
    await page.click('#pl-again');
    await bring();
    await sideways('team preview on a phone');
    await page.click('#pl-bring-go');
    await page.waitForSelector('.pl-move');
    await sideways('the battle on a phone');
    await shot('phone');
    await page.click('#pl-resign');
    await page.click('#pl-no');
    await page.waitForSelector('.pl-move');
    await page.click('#pl-resign');
    await page.click('#pl-yes');
    await page.waitForSelector('.pl-end');
    assert.match(await text('.pl-end'), /0 won, 1 lost/, 'resigning is a loss');
    await page.click('#pl-new');
    await page.waitForSelector('#pl-go');
    await sideways('the gallery on a phone');
    await page.setViewportSize({ width: 1360, height: 900 });

    // 9. A few turns against an engine, if this build has any.
    const engines = await page.evaluate(() => fetch('engines/index.json').then(r => (r.status === 200 ? r.json() : [])).catch(() => []));
    const ids = engines.map(e => e.id), engine = await page.evaluate(ids => [...document.querySelectorAll('.pl-versions [data-bot]')].find(b => ids.includes(b.dataset.bot))?.dataset.bot, ids);
    if (!engine) console.log('  no engine versions in this build');
    else {
      await page.click(`.pl-versions [data-bot="${engine}"]`);
      await page.click('#pl-go');
      await page.waitForSelector('[data-bring]', { timeout: 90000 });
      await bring();
      await page.keyboard.press('Enter');
      await page.waitForSelector('.pl-move', { timeout: 90000 });
      // A hint is a play you can make, and the game no longer counts.
      if (await page.locator('#pl-hint:visible').count()) {
        await page.click('#pl-hint');
        await page.waitForFunction(() => /would play|no hint/.test(document.querySelector('#pl-tip').textContent), null, { timeout: 60000 });
        assert.match(await text('#pl-tip'), /Dragonite would play .+\. It gives you \d+%/);
        console.log('  hint:', await text('#pl-tip'));
        if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'play-hint.png') });
      }
      await nextTurn(); await nextTurn();
      const replies = await page.evaluate(() => JSON.parse(localStorage.getItem('vgc.play.game'))?.record.choices.length);
      assert.ok(replies === undefined || replies >= 3, 'the engine answered');
      console.log(`  ${engine}: ${replies ?? 'all'} decisions`);
      await page.click('#pl-leave');
      assert.match(await text('.pl-resume'), /is waiting/, 'the game waits');
    }
    assert.deepEqual(errors, [], 'no page errors');
    console.log('Play page: all good');
  } catch (e) {
    console.error(e, errors);
    await browser?.contexts()[0]?.pages()[0]?.screenshot({ path: path.join(SHOTS || require('node:os').tmpdir(), 'play-failed.png') }).catch(() => {});
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
    setTimeout(() => process.exit(), 200);
  }
})();
