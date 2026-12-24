// Browser test of Revival Blessing on the analysis board: whom to bring back, and that it's gone afterwards.
// With --site <dir> it tests the static web build. Skips without Playwright.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Revival Blessing browser test skipped: Playwright is not installed.'); process.exit(0); }
const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const { base, start, ready } = require('./serve.cjs');

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.selectOption('#quality', 'fast');
    await page.click('text=Battle Assistant');
    await page.fill('#my-paste', fixture('team-revive.txt')); await page.dispatchEvent('#my-paste', 'input');
    await page.fill('#opp-paste', fixture('team-opp.txt')); await page.dispatchEvent('#opp-paste', 'input');
    await page.waitForSelector('#my-team .mon-chip'); await page.waitForSelector('#opp-team .mon-chip');
    // Pawmot alone with a full bench of fallen teammates: the case Showdown still asks about.
    await page.evaluate(() => {
      const o = S.opp.team.map(s => s.species);
      startBoard({ lead: ['Pawmot', 'Garchomp'], back: ['Incineroar', 'Kingambit'] }, { lead: [o[0], o[1]] });
      Object.assign(S.board, { turn: 5, leadTurn: false });
      for (const m of S.board.mine.mons) if (m.species !== 'Pawmot') Object.assign(m, { fainted: true, hp: 0 });
      renderBoard();
    });
    const pick = async (sel, re) => page.selectOption(sel, await page.$$eval(`${sel} option`, (l, s) => l.find(o => new RegExp(s).test(o.textContent)).value, re));
    await page.click('#play-turn'); await page.waitForSelector('#play-go');
    await pick('#play-mine', 'Revival Blessing'); await pick('#play-opp', 'Protect.*Throat Chop → Pawmot');
    await page.click('#play-go');
    await page.waitForSelector('#play-switch, #play-next, #play-out .error', { timeout: 60000 });
    if (process.env.SHOW) console.log(await page.locator('#play-panel').innerText());
    const ask = page.locator('#play-out .notice').first(), text = (await ask.innerText()).replace(/\s+/g, ' ');
    assert.match(text, /^Revival Blessing: You bring back/, text);
    assert.deepEqual((await page.$$eval('[data-switch=mine] option', l => l.map(o => o.textContent))).sort(), ['Pawmot revives Garchomp', 'Pawmot revives Incineroar', 'Pawmot revives Kingambit']);
    await pick('[data-switch=mine]', 'Kingambit');
    if (process.argv.includes('--shot')) await page.locator('#board-card').screenshot({ path: 'scratch/revive.png' });
    await page.click('#play-switch');
    for (let i = 0; i < 4; i++) {
      await page.waitForFunction(() => document.querySelector('#play-next, #play-out .error, #play-switch:not([data-old])'), null, { timeout: 60000 });
      if (await page.locator('#play-next').count() || !(await page.locator('#play-switch').count())) break;
      await page.click('#play-switch'); await page.waitForTimeout(300);
    }
    await page.waitForSelector('#play-next', { timeout: 60000 });
    assert.match(await page.locator('#play-panel .play-log').innerText(), /Your Kingambit was revived with 50%/);
    const now = await page.evaluate(() => S.board.mine.mons.map(m => [m.species, m.fainted, m.revivalUsed]));
    assert.deepEqual(now.find(m => m[0] === 'Pawmot').slice(1), [now.find(m => m[0] === 'Pawmot')[1], true]);
    assert.equal(now.find(m => m[0] === 'Kingambit')[1], false);
    assert.equal(await page.locator('.mon[data-side=mine] [data-k=revivalUsed]').count(), 1, 'one box, on Pawmot');
    assert.equal(await page.locator('.mon[data-side=opp] [data-k=revivalUsed]').count(), 0);

    if (process.env.SHOW) console.log(await page.locator('#play-panel').innerText());
    // Used up: neither the list of plays nor the engine has it; untick the box and both do.
    const offered = async () => { await page.click('#play-turn'); await page.waitForSelector('#play-go'); return (await page.$$eval('#play-mine option', l => l.map(o => o.textContent))).some(t => /Revival Blessing/.test(t)); };
    await page.evaluate(() => { const [p, g] = S.board.mine.mons; Object.assign(p, { fainted: false, hp: 100, slot: 0 }); for (const m of S.board.mine.mons) if (m !== p) Object.assign(m, { fainted: m !== g, hp: m === g ? 50 : 0, slot: m === g ? 1 : null }); renderBoard(); });
    assert.equal(await offered(), false);
    await page.click('#best-move');
    await page.waitForSelector('#move-results .card, #move-results .error', { timeout: 60000 }).catch(async e => { console.log(await page.locator('#board-card').innerText()); console.log(await page.locator('#move-results').innerText()); throw e; });
    assert.ok(!/Revival Blessing/.test((await page.locator('#move-results').innerText())), 'the engine leaves a spent move alone');
    await page.evaluate(() => { S.board.mine.mons[0].revivalUsed = false; renderBoard(); });
    assert.equal(await offered(), true);
    assert.deepEqual(errors, []);
    console.log('Revival Blessing browser test passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
