// Browser test of the thinking-time slider and of Best move while it thinks: an early answer, updates, Stop.
// With --site <dir> it tests the static web build. Skips without Playwright.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Thinking time test skipped: Playwright is not installed.'); process.exit(0); }
const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const { base, start, ready, think } = require('./serve.cjs');

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const context = await browser.newContext({ viewport: { width: 1400, height: 1000 } }), page = await context.newPage();
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });
    const open = async () => { await page.goto(base + '/'); await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 }); };
    const out = () => page.locator('#think-out').innerText();

    // In the Battle Assistant only; the finder has its own depth.
    await open();
    assert.equal(await page.locator('#think-field').isVisible(), false);
    assert.equal(await page.locator('#tab-finder #quality').isVisible(), true);
    // Whoever had picked Deep before starts there; what they choose stays.
    await page.evaluate(() => localStorage.setItem('vgc.quality', 'deep'));
    await open(); await page.click('text=Battle Assistant');
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.waitForSelector('#engine-field:not(.hidden)');
    assert.equal(await out(), '10 s');
    await page.focus('#think'); await page.keyboard.press('ArrowRight');
    assert.equal(await out(), '15 s'); assert.equal(await page.getAttribute('#think', 'aria-valuetext'), '15 seconds');
    await page.keyboard.press('Home'); assert.equal(await out(), '1 s'); assert.equal(await page.getAttribute('#think', 'aria-valuetext'), '1 second');
    await page.keyboard.press('End'); assert.equal(await out(), '30 s');
    await open(); await page.click('text=Battle Assistant');
    await page.waitForSelector('#engine-field:not(.hidden)');
    assert.equal(await out(), '30 s', 'remembered');
    await page.selectOption('#engine', 'ts'); assert.equal(await out(), 'Deep', 'the built-in search has depths, not seconds');
    await page.selectOption('#engine', 'rust');

    await page.fill('#my-paste', fixture('team-mine.txt')); await page.dispatchEvent('#my-paste', 'input');
    await page.fill('#opp-paste', fixture('team-opp.txt')); await page.dispatchEvent('#opp-paste', 'input');
    await page.waitForSelector('#my-team .mon-chip'); await page.waitForSelector('#opp-team .mon-chip');
    const board = () => page.evaluate(() => { const m = S.my.team.map(s => s.species), o = S.opp.team.map(s => s.species); startBoard({ lead: m.slice(0, 2), back: m.slice(2, 4) }, { lead: o.slice(0, 2) }); });
    const status = page.locator('#move-results .thinking [role=status]');
    const ended = async () => { await page.waitForFunction(() => document.querySelector('#move-results .thinking [role=status]')?.textContent, null, { timeout: 60000 }); return status.innerText(); };
    const sims = async () => Number(/([\d,]+) simulations/.exec(await page.locator('#move-results .answer').innerText())[1].replace(/,/g, ''));
    const ask = async () => { const t = Date.now(); await page.click('#best-move'); await page.waitForSelector('#move-results .thinking button:visible', { timeout: 60000 }); return Date.now() - t; };

    /** It ended by itself, long before the slider's far end. A busy machine stretches the look it was at. */
    const soon = async () => { const t = await ended(), s = Number(/^Thought for ([\d.]+) s\.$/.exec(t)?.[1]); assert.ok(s < 12, t); };

    // An answer early, then better and better ones until the time is up.
    await board(); await think(page, 6);
    // Every look needs its own seed: with one seed they would repeat each other, and averaging them would do nothing.
    await page.evaluate(() => { const real = askRust; window.asked = []; askRust = (m, slot) => { if (m.op === 'best') asked.push(m); return real(m, slot); }; });
    const early = await ask(), few = await sims(), t0 = Date.now();
    assert.ok(await page.locator('#move-results .recommend').innerText());
    assert.match(await page.locator('#move-results .clock').innerText(), /^Thinking: [\d.]+ of 6 s$/);
    if (process.argv.includes('--shot')) { await page.waitForTimeout(2500); await page.screenshot({ path: 'scratch/think.png' }); }
    const done = await ended(), took = Number(/^Thought for ([\d.]+) s\.$/.exec(done)[1]);
    assert.ok(took > 5 && took < 9, done);
    assert.ok(await sims() > few * 1.5, 'later looks add to the first');
    const seeds = await page.evaluate(() => asked.map(m => m.seed));
    assert.ok(seeds.length >= 2 && new Set(seeds).size === seeds.length, `seeds ${seeds}`);
    assert.equal(await page.locator('#move-results .thinking button').isVisible(), false);
    console.log(`  first answer after ${(early / 1000).toFixed(1)} s, ${few.toLocaleString('en')} simulations; ${done} ${(await sims()).toLocaleString('en')} simulations`);

    // Stop keeps what it has.
    await think(page, 30); await ask(); await page.waitForTimeout(700);
    await page.click('#move-results .thinking button');
    assert.match(await ended(), /^Stopped after [\d.]+ s\.$/);
    assert.ok(await page.locator('#move-results .recommend').innerText());
    // The slider counts while it thinks.
    await ask(); await think(page, 1); await soon();
    // A board that changes ends the search: its answer was for the old one.
    await think(page, 30); await ask();
    await page.evaluate(() => { S.board.mine.mons.find(m => m.slot === 0).hp = 40; renderBoard(); });
    assert.match(await ended(), /^Stopped after [\d.]+ s: the board changed\.$/);
    // Asking again starts over, and the first question doesn't come back.
    await ask(); await think(page, 1.5); await page.click('#best-move'); await page.waitForSelector('#move-results .card', { state: 'detached' }).catch(() => {});
    await soon();
    assert.equal(await page.locator('#move-results .card').count(), 1);

    // Closed sheets: the looks take turns at several guesses at their team.
    await page.selectOption('#format', 'gen9championsvgc2026regmd');
    await page.check('input[name=sheets][value=closed]');
    const six = ['Charizard', 'Incineroar', 'Basculegion', 'Whimsicott', 'Farigiraf', 'Gholdengo'];
    for (let i = 0; i < 6; i++) { await page.locator('#opp-species input').nth(i).fill(six[i]); await page.locator('#opp-species input').nth(i).dispatchEvent('change'); }
    await page.waitForFunction(() => S.opp.team?.length === 6 || S.opp.species.filter(Boolean).length === 6);
    await page.waitForTimeout(500);
    await board(); await think(page, 3); await ask();
    assert.match(await page.locator('#move-results .answer').innerText(), /the average over [123] of 4 guesses/, 'shown after the first guess');
    await soon();
    assert.match(await page.locator('#move-results .answer').innerText(), /the average over 4 guesses/, 'every guess gets its turn');

    // A phone: the slider fits.
    await page.setViewportSize({ width: 390, height: 800 });
    await page.evaluate(() => scrollTo(0, 0));
    const box = await page.locator('#think').boundingBox();
    assert.ok(box.width > 120 && box.x >= 0 && box.x + box.width <= 390, JSON.stringify(box));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'no sideways scrolling');
    if (process.argv.includes('--shot')) await page.screenshot({ path: 'scratch/think-phone.png' });
    assert.deepEqual(errors, []);
    console.log('Thinking time test passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
