// Browser test of the Engine menu: Dragonite unless somebody chooses Salamence, which gives way to Dragonite if it
// can't be loaded. Compare engines lists all three. With --site <dir>: the static web build.
// Skips without Playwright.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Salamence browser test skipped: Playwright is not installed.'); process.exit(0); }
const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const { base, start, ready, think } = require('./serve.cjs');

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 }, serviceWorkers: 'block' }), page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    const warned = []; page.on('console', m => { if (['warning', 'error'].includes(m.type())) warned.push(m.text()); });
    const loaded = []; page.on('request', r => { if (/vgc\.wasm|worker\.js/.test(r.url())) loaded.push(new URL(r.url()).pathname); });
    const teams = async () => {
      await page.goto(base + '/');
      await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
      await page.selectOption('#format', 'gen9championsvgc2026regmc');
      await page.click('text=Battle Assistant'); await page.waitForSelector('#engine-field:not(.hidden)');
      await page.fill('#my-paste', fixture('team-mine.txt')); await page.dispatchEvent('#my-paste', 'input');
      await page.fill('#opp-paste', fixture('team-opp.txt')); await page.dispatchEvent('#opp-paste', 'input');
      await page.waitForSelector('#my-team .mon-chip'); await page.waitForSelector('#opp-team .mon-chip');
      await page.evaluate(() => { const m = S.my.team.map(s => s.species), o = S.opp.team.map(s => s.species); startBoard({ lead: m.slice(0, 2), back: m.slice(2, 4) }, { lead: o.slice(0, 2) }); });
      await think(page, 1.5);
    };
    /** Best move's card once it has ended: who answered, what it says. */
    const best = async () => {
      await page.click('#best-move');
      await page.waitForFunction(() => document.querySelector('#move-results .thinking [role=status]')?.textContent, null, { timeout: 60000 });
      return { who: await page.locator('#move-results h2 .tag').innerText(), text: await page.locator('#move-results .answer').innerText() };
    };

    await teams();
    assert.equal(await page.locator('#engine').inputValue(), 'rust', 'until somebody chooses');
    let r = await best();
    assert.equal(r.who, 'Stockvish Dragonite'); assert.ok(!loaded.some(u => u.includes('/salamence/')), 'nothing of Salamence is loaded unasked');
    await page.selectOption('#engine', 'salamence'); r = await best();
    assert.equal(r.who, 'Stockvish Salamence', `${warned.join('; ') || 'no warning'}\n${r.text}`); assert.match(r.text, /From Stockvish Salamence \(Rust/);
    assert.ok(!/move \d/.test(await page.locator('#move-results .recommend').innerText()));
    assert.ok(await page.locator('#move-results h3:has-text("Opponent") + table tr').count() > 1, 'the likely plays beside it');
    assert.ok(loaded.some(u => u.endsWith('/salamence/vgc.wasm')));
    if (process.argv.includes('--shot')) await page.locator('#move-results').screenshot({ path: 'scratch/salamence.png' });
    const say = r.text.match(/([\d,]+) simulations/)[1];
    await page.evaluate(() => { document.querySelector('#move-results').innerHTML = ''; });

    // All three side by side.
    await page.click('#compare-engines');
    await page.waitForSelector('#move-results h2:has-text("Engines compared")', { timeout: 120000 });
    assert.deepEqual((await page.locator('#move-results h3').allInnerTexts()).map(t => /^(Stockvish \w+|Built-in search)/.exec(t)[1]), ['Stockvish Dragonite', 'Stockvish Salamence', 'Built-in search']);
    const verdict = await page.locator('#move-results .recommend').innerText(); assert.match(verdict, /pick/);
    if (process.argv.includes('--shot')) await page.locator('#move-results').screenshot({ path: 'scratch/compare.png' });
    await page.setViewportSize({ width: 390, height: 800 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling on a phone');
    if (process.argv.includes('--shot')) await page.locator('#move-results').screenshot({ path: 'scratch/compare-phone.png' });
    await page.setViewportSize({ width: 1400, height: 1000 });

    // Closed sheets: it answers each guess at their team as if it were open, or once where there are no teams to guess from.
    const closed = format => page.evaluate(async format => { const pos = await api('/api/engine-position', { board: { ...engineBoard(), formatId: format, sheets: 'closed' } }), gave = []; for await (const l of looksAt(pos, null, () => 0, { id: 'salamence' })) gave.push(l.at(-1).r.model); return gave; }, format);
    assert.deepEqual(await closed('gen9championsvgc2026regmd'), Array(4).fill('salamence'));
    assert.deepEqual(await closed('gen9championsvgc2026regmc'), ['salamence']);
    // Salamence can't be loaded: Dragonite answers, and the card says why.
    await page.route('**/salamence/*', x => x.abort());
    await teams(); assert.equal(await page.locator('#engine').inputValue(), 'salamence', 'the choice is remembered'); r = await best();
    assert.equal(r.who, 'Stockvish Dragonite'); assert.match(r.text, /Salamence couldn’t be loaded/); assert.ok(warned.some(w => /^Salamence gave way to Dragonite: ./.test(w)), 'and the reason is kept');
    // A build without it offers no such choice, whatever was chosen before.
    await page.route('**/engine/features.json', x => x.fulfill({ json: { ops: ['best', 'plays', 'policy'] } }));
    await teams();
    assert.deepEqual(await page.$$eval('#engine option', l => l.map(o => o.value)), ['rust', 'ts']); assert.equal(await page.locator('#engine').inputValue(), 'rust');
    assert.deepEqual(errors, []);
    console.log(`Salamence browser test passed: ${say} simulations. ${verdict.replace(/\s+/g, ' ')}`);
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
