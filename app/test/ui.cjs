// Browser test of the main flows: npm run test:ui
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium); skips if missing.
// Starts its own server on a spare port and uses fixtures, so it needs no network once usage stats are cached.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('UI test skipped: Playwright is not installed.'); process.exit(0); }

const root = path.join(__dirname, '..');
const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const PORT = 3400 + Math.floor(Math.random() * 400);
const base = `http://127.0.0.1:${PORT}`;

async function waitForServer() {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(`${base}/api/formats`)).ok) return; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('server did not start');
}

(async () => {
  const server = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], { cwd: root, env: { ...process.env, PORT: String(PORT), NO_OPEN: '1' }, stdio: 'ignore' });
  const errors = [];
  let browser;
  try {
    await waitForServer();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });
    await page.goto(base);
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.selectOption('#quality', 'fast');

    // 1. Open sheets: teams → preview → board → damage panel → effects → best move.
    await page.click('text=Battle Assistant');
    await page.fill('#my-paste', fixture('team-mine.txt')); await page.dispatchEvent('#my-paste', 'input');
    await page.fill('#opp-paste', fixture('team-opp.txt')); await page.dispatchEvent('#opp-paste', 'input');
    await page.waitForSelector('#my-team .mon-chip');
    await page.waitForSelector('#opp-team .mon-chip');
    await page.click('#analyse-preview');
    await page.waitForSelector('#preview-results .card', { timeout: 240000 });
    await page.click('[data-lead="0"]');
    await page.waitForSelector('#board-report .report-grid', { timeout: 30000 });
    assert.ok((await page.locator('#board-report .calc-block').count()) >= 4, 'damage panel shows matchups');
    assert.match(await page.locator('#board-report').innerText(), /Switch-ins/, 'damage panel shows switch-ins');
    const card = page.locator('#board .side.me .actives .mon').first();
    const who = (await card.locator('.name').innerText()).trim();
    await card.locator('details.fx summary').click();
    const sel = card.locator('select[data-fx=encoreMove]');
    const encored = await sel.locator('option').last().innerText();
    await sel.selectOption({ label: encored });
    await page.click('#next-turn');
    await page.click('#best-move');
    await page.waitForSelector('#move-results .card', { timeout: 240000 });
    const rec = (await page.locator('#move-results .recommend').innerText()).split('\n');
    const mine = rec.find(l => l.startsWith(who.split('-')[0]));
    console.log(`  open sheets: ${rec.join(' / ')} (${who} Encored into ${encored})`);
    assert.ok(mine && (mine.includes(encored) || mine.includes('switch')), `Encore restricts ${who}: ${mine}`);

    // 2. Replay import from a raw log → turn 9 → board → best move with the replay comparison.
    await page.click('#import-card summary');
    await page.fill('#replay-source', fixture('regmc-sample.log'));
    await page.click('#replay-load');
    await page.waitForSelector('#replay-apply');
    await page.locator('#replay-turn').fill('9');
    await page.locator('#replay-turn').dispatchEvent('input');
    await page.click('#replay-apply');
    await page.waitForFunction(() => document.querySelector('#turn').value === '9');
    await page.waitForSelector('#board-report .report-grid', { timeout: 30000 });
    await page.click('#best-move');
    await page.waitForSelector('#move-results .replay-compare', { timeout: 240000 });
    console.log('  replay: ' + (await page.locator('.replay-compare').innerText()));
    await page.click('#replay-review');
    await page.waitForSelector('#review-box .review table', { timeout: 600000 });
    const grades = await page.locator('#review-box .review td .grade').count();
    assert.ok(grades >= 3, 'review grades several turns');
    console.log(`  review: accuracy ${await page.locator('#review-box .accuracy .big-num').innerText()}, ${grades} graded turns`);
    // Eval graph: a line across the turns, and hovering shows a tooltip with the score.
    assert.ok(await page.locator('#review-box .eval-graph .eg-line').count() === 1, 'eval graph drawn');
    const g = await page.locator('#review-box .eval-graph svg').boundingBox();
    await page.mouse.move(g.x + g.width * 0.3, g.y + g.height / 2);
    assert.match(await page.locator('#review-box .eg-tip').innerText(), /\d+ · turn \d+/, 'eval graph tooltip');
    if (process.env.UI_SHOTS) await page.locator('#review-box').screenshot({ path: path.join(process.env.UI_SHOTS, 'review.png') });
    await page.locator('[data-review-turn="4"]').click();
    await page.waitForFunction(() => document.querySelector('#turn').value === '4');

    // 3. Team finder (fast).
    await page.click('text=Team Finder');
    await page.click('#find-teams');
    await page.waitForSelector('#finder-results .team-card', { timeout: 300000 });
    const teams = await page.locator('#finder-results .team-card').count();
    assert.ok(teams >= 3, 'team finder returns several teams');
    console.log(`  finder: ${teams} teams, best: ${(await page.locator('#finder-results .team-card .team-strip').first().innerText()).replace(/\n/g, ', ')}`);

    assert.deepEqual(errors, [], 'no page errors');
    console.log('UI test passed.');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(e => { console.error('UI test FAILED:', e.message); process.exit(1); });
