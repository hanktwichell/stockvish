// The Meta tab in a browser: npm run test:meta (or with --site <dir>, the static build).
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Meta test skipped: Playwright is not installed.'); process.exit(0); }
const { base, SITE, start, ready } = require('./serve.cjs');
const shot = process.env.META_SHOTS;

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, colorScheme: process.env.DARK ? 'dark' : 'light' });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + (SITE ? '/' : ''));
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.selectOption('#quality', 'fast');
    await page.click('[data-tab=meta]');
    await page.waitForSelector('#meta-next tr:nth-child(5)');
    assert.equal(await page.locator('#meta-next .fore-table tr').count(), 21);
    await page.click('#meta-all'); assert.ok(await page.locator('#meta-next .fore-table tr').count() > 40); await page.click('#meta-all');
    // The Victory Road switches change the forecast, and back again.
    const teams = () => page.locator('#meta-bring .team-strip').allTextContents(), first = await teams();
    const table = () => page.textContent('#meta-next .fore-table'), plain = await table();
    const on = q => page.getAttribute(q, 'aria-pressed');
    assert.equal(await on('[data-vr-teams=day2]'), 'true'); assert.equal(await on('[data-vr-weight="3"]'), 'true'); assert.match(plain, /Victory Road Day 2/);
    await page.click('[data-vr-weight="6"]'); assert.notEqual(await table(), plain);
    assert.equal(await page.getAttribute('[data-vr-weight="6"]', 'aria-pressed'), 'true');
    if (shot) await page.locator('#meta-next').screenshot({ path: `${shot}-day2.png` });
    await page.click('[data-vr-teams=off]'); assert.notDeepEqual(await teams(), first); assert.ok(first.length >= 6); assert.ok(await page.isDisabled('[data-vr-weight="1"]')); assert.match(await page.textContent('#vr-record'), /leaving Victory Road out had 89\.3%/);
    await page.click('[data-vr-teams=all]'); assert.doesNotMatch(await table(), /Day 2/);
    await page.click('[data-vr-teams=day2]'); await page.click('[data-vr-weight="3"]'); assert.equal(await table(), plain); assert.deepEqual(await teams(), first);
    assert.ok(await page.locator('#meta-bring .team-card').count() >= 6);
    // Every major is in the table; picking one tells its story.
    assert.equal(await page.locator('[data-event]').count(), 16);
    await page.click('[data-event="6"]');
    assert.match(await page.textContent('#meta-event'), /Frankfurt.*Won by.*Did well.*Changed since Baltimore.*team slots right/s);
    await page.click('[data-event="0"]');
    assert.match(await page.textContent('#meta-event'), /Indianapolis.*first major of Reg M-A/s);
    assert.match(await page.textContent('#meta-test'), /88\.6%/);
    if (shot) {
      await page.click('[data-event="11"]');
      await page.screenshot({ path: `${shot}-desk.png`, fullPage: true });
      await page.setViewportSize({ width: 400, height: 860 }); await page.screenshot({ path: `${shot}-phone.png`, fullPage: true });
    }
    for (const width of [400, 1400]) {
      await page.setViewportSize({ width, height: 900 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `the page scrolls sideways at ${width}`);
    }
    // The opening book prepares for the field of the switches, and an old one says what it was made for.
    await page.selectOption('#format', 'gen9championsvgc2026regmd');
    await page.waitForFunction(() => S.curated?.field?.views);
    const book = async (teams, weight) => { await page.click('[data-tab=meta]'); await page.click(`[data-vr-teams=${teams}]`); if (weight) await page.click(`[data-vr-weight="${weight}"]`);
      return page.evaluate(() => { const f = Coach.drawn(S.curated.field); return { setting: f.setting, all: f.teams.length, teams: Coach.field({ field: f }).map(t => t.species.join()) }; }); };
    const two = await book('day2', 3), none = await book('off'), six = await book('all', 6);
    for (const b of [two, none, six]) { assert.equal(b.teams.length, 8); assert.ok(b.all >= 80); }
    assert.deepEqual(six.setting, { teams: 'all', weight: 6 }); assert.notDeepEqual(two.teams, none.teams); assert.notDeepEqual(two.teams, six.teams);
    await page.evaluate(() => { S.my.team = [{ species: 'Garchomp', item: '', moves: [] }]; localStorage.setItem('vgc.book', JSON.stringify({ key: `${S.format}|Garchomp@:`, at: 1, setting: { teams: 'day2', weight: 3 }, note: 'Teams', rows: [{ species: ['Garchomp'], name: 'x', paste: '', lead: ['a', 'b'], back: ['c', 'd'], win: 50, margin: 5, first: { lead: ['a', 'b'], share: 50 }, weak: null, several: false }] })); });
    await page.click('[data-tab=coach]');
    assert.match(await page.textContent('#coach-field'), /Atlanta, Victory Road all teams ×6/);
    assert.match(await page.textContent('#book-old'), /made for another field, Victory Road Day 2 only ×3.*now, Victory Road all teams ×6/);
    if (shot) await page.screenshot({ path: `${shot}-book.png`, fullPage: true });
    await book('day2', 3); await page.click('[data-tab=coach]'); assert.equal(await page.locator('#book-old').count(), 0); assert.equal(await page.locator('.opening').count(), 1);
    await page.click('[data-tab=meta]');
    // A pick goes to the finder's test, in the forecast's regulation, against the forecast's field.
    await page.click('[data-vr-teams=all]'); await page.click('[data-vr-weight="6"]');
    await page.click('[data-meta-test="0"]');
    await page.waitForSelector('#finder-results .test-team', { timeout: 120000 });
    assert.equal(await page.inputValue('#format'), 'gen9championsvgc2026regmd');
    assert.match(await page.textContent('#finder-results h2'), /field forecast for Atlanta, Victory Road all teams ×6/);
    assert.match(await page.textContent('#against option[value=field]'), /Victory Road all teams ×6/);
    assert.match(await page.textContent('#against'), /real teams.*recent top cuts/s);
    if (shot) await page.screenshot({ path: `${shot}-finder.png` });
    assert.deepEqual(errors, []);
    console.log('Meta tab passed' + (SITE ? ' (static build)' : ''));
  } catch (e) { console.error(e, errors); process.exitCode = 1; } finally { await browser?.close(); server?.kill?.(); process.exit(); }
})();
