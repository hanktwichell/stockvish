// Browser test of a whole best-of-three from one link: the games come up next to the one opened, switch, and go to the
// notes together. Showdown's replay site is played by stub-replays.mjs. With --site <dir> it tests the static web build.
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Match browser test skipped: Playwright is not installed.'); process.exit(0); }
const { base, start, ready, think } = require('./serve.cjs');

(async () => {
  const { answer, gameLog, IDS, MATCH } = await import('./stub-replays.mjs');
  const server = start({ replays: true }), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    await context.route('https://replay.pokemonshowdown.com/**', r => { const a = answer(r.request().url()); return r.fulfill({ ...a, headers: { 'access-control-allow-origin': '*' } }); });
    const page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0);
    await page.selectOption('#format', 'gen9championsvgc2026regmd');
    await think(page, 1);
    await page.click('text=Battle Assistant');
    await page.locator('details:has(#replay-source) > summary').first().click();
    const load = async text => { await page.fill('#replay-source', text); await page.click('#replay-load'); await page.waitForSelector('#replay-note'); };
    const tabs = () => page.locator('[data-match-game]').allInnerTexts();
    const line = async () => (await page.locator('.match-bar').innerText()).replace(/\s+/g, ' ');

    // The link of game 2: it opens, and its match with it.
    await load(`https://replay.pokemonshowdown.com/${IDS[1]}`);
    await page.waitForSelector('[data-match-game]');
    await page.click('input[name=replay-side][value="0"]');
    assert.deepEqual(await tabs(), ['Game 1: won', 'Game 2: lost', 'Game 3: won']);
    assert.match(await line(), /Best of 3 · Alice 2–1 Bob/);
    assert.equal(await page.locator('[data-match-game][aria-pressed=true]').innerText(), 'Game 2: lost');
    assert.equal(await page.evaluate(() => S.replay.id), IDS[1]);
    // From the other side, and to another game and back: the side stays, the review follows the game on the page.
    await page.click('input[name=replay-side][value="1"]');
    assert.deepEqual(await tabs(), ['Game 1: lost', 'Game 2: won', 'Game 3: lost']);
    await page.click('[data-match-game="2"]');
    assert.deepEqual(await page.evaluate(() => [S.replay.id, S.replay.source, S.replaySide]), [IDS[2], IDS[2], 1]);
    await page.click('input[name=replay-side][value="0"]');
    if (process.argv.includes('--shot')) await page.locator('#import-card').screenshot({ path: 'scratch/match-bar.png' });
    // All of it to the notes in one press.
    await page.click('#match-note');
    await page.waitForSelector('#match-logged [data-next-game]');
    assert.match(await page.locator('#match-logged').innerText(), /you won 2–1.*Next set/s);
    const kept = () => page.evaluate(() => [Object.values(JSON.parse(localStorage.getItem('vgc.oppNotes'))).flatMap(n => (n.games || []).map(g => g.result)).join(''), JSON.parse(localStorage.getItem('vgc.oppSeen')).map(g => g.side).join('')]);
    assert.deepEqual(await kept(), ['WLW', '000']);
    // Pressed again after a look at another game, nothing is there twice.
    await page.click('[data-match-game="0"]');
    await page.click('#match-note');
    assert.deepEqual(await kept(), ['WLW', '000']);
    await page.click('#match-logged [data-next-game]');
    await page.waitForSelector('#opp-points .points-table');
    assert.match(await page.locator('#opp-points').innerText(), /in 3 games of this set/);

    // A guided review of all the games: the costliest turns first, each on its own game's board.
    await page.click('[data-tab=battle]');
    await load(`https://replay.pokemonshowdown.com/${IDS[1]}`);
    await page.waitForSelector('#match-guided');
    await page.click('input[name=replay-side][value="0"]');
    assert.equal(await page.innerText('#match-guided'), 'Guided review of all 3 games');
    await page.click('#match-guided');
    await page.waitForSelector('#review-box .guided', { timeout: 300000 });
    const asked = [];
    while (await page.locator('#review-box [data-stop]').count()) {
      const [, game, turn] = /Game (\d), turn (\d+): what would you play/.exec(await page.innerText('#stop h3'));
      assert.deepEqual(await page.evaluate(() => [S.replay.id, S.replaySide, S.replayTurn, S.board.turn]), [IDS[game - 1], 0, Number(turn), Number(turn)]);
      await page.locator('#review-box [data-stop]').first().click();
      asked.push({ game, turn });
      await page.click('#review-box [data-next]');
      await page.waitForFunction(() => !document.querySelector('#review-box .stop-reveal table'));
    }
    assert.ok(asked.length <= 5);
    assert.match(await page.innerText('#review-box h3'), asked.length ? /better play on \d of \d/ : /No clear mistakes in this match/);
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('vgc.coachLog')));
    assert.deepEqual(log.map(g => [g.key, g.won]), IDS.map((id, i) => [`${id}:0`, i !== 1]), 'each game counts by itself');
    assert.equal(log.flatMap(g => g.slips).length, asked.length);
    const cost = asked.map(a => log[a.game - 1].slips.find(s => s.turn === Number(a.turn)).cost);
    assert.deepEqual(cost, [...cost].sort((a, b) => b - a), 'the costliest first');
    if (process.argv.includes('--shot')) await page.locator('#import-card').screenshot({ path: 'scratch/match-guided.png' });
    await page.click('#review-box [data-full="2"]');
    await page.waitForSelector('#review-box [data-full-review] table');
    assert.equal(await page.evaluate(() => S.replay.id), IDS[2]);
    console.log(`  guided review of a match: ${asked.length} turns`);

    // The match's own link opens game 1. A log of a game brings the others too.
    await load(`https://play.pokemonshowdown.com/${MATCH}`);
    await page.waitForSelector('[data-match-game]');
    assert.equal(await page.evaluate(() => S.replay.id), IDS[0]);
    await load(gameLog(1, 'Bob'));
    await page.waitForSelector('[data-match-game]');
    assert.equal(await page.locator('[data-match-game][aria-pressed=true]').innerText(), 'Game 2: lost');
    // Links together; a game that's in no match has no bar; and one that isn't there says so.
    await load(`${IDS[2]}\n${IDS[0]}`);
    await page.waitForSelector('[data-match-game]');
    assert.equal((await tabs()).length, 3);
    await load(gameLog(1, 'Bob').replace(/\n\|uhtml\|bestof.*/, ''));
    assert.equal(await page.locator('#match-box').innerText(), '');
    await page.fill('#replay-source', 'gen9championsvgc2026regmd-1'); await page.click('#replay-load');
    await page.waitForSelector('#replay-view .error');
    assert.match(await page.locator('#replay-view .error').innerText(), /no replay gen9championsvgc2026regmd-1/);

    await load(IDS[0]);
    await page.waitForSelector('[data-match-game]');
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits a phone');
    if (process.argv.includes('--shot')) await page.locator('#import-card').screenshot({ path: 'scratch/match-phone.png' });
    assert.deepEqual(errors, []);
    console.log('Match browser test passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
