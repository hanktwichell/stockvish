// Browser test of the opponent's stat points over a best-of-three: from replays saved to the notes, and from hits and
// turn orders added on the board. With --site <dir> it tests the static web build. Skips without Playwright.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Stat point browser test skipped: Playwright is not installed.'); process.exit(0); }
const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const { base, start, ready, think } = require('./serve.cjs');

(async () => {
  const server = start(), errors = [], truth = JSON.parse(fixture('set-points.json'));
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    page.setDefaultTimeout(15000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 15000 });
    await page.selectOption('#format', 'gen9championsvgc2026regmd');
    await think(page, 1);
    await page.click('text=Battle Assistant');

    // Two games of a set, pasted as logs, saved to the notes, seen from Alice's side.
    const load = async n => {
      if (!(await page.locator('#replay-source').isVisible())) await page.locator('details:has(#replay-source) > summary').first().click();
      await page.fill('#replay-source', fixture(`set-game${n}.log`));
      await page.click('#replay-load');
      await page.waitForSelector('#replay-note', { timeout: 15000 });
      await page.click('input[name=replay-side][value="0"]');
      await page.click('#replay-note');
      await page.waitForSelector('#replay-logged [data-next-game]');
    };
    const points = () => page.evaluate(() => S.opp.team.map(s => [s.species, s.evs]));
    const kept = () => page.evaluate(() => JSON.parse(localStorage.getItem('vgc.oppSeen') || '[]').length);
    await load(1);
    assert.equal(await kept(), 1);
    await page.click('#replay-note', { force: true, timeout: 500 }).catch(() => {});
    await load(2);
    assert.equal(await kept(), 2);
    await page.click('#replay-logged [data-next-game]');
    await page.waitForSelector('#opp-points .points-table', { timeout: 15000 });
    const text = (await page.locator('#opp-points').innerText()).replace(/\s+/g, ' ');
    assert.match(text, /in 2 games of this set/);
    await page.waitForSelector('#preview-results .notice:has-text("Stat points so far")', { timeout: 60000 });
    // "Why this lead" counts on them too, and says so.
    if (await page.locator('#why-lead').count()) {
      await page.click('#why-lead');
      await page.waitForSelector('.lead-coach', { timeout: 60000 });
      const why = (await page.locator('.lead-coach').innerText()).replace(/\s+/g, ' ');
      assert.match(why, /count on the stat points your set so far has given away for [A-Z].*usual ones/);
      assert.match(why, /middle of their likely stat points/);
      console.log('  why this lead: ' + why.match(/These games count on.*?usual ones[^.]*(\.\d\))?/)[0]);
    } else console.log('  (no "Why this lead" here: the quick games did not run)');
    // Nearer the real points than the usual ones, and the engines get them.
    const far = list => list.reduce((t, [sp, evs]) => t + Object.keys(evs).reduce((s, k) => s + Math.abs(evs[k] - truth[sp][k]), 0), 0);
    const learned = far(await points());
    // The engine is asked with a few likely spreads of each Pokémon the match has told of, and with none once they're not to be used.
    const asked = () => page.evaluate(async () => { startBoard({ lead: ['Garchomp', 'Kingambit'], back: ['Charizard', 'Whimsicott'] }, { lead: ['Incineroar', 'Tyranitar'] }); const { spreads } = await api('/api/engine-position', { board: engineBoard() }); return (spreads || []).map(x => x.sets.length); });
    const sent = await asked();
    assert.ok(sent.length >= 4 && Math.max(...sent) === 3, `spreads for the engine: ${sent}`);
    await page.locator('#opp-points [data-use-points]').uncheck();
    const usual = far(await points());
    assert.deepEqual(await asked(), []);
    assert.ok(learned < usual, `${learned} points off with the match, ${usual} without`);
    await page.locator('#opp-points [data-use-points]').check();
    assert.equal(far(await points()), learned);

    // On the board: a hit sets the HP, counts, and can be taken back; one that can't be says so.
    await page.evaluate(() => {
      startBoard({ lead: ['Garchomp', 'Kingambit'], back: ['Charizard', 'Whimsicott'] }, { lead: ['Incineroar', 'Tyranitar'] });
      Object.assign(S.board, { turn: 2, leadTurn: false }); renderBoard();
    });
    assert.ok(await page.locator('#points-wrap').isVisible());
    if (!(await page.locator('#points-wrap[open]').count())) await page.click('#points-wrap > summary');
    const mine = await page.evaluate(() => `mine:${S.board.mine.mons.findIndex(m => m.species === 'Garchomp')}`), foe = await page.evaluate(() => `opp:${S.board.opp.mons.findIndex(m => m.species === 'Incineroar')}`);
    await page.selectOption('[data-sight=user]', mine); await page.selectOption('[data-sight=target]', foe);
    // What the damage panel gives for it with the points in use is a hit that can be.
    const dmg = await page.evaluate(async () => { const r = await api('/api/report', { board: engineBoard() }); return r.calcs.find(c => c.attackerSide === 0 && c.attacker === 'Garchomp' && c.defender === 'Incineroar').lines.filter(l => l.move !== 'Stomping Tantrum').reduce((a, l) => (l.max > a.max ? l : a)); });
    await page.selectOption('[data-sight=move]', dmg.move);
    await page.click('#sight-hit');
    assert.match(await page.locator('#sight-problem').innerText(), /how much HP/);
    const left = Math.max(0, Math.floor(100 - (dmg.min + dmg.max) / 2));
    await page.fill('#sight-left', String(left)); await page.press('#sight-left', 'Enter');
    await page.waitForFunction(() => /1 added this game/.test(document.querySelector('#points-status').textContent) && /in 3 games/.test(document.querySelector('#points-body').textContent), null, { timeout: 15000 });
    assert.equal(await page.evaluate(() => S.board.opp.mons.find(m => m.species === 'Incineroar').hp), left);
    assert.equal(await page.locator('.sights .bad-text').count(), 0, await page.locator('.sights').innerText());
    await page.selectOption('[data-sight=first]', foe); await page.selectOption('[data-sight=second]', mine);
    await page.click('#sight-order');
    await page.waitForSelector('.sights li:nth-child(2) .bad-text', { timeout: 15000 });
    assert.match(await page.locator('.sights li').nth(1).innerText(), /Their Incineroar moved before your Garchomp.*Not counted/s);
    if (process.argv.includes('--shot')) { await page.locator('#points-wrap').screenshot({ path: 'scratch/points-board.png' }); await page.locator('#opp-points').screenshot({ path: 'scratch/points-table.png' }); await page.locator('#preview-results .card').first().screenshot({ path: 'scratch/points-preview.png' }); }
    await page.locator('[data-drop-sight="1"]').click();
    await page.waitForFunction(() => document.querySelectorAll('.sights li').length === 1);

    // Logged with the game, and gone with it when it's deleted from the notes.
    await page.click('[data-record="W"]');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('vgc.oppSeen')).length === 3);
    await page.click('[data-record="L"]');
    assert.equal(await kept(), 3, 'the same game, its result corrected');
    assert.ok(!/"set"|"moves"/.test(await page.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('vgc.oppSeen'))[2]))), 'no sets in what is kept');
    await page.evaluate(() => { document.querySelector('#opp-notes-wrap').open = true; for (const d of document.querySelectorAll('#opp-history details')) d.open = true; });
    await page.locator('[data-del-game]').last().click();
    assert.equal(await kept(), 2);

    // Closed sheets: the sets are guesses, so there is nothing to work from.
    await page.click('input[name=sheets][value=closed]');
    await page.waitForFunction(() => !document.querySelector('#opp-points').textContent.trim() && document.querySelector('#points-wrap').classList.contains('hidden'));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('input[name=sheets][value=open]');
    await page.waitForFunction(() => !document.querySelector('#points-wrap').classList.contains('hidden'));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'fits a phone');
    assert.deepEqual(errors, []);
    console.log(`Stat point browser test passed: ${learned} points off after two games, ${usual} with the usual ones.`);
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
