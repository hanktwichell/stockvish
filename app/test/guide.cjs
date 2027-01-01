// Browser test of "How to play this team". With --site <dir> it tests the static web build; --shots <dir> keeps pictures.
const assert = require('node:assert/strict');
const path = require('node:path');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Guide browser test skipped: Playwright is not installed.'); process.exit(0); }
const { base, start, ready } = require('./serve.cjs');
const meta = require('../src/data/guide/meta.json');
const at = process.argv.indexOf('--shots'), shots = at > 0 ? process.argv[at + 1] : null;

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    page.setDefaultTimeout(20000);
    page.on('pageerror', e => errors.push(e.message));
    const shot = async n => { if (shots) await page.screenshot({ path: path.join(shots, `guide-${n}.png`), fullPage: true }); };
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0);
    await page.selectOption('#format', 'gen9championsvgc2026regmd');

    // No team yet: it says what to do.
    await page.click('.tab[data-tab=coach]');
    await page.click('#coach-guide');
    await page.click('#guide-paste');
    await page.fill('#my-paste', meta.teams[0].paste);
    await page.waitForFunction(() => S.my.team.length === 6);

    await page.click('#my-guide');
    await page.waitForSelector('.guide-mons');
    assert.equal(await page.locator('.guide-mons details').count(), 6);
    assert.equal(await page.locator('.guide-speeds tr').count(), 7);
    assert.match(await page.locator('#guide').innerText(), /Knocks out in one hit/);
    await shot('text');

    // Leads: two teams, stop, and the words follow.
    await page.waitForFunction(() => (S.rustOps || []).includes('policy'), null, { timeout: 30000 });
    if (await page.locator('#guide-find').isDisabled()) await page.evaluate(() => Guide.open());
    await page.click('.guide-mons details:nth-child(4) summary');
    await page.click('#guide-find');
    await page.waitForFunction(() => document.querySelectorAll('.guide-matchups .opening').length >= 2, null, { timeout: 120000 });
    await page.click('#guide-stop');
    const n = await page.locator('.guide-matchups .opening').count(), text = await page.locator('.guide-leads').innerText();
    assert.match(text, /About \d+% over the \d+ of 16 teams/);
    assert.match(text, /Lead .+ \+ .+, with .+ behind/);
    assert.equal(await page.locator('.guide-mons details:nth-child(4)[open]').count(), 1, 'what was open stays open');
    assert.doesNotMatch(text, /-Eternal|\d\.\d%/, 'plain names and whole numbers');
    await shot('leads');
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('#guide-stop').count(), 0, 'it stays stopped');

    // Kept over a reload.
    await page.reload();
    await page.waitForFunction(() => S.my.team.length === 6);
    await page.click('.tab[data-tab=battle]');
    await page.click('#my-guide');
    await page.waitForSelector('.guide-matchups .opening');
    assert.ok(await page.locator('.guide-matchups .opening').count() >= n);

    // On a phone nothing sticks out.
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth) <= 390, 'too wide on a phone');
    await shot('phone');
    await page.setViewportSize({ width: 1400, height: 1000 });

    // Study a matchup, then another team: the old guide doesn't come back.
    await page.click('[data-guide-study]');
    await page.waitForFunction(() => S.opp.team.length === 6);
    await page.fill('#my-paste', meta.teams[1].paste);
    await page.waitForFunction(() => S.my.team.some(t => t.species === 'Salamence'));
    await page.click('.tab[data-tab=coach]');
    assert.ok(await page.locator('#coach-home').isVisible());
    await page.click('#coach-guide');
    await page.waitForSelector('.guide-mons');
    assert.match(await page.locator('#guide').innerText(), /Mega Salamence/);
    assert.equal(await page.locator('.guide-matchups').count(), 0);
    await page.click('#guide-back');
    assert.ok(await page.locator('#coach-home').isVisible());
    assert.deepEqual(errors, []);
    console.log(`guide in the browser: ok (${n} leads found)`);
  } finally { await browser?.close(); server.kill(); }
})().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
