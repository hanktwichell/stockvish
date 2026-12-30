// Browser test of the main flows: npm run test:ui
// With --site <dir> it tests the static web build instead (npm run test:web): same flows, with the
// engine running in Web Workers and a plain static file server in place of the app's server.
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium); skips if missing.
// Starts its own server on a spare port and uses fixtures, so it needs no network once usage stats are cached.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('UI test skipped: Playwright is not installed.'); process.exit(0); }

const fixture = f => fs.readFileSync(path.join(__dirname, 'fixtures', f), 'utf8');
const { base, SITE, start, ready, think } = require('./serve.cjs');

(async () => {
  const server = start();
  const errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); if (process.env.UI_DEBUG) console.log('  [console]', m.type(), m.text()); });
    if (SITE) await page.goto(base + '/');
    page.on('dialog', d => { errors.push('dialog: ' + d.message()); d.dismiss(); });
    if (!SITE) await page.goto(base);
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.selectOption('#quality', 'fast');
    await think(page, 1.5);

    // 1. Open sheets: teams → preview → board → damage panel → effects → best move.
    await page.click('text=Battle Assistant');
    await page.fill('#my-paste', fixture('team-mine.txt')); await page.dispatchEvent('#my-paste', 'input');
    await page.fill('#opp-paste', fixture('team-opp.txt')); await page.dispatchEvent('#opp-paste', 'input');
    await page.waitForSelector('#my-team .mon-chip');
    await page.waitForSelector('#opp-team .mon-chip');
    await page.click('#analyse-preview');
    await page.waitForSelector('#preview-results .card', { timeout: 240000 });
    const previewEngine = /Dragonite/.test(await page.locator('#preview-results h2').innerText()) ? 'Rust' : 'TS';
    const lead = (await page.locator('#preview-results .callout-main').innerText()).replace(/\s+/g, ' ');
    assert.match(lead, /Bring .+ \+ .+ lead .+ back/i, `preview recommends a bring and a lead: ${lead}`);
    assert.equal(await page.locator('#preview-results .callout-pick .pk').count(), 4, 'the callout shows all four brought');
    assert.ok(await page.locator('#preview-results table.heat').count(), 'preview shows the matchup table');
    if (await page.locator('#why-lead').count()) {
      await page.click('#why-lead');
      await page.waitForSelector('.lead-coach', { timeout: 240000 });
      const why = await page.locator('.lead-coach').innerText();
      assert.match(why, /hardest matchup is|nearly always lead/, `says where the lead is weak: ${why.slice(0, 200)}`);
      assert.ok(await page.locator('.lead-coach tr:not(.head)').count() >= 1, 'a row for each of their likely leads');
      console.log(`  why this lead: ${why.split('\n').filter(Boolean)[1].slice(0, 110)}`);
    }
    if (previewEngine === 'Rust') {
      const card = await page.locator('#preview-results .result-grid').innerText();
      assert.match(card, /From [\d,]+ quick games/, 'your picks come from quick games');
      assert.match(card, /model of human play/, "and the opponent's from how people pick");
    }
    console.log(`  preview [${previewEngine}]: ${lead}`);
    // Game plan: one row per opposing Pokémon, with the bring and the speed order.
    await page.click('#plan-btn');
    await page.waitForSelector('#game-plan .plan-table', { timeout: 60000 });
    assert.equal(await page.locator('#game-plan .plan-table tr').count(), 7, 'game plan covers their six');
    assert.match(await page.locator('#game-plan').innerText(), /Bring .*lead/, 'game plan names the bring');
    assert.match(await page.locator('#game-plan').innerText(), /Speed order/, 'game plan has the speed order');
    console.log(`  game plan: ${(await page.locator('#game-plan .plan-table tr').nth(1).innerText()).replace(/\s+/g, ' ').slice(0, 140)}`);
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
    // Keyboard: N is Next turn, but not while a control has focus.
    const turnAtKey = Number(await page.locator('#turn').inputValue());
    await sel.press('n');
    assert.equal(Number(await page.locator('#turn').inputValue()), turnAtKey, 'typing in a control is not a shortcut');
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press('n');
    assert.equal(Number(await page.locator('#turn').inputValue()), turnAtKey + 1, 'N moves to the next turn');
    const benchCard = page.locator('#board .side.me .bench .mon').first();
    assert.equal(await benchCard.locator('[data-k=boost]').count(), 0, 'bench cards leave out stat changes');
    await page.click('#best-move');
    await page.waitForSelector('#move-results .card', { timeout: 240000 });
    // The jump to the answer lands below the sticky top bar, not under it.
    await page.waitForFunction(() => { const y = document.querySelector('#move-results').getBoundingClientRect().top, bar = document.querySelector('.topbar').getBoundingClientRect().bottom; return y >= bar && y < bar + 60; }, null, { timeout: 5000 });
    const rec = (await page.locator('#move-results .recommend').innerText()).split('\n');
    const mine = rec.find(l => l.startsWith(who.split('-')[0]));
    const engineName = async () => /Dragonite|Salamence/.exec(await page.locator('#move-results h2 .tag').first().innerText().catch(() => ''))?.[0] || 'built-in';
    console.log(`  open sheets [${await engineName()}]: ${rec.join(' / ')} (${who} Encored into ${encored})`);
    assert.ok(mine && (mine.includes(encored) || mine.includes('switch')), `Encore restricts ${who}: ${mine}`);

    // Analysis board: play the engine's pick against its predicted reply, then step back.
    const turnBefore = await page.locator('#turn').inputValue();
    const boardBefore = await page.evaluate(() => JSON.stringify(S.board));
    await page.click('#play-turn');
    await page.waitForSelector('#play-go');
    assert.match(await page.locator('#play-panel').innerText(), /Preselected: the engine/, 'play panel preselects the engine pick');
    await page.click('#play-go');
    for (let k = 0; k < 4; k++) {
      await page.waitForSelector('#play-switch, #play-next, #play-out .error', { timeout: 60000 });
      if (await page.locator('#play-out .error').count()) throw new Error(await page.locator('#play-out .error').innerText());
      if (!(await page.locator('#play-switch').count())) break;
      await page.click('#play-switch');
      await page.waitForTimeout(300);
    }
    await page.waitForSelector('#play-next');
    assert.equal(await page.locator('#turn').inputValue(), String(Number(turnBefore) + 1), 'board moved to the next turn');
    const played = await page.locator('#play-panel .play-log li').count();
    assert.ok(played >= 2, 'the turn has events');
    console.log(`  play a turn: ${(await page.locator("#play-panel h3").innerText()).replace(/\s+/g, " ")} — ${played} events, e.g. ${(await page.locator('#play-panel .play-log li').first().innerText())}`);
    await page.click('#board-back');
    assert.equal(await page.evaluate(() => JSON.stringify(S.board)), boardBefore, 'Back restores the board exactly');
    // Practice: the engine picks their reply in secret, then says what it played.
    await page.click('#play-turn');
    await page.waitForSelector('#play-go');
    await page.selectOption('#play-opp', 'engine');
    await page.check('#play-coach');
    await page.click('#play-go');
    for (let k = 0; k < 4; k++) {
      await page.waitForSelector('#play-switch, #play-next, #play-out .error', { timeout: 240000 });
      if (await page.locator('#play-out .error').count()) throw new Error(await page.locator('#play-out .error').innerText());
      if (!(await page.locator('#play-switch').count())) break;
      await page.click('#play-switch');
      await page.waitForTimeout(300);
    }
    await page.waitForSelector('#play-next');
    const practice = await page.locator('#play-panel p.muted').first().innerText();
    assert.match(practice, /The engine played .+ drawn from/, 'practice reveals the engine reply');
    console.log(`  practice: ${practice}`);
    const coach = await page.locator('#play-panel .coach, #play-panel p.muted:has-text("No grade")').first().innerText();
    assert.match(coach, /Accuracy so far|No grade/, 'coach grades the play');
    console.log(`  coach: ${coach.replace(/\s+/g, ' ')}`);
    await page.click('#board-back');
    assert.equal(await page.evaluate(() => JSON.stringify(S.board)), boardBefore, 'Back after practice');
    await page.evaluate(() => { S.practice = false; S.coach = false; localStorage.removeItem('vgc.coach'); });

    // Sprites: a hyphen inside a name isn't a forme.
    assert.deepEqual(await page.evaluate(() => ['Kommo-o', 'Ho-Oh', 'Chien-Pao', 'Porygon-Z', 'Nidoran-F', 'Charizard-Mega-Y', 'Basculegion-F']
      .map(n => showdownSprite(n).match(/gen5\/(.+?)\.png/)[1])), ['kommoo', 'hooh', 'chienpao', 'porygonz', 'nidoranf', 'charizard-megay', 'basculegion-f'], 'sprite ids');

    // Speed tiers: both teams and the metagame, re-sorted for Trick Room.
    await page.click('#speed-wrap > summary');
    await page.waitForSelector('#speed-tiers .speed-table');
    const fastest = await page.locator('#speed-tiers .speed-table tr').nth(1).innerText();
    await page.click('[data-speed-mode="tr"]');
    const slowest = await page.locator('#speed-tiers .speed-table tr').nth(1).innerText();
    assert.notEqual(fastest, slowest, 'Trick Room reverses the order');
    assert.ok(await page.locator('#speed-tiers .mine-row').count() >= 4, 'your team is in the speed tiers');
    console.log(`  speed tiers: fastest ${fastest.replace(/\s+/g, ' ').trim()}; under Trick Room ${slowest.replace(/\s+/g, ' ').trim()}`);
    await page.click('[data-speed-mode="normal"]');
    await page.click('#speed-wrap > summary');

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
    console.log(`  replay [${await engineName()}]: ` + (await page.locator('.replay-compare').innerText()));
    // Guided review: each stop hides the answer until one is chosen; the full review opens at the end.
    await page.click('#replay-guided');
    await page.waitForSelector('#review-box .guided', { timeout: 900000 });
    let stops = 0;
    while (await page.locator('#review-box [data-stop]').count()) {
      assert.equal(await page.locator('#review-box .stop-reveal table, #review-box .puzzle-option.right').count(), 0, 'no answer before choosing');
      await page.locator('#review-box [data-stop]').first().click();
      assert.ok(await page.locator('#review-box .puzzle-option.right').count() >= 1, 'then the good plays are marked');
      stops++;
      await page.click('#review-box [data-next]');
      await page.waitForFunction(() => !document.querySelector('#review-box .stop-reveal table'));
    }
    assert.match(await page.locator('#review-box h3').innerText(), stops ? /better play on \d of \d/ : /No clear mistakes/);
    await page.click('#guided-full');
    await page.waitForSelector('#review-box .review table');
    // The Coach tab remembers the game, and names a habit only once there are enough cases.
    await page.click('[data-tab=coach]');
    assert.match(await page.locator('#coach-progress').innerText(), /^1 game reviewed/);
    assert.match(await page.locator('#coach-progress').innerText(), /No habit yet/);
    assert.ok((await page.locator('#coach-go').innerText()).length, 'one thing to do next');
    const habits = await page.evaluate(() => {
      const game = (key, n) => ({ key, slips: Array.from({ length: n }, (_, i) => ({ turn: i, cost: 10, themes: ['x'] })) });
      return [[game('a', 2), game('b', 2), game('c', 1)], [game('a', 4), game('b', 4)], [game('a', 1), game('b', 1), game('c', 1)]].map(l => Coach.habits(l).length);
    });
    assert.deepEqual(habits, [1, 0, 0], 'five cases in three games');
    const book = await page.evaluate(() => {
      const team = (player, place, ...pokemon) => ({ player, place, pokemon, paste: 'x' });
      return Coach.field({ events: [{ name: 'Small', players: 70, teams: [team('a', 1, 'Garchomp'), team('b', 2, 'Milotic')] }, { name: 'Big', players: 200, teams: [team('c', 1, 'Sylveon'), team('d', 2, 'Raichu'), team('e', 3, 'Garchomp'), { ...team('f', 4, 'Pikachu'), paste: '' }] }] }).map(t => t.name);
    });
    assert.deepEqual(book, ['c, #1 of 200 at Big', 'd, #2 of 200 at Big', 'a, #1 of 70 at Small', 'b, #2 of 70 at Small'], 'the best runs, each six once, full lists only');
    const major = await page.evaluate(() => Coach.field({ field: { forecast: 'Atlanta', teams: [{ event: 'Cup', place: 3, species: ['Garchomp-Mega'], paste: 'x' }, { event: 'Other', place: 1, species: ['Garchomp'], paste: 'x' }, { event: 'Other', place: 2, species: ['Raichu'], paste: 'x' }] }, events: [] }).map(t => t.name));
    assert.deepEqual(major, ['#3 at Cup', '#2 at Other'], "the forecast's teams in its order, a Mega and its base form being the same team");
    await page.click('[data-tab=battle]');
    console.log(`  guided review: ${stops} stop${stops === 1 ? '' : 's'}`);
    await page.click('#replay-review');
    await page.waitForSelector('#review-box .review table', { timeout: 600000 });
    const grades = await page.locator('#review-box .review td .grade').count();
    assert.ok(grades >= 3, 'review grades several turns');
    const marks = await page.locator('#review-box .review td .grade').allInnerTexts();
    for (const m of marks) assert.match(m, /Brilliant|Great move|Best move|Good move|Book move|Miss|Mistake|Blunder/, 'review marks plays in chess.com\'s words');
    const reviewEngine = /Dragonite/.test(await page.locator('#review-box .review-head').innerText()) ? 'Rust' : 'TS';
    console.log(`  review [${reviewEngine}]: accuracy ${await page.locator('#review-box .accuracy .big-num').innerText()}, ${grades} graded turns`);
    // Eval graph: a line across the turns, and hovering shows a tooltip with the score.
    assert.ok(await page.locator('#review-box .eval-graph .eg-line').count() === 1, 'eval graph drawn');
    const g = await page.locator('#review-box .eval-graph svg').boundingBox();
    await page.mouse.move(g.x + g.width * 0.3, g.y + g.height / 2);
    assert.match(await page.locator('#review-box .eg-tip').innerText(), /\d+ · turn \d+/, 'eval graph tooltip');
    if (process.env.UI_SHOTS) await page.locator('#review-box').screenshot({ path: path.join(process.env.UI_SHOTS, 'review.png') });
    await page.locator('[data-review-turn="4"]').click();
    await page.waitForFunction(() => document.querySelector('#turn').value === '4');
    // Opponent history: the replay's game logged against the opponent's team, then shown with their notes.
    await page.click('#replay-note');
    await page.waitForFunction(() => /1 game against this team/.test(document.querySelector('#opp-history')?.textContent || ''));
    const hist = await page.locator('#opp-history').innerText();
    assert.match(hist, /Their leads: \S/, 'history lists their lead');
    assert.match(hist, /Seen: .*\S/, 'history lists the sets they revealed');
    console.log(`  opponent history: ${hist.split('\n').slice(0, 2).join(' · ')}`);
    await page.click('#analyse-preview');
    await page.waitForSelector('#preview-results .notice:has-text("From your notes")', { timeout: 240000 });
    await page.waitForFunction(() => { const y = document.querySelector('#preview-results').getBoundingClientRect().top; return y >= 0 && y < 200; }, null, { timeout: 5000 });
    console.log(`  preview with history: ${(await page.locator('#preview-results .notice').innerText()).slice(0, 90)}…`);

    // 3. Team finder (fast).
    await page.click('text=Team Finder');
    await page.click('#find-teams');
    await page.waitForSelector('#finder-results .team-card', { timeout: 300000 });
    const teams = await page.locator('#finder-results .team-card').count();
    assert.ok(teams >= 3, 'team finder returns several teams');
    console.log(`  finder: ${teams} teams, best: ${(await page.locator('#finder-results .team-card .team-strip').first().innerText()).replace(/\n/g, ', ')}`);
    // Build around your own sets: two kept from the pasted team, one more by name; they lead every team found.
    await page.locator('[data-keep]').nth(0).click();
    await page.locator('[data-keep]').nth(1).click();
    const keptNames = await page.locator('[data-keep][aria-pressed=true]').allInnerTexts();
    await page.click('#include');
    await page.keyboard.type('farigiraf,');
    assert.match(await page.locator('[data-picker=include] .token').innerText(), /Farigiraf/, 'a typed name becomes a chip');
    await page.click('#exclude');
    await page.keyboard.type('Notamon');
    await page.click('#find-teams');
    await page.waitForSelector('#finder-results .error:has-text("Notamon")');
    await page.fill('#exclude', '');
    await page.click('#find-teams');
    await page.waitForSelector('#finder-results .team-card', { timeout: 300000 });
    const around = await page.$$eval('#finder-results .team-card', cs => cs.map(c => [...c.querySelectorAll('.mon-chip.fixed')].map(x => x.innerText.trim())));
    assert.ok(around.length >= 3, `several teams around three fixed Pokémon, got ${around.length}`);
    for (const t of around) assert.deepEqual(t, [...keptNames.map(x => x.trim()), 'Farigiraf'], 'the fixed Pokémon are on every team');
    console.log(`  build around: ${around.length} teams with ${around[0].join(', ')}`);
    await page.locator('[data-keep]').nth(0).click();
    await page.locator('[data-keep]').nth(1).click();
    await page.click('[data-drop="Farigiraf"]');
    assert.equal(await page.locator('.token').count(), 0, 'chips can be removed');
    // Test my team: the Battle Assistant's team against every metagame team, compared with a saved team.
    await page.evaluate(paste => {
      localStorage.setItem('vgc.savedTeams', JSON.stringify([{ name: 'Alt team', paste, format: S.format, at: Date.now() }]));
      renderSavedTeams();
    }, fixture('team-opp.txt'));
    await page.selectOption('#compare-with', 'Alt team');
    await page.click('#test-team');
    await page.waitForSelector('#finder-results .test-team', { timeout: 300000 });
    await page.waitForSelector('#finder-results .compare-teams');
    const cmpRows = await page.locator('#finder-results .compare-teams table tr').count();
    assert.ok(cmpRows > 5, 'comparison lists the shared matchups');
    console.log(`  compare teams: ${(await page.locator('#finder-results .compare-teams .recommend').innerText()).trim()} over ${cmpRows - 1} matchups`);
    await page.selectOption('#compare-with', '');
    const matchups = await page.locator('#finder-results .test-team h3:has-text("Every matchup") + table tr').count();
    assert.ok(matchups > 5, 'test my team lists the matchups');
    console.log(`  test my team: ${await page.locator('#finder-results .test-team .big-num').innerText()} over ${matchups - 1} matchups; top threat ${(await page.locator('#finder-results .test-team h3:has-text("threats") + table tr').nth(1).locator('td').first().innerText().catch(() => 'none'))}`);
    // Swaps worth trying: "Use this version" rewrites the pasted team (then put it back for the later steps).
    const swaps = await page.locator('[data-swap]').count();
    if (swaps) {
      const before = await page.locator('#my-paste').inputValue();
      const row = (await page.locator('[data-swap="0"]').locator('xpath=ancestor::tr').innerText()).split('\n')[0];
      await page.click('[data-swap="0"]');
      assert.match(await page.locator('[data-swap="0"]').innerText(), /Now your team/, 'swap applied to the paste');
      assert.notEqual(await page.locator('#my-paste').inputValue(), before, 'paste changed');
      console.log(`  swaps: ${swaps}, first ${row.trim()}`);
      await page.evaluate(v => { const t = document.querySelector('#my-paste'); t.value = v; t.dispatchEvent(new Event('input')); }, before);
      await page.waitForTimeout(800);
    } else console.log('  swaps: none better by the model');
    // Set tweaks: same, for another item or attack on one of your Pokémon.
    const tweaks = await page.locator('[data-tweak]').count();
    if (tweaks) {
      const before = await page.locator('#my-paste').inputValue();
      const row = (await page.locator('[data-tweak="0"]').locator('xpath=ancestor::tr').innerText()).split('\n')[0];
      await page.click('[data-tweak="0"]');
      assert.match(await page.locator('[data-tweak="0"]').innerText(), /Now your team/, 'tweak applied to the paste');
      const after = await page.locator('#my-paste').inputValue();
      assert.notEqual(after, before, 'paste changed');
      assert.equal(after.trim().split(/\n\s*\n/).length, before.trim().split(/\n\s*\n/).length, 'still the same number of Pokémon');
      console.log(`  set tweaks: ${tweaks}, first ${row.trim()}`);
      await page.evaluate(v => { const t = document.querySelector('#my-paste'); t.value = v; t.dispatchEvent(new Event('input')); }, before);
      await page.waitForTimeout(800);
    } else console.log('  set tweaks: none better by the model');
    // Beat their team: teams built against the Battle Assistant's opponent.
    await page.click('#beat-team');
    await page.waitForSelector('#finder-results .notice:has-text("Teams built to beat")', { timeout: 300000 });
    const counters = await page.locator('#finder-results .team-card').count();
    assert.ok(counters >= 2, 'counter teams found');
    console.log(`  beat their team: ${counters} teams, best ${(await page.locator('#finder-results .team-card .big-num').first().innerText())} vs them`);

    // 4. Tournament teams (from teambuilder/, when present): an event top cut as the opponent.
    if (await page.locator('#curated .event-table').count()) {
      // An event that published lists: their exact one, as an open sheet.
      const listed = page.locator('#curated .event:has([data-ev-mine])').first();
      if (!await listed.evaluate(e => e.open)) await listed.locator('summary').click();
      await listed.locator('[data-ev-opp]').first().click();
      await page.waitForFunction(() => document.querySelector('input[name=sheets][value=open]').checked);
      const list = await page.locator('#opp-paste').inputValue();
      assert.match(list, /@ [\w ]+ite( [XYZ])? *\n/, 'their Mega Stone');
      assert.equal(list.split('\n').filter(l => l.startsWith('- ')).length, 24, 'all their moves');
      // One that didn't: their six on closed sheets.
      await page.click('[data-tab=finder]');
      const unlisted = page.locator('#curated .event:not(:has([data-ev-mine]))').first();
      if (await unlisted.count()) {
        if (!await unlisted.evaluate(e => e.open)) await unlisted.locator('summary').click();
        await unlisted.locator('[data-ev-opp]').first().click();
        await page.waitForFunction(() => document.querySelector('input[name=sheets][value=closed]').checked);
        await page.waitForSelector('#opp-team details pre', { state: 'attached' });
        assert.match(await page.locator('#opp-team details pre').textContent(), /@ [\w ]+ite( [XYZ])? *\n/, 'event team keeps its Mega Stone');
      }
      console.log(`  tournament teams: opponents from ${await listed.locator('summary b').innerText()}${await unlisted.count() ? ` and ${await unlisted.locator('summary b').innerText()}` : ''}`);
    } else console.log('  tournament teams: none for this regulation (teambuilder/ missing?)');

    // 5. Two engines (web build): Rust answers Best move by default, Stockvish's TS search on request.
    if (await page.locator('#engine-field:not(.hidden)').count()) {
      assert.equal(await page.locator('#engine').inputValue(), 'rust', 'Dragonite is the default engine');
      await page.click('text=Battle Assistant');
      await page.click('#best-move');
      await page.waitForSelector('#move-results h2 .tag:has-text("Dragonite")', { timeout: 120000 });
      const rec = await page.locator('#move-results .recommend').innerText();
      assert.ok(rec.trim() && !/^move \d/.test(rec), `Rust engine's play has our labels: ${rec}`);
      assert.ok(await page.locator('#move-results .replay-compare').count(), 'Rust card ranks the replay play');
      const oppRows = await page.locator('#move-results h3:has-text("Opponent") + table tr').count();
      assert.ok(oppRows > 1, "Rust card shows the opponent's likely plays (policy op)");
      console.log(`  rust engine: ${rec.split('\n').join(' / ')} (${(await page.locator('#move-results .callout-stat').first().innerText()).replace(/\s+/g, ' ')})`);
      await page.selectOption('#engine', 'ts');
      await page.click('#best-move');
      // Dragonite's card has that heading too, and stays until this one is ready.
      await page.waitForFunction(() => { const h = document.querySelector('#move-results h2'); return h && !/Dragonite/.test(h.textContent) && [...document.querySelectorAll('#move-results h3')].some(x => /Opponent/.test(x.textContent)); }, null, { timeout: 240000 });
      assert.ok(!/Dragonite/.test(await page.locator('#move-results h2').innerText()), 'TS engine on request');
      const withPrior = await page.locator('#move-results p:has-text("model of how people play")').count();
      const risk = await page.locator('#move-results .risk').count() ? (await page.locator('#move-results .risk').innerText()) : '(no reply costs 3+ points)';
      console.log(`  ts worst case: ${risk}`);
      console.log(`  ts engine${withPrior ? ' + human prior' : ''}: ${(await page.locator('#move-results .recommend').innerText()).split('\n').join(' / ')}`);
      await page.selectOption('#engine', 'rust');
    }

    // The board's own log: "I won" adds a second game; team preview then shows their usual lead.
    await page.click('[data-record="W"]');
    await page.waitForFunction(() => /logged/i.test(document.querySelector('#record-status')?.textContent || ''));
    // A corrected result replaces the game instead of adding another.
    const logged = () => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('vgc.oppNotes'))).flatMap(x => x.games || []).map(g => g.result));
    const first = await logged();
    await page.click('[data-record="L"]');
    assert.deepEqual([...(await logged())].sort(), [...first.slice(0, -1), 'L'].sort(), 'one game, its result corrected');
    await page.click('[data-record="W"]');
    assert.equal((await logged()).length, first.length);
    // On to the next game: its preview knows the score and marks the pick you made last time.
    const setLine = await page.locator('#record-status').innerText();
    assert.equal(await page.evaluate(() => { document.querySelector('#record-status [data-next-game]').click(); return document.querySelector('#preview-results').innerHTML; }), '', 'the last preview goes at once');
    await page.waitForSelector('#preview-results .notice:has-text("From your notes")', { timeout: 240000 });
    const nextLine = await page.locator('#preview-results .notice').innerText();
    assert.match(nextLine, /^(Game \d|New set)/, nextLine);
    if (await page.evaluate(() => { const g = Object.values(JSON.parse(localStorage.getItem('vgc.oppNotes'))).flatMap(x => x.games || []).pop(); return g.myLead.length === 2 && g.myBrought.length === 4; }) && await page.locator('#preview-results th:has-text("Win chance")').count()) {
      assert.equal(await page.locator('#preview-results .tag:has-text("last game")').count(), 1, 'your last pick is marked once');
    }
    console.log(`  next game: ${setLine.replace(/\s+/g, ' ')} / ${nextLine.slice(0, 70)}…`);

    // 6. Compare engines (when the Rust engine is there): both searches side by side.
    if (await page.locator('#compare-engines:not(.hidden)').count()) {
      await page.click('#compare-engines');
      await page.waitForSelector('#move-results h2:has-text("Engines compared")', { timeout: 240000 });
      assert.equal(await page.locator('#move-results .result-grid table').count(), 3, 'all three engines listed');
      console.log(`  compare engines: ${(await page.locator('#move-results .recommend').innerText()).trim()}`);
    }

    // 7. Share position: the link opens the same board and teams in a fresh browser.
    await page.click('text=Battle Assistant');
    await page.locator('#turn').fill('5');
    await page.locator('#turn').dispatchEvent('change');
    await page.evaluate(() => { Object.defineProperty(navigator, 'clipboard', { value: { writeText: async t => { window.__copied = t; } }, configurable: true }); });
    await page.click('#share-position');
    await page.waitForFunction(() => window.__copied);
    const link = await page.evaluate(() => window.__copied);
    assert.match(link, /#pos=[\w-]+$/, 'share link');
    const ctx2 = await browser.newContext({ viewport: { width: 1400, height: 1000 } });
    const page2 = await ctx2.newPage();
    page2.on('pageerror', e => errors.push('shared page: ' + e.message));
    await page2.goto(link);
    await page2.waitForSelector('#board-card:not(.hidden) .notice', { timeout: 60000 });
    assert.equal(await page2.locator('#turn').inputValue(), '5', 'shared board keeps the turn');
    const sameActive = await page.evaluate(() => JSON.stringify(S.board)) === await page2.evaluate(() => JSON.stringify(S.board));
    assert.ok(sameActive, 'shared board is identical');
    assert.ok(!(await page2.evaluate(() => location.hash)), 'link hash cleared after opening');
    console.log(`  share position: ${link.length}-character link opens the same board`);
    await ctx2.close();

    // Puzzle from the loaded replay (offline): pick an option, then every option's value is shown.
    await page.locator('#import-card').evaluate(d => { d.open = true; });
    if (!(await page.locator('#replay-puzzle').count())) { await page.click('#replay-load'); await page.waitForSelector('#replay-puzzle'); }
    await page.click('#replay-puzzle');
    await page.waitForSelector('#move-results .puzzle-option', { timeout: 240000 });
    const opts = await page.locator('#move-results .puzzle-option').count();
    assert.ok(opts >= 3, 'puzzle offers several plays');
    await page.locator('#move-results .puzzle-option').first().click();
    await page.waitForSelector('#puzzle-reveal table');
    assert.ok(await page.locator('#puzzle-reveal .tag.la').count(), "puzzle reveals the player's play");
    console.log(`  puzzle: turn ${await page.locator('#turn').inputValue()}, ${opts} options — ${(await page.locator('#puzzle-reveal .recommend').innerText()).trim()}`);

    // 8. Opponent notes: kept per opponent team across reloads.
    if (!(await page.locator('#opp-notes-wrap[open]').count())) await page.click('#opp-notes-wrap > summary');
    await page.fill('#opp-notes', 'Leads Kingambit + Basculegion; Protects turn 2.');
    await page.waitForTimeout(700);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#opp-notes')?.value.includes('Kingambit'), null, { timeout: 60000 });
    assert.ok(await page.locator('#opp-notes-wrap[open]').count(), 'notes open when the team has some');
    console.log('  opponent notes: kept for this team after a reload');

    // 9. Closed sheets in a regulation whose teams were collected: sets guessed from the teams most like theirs.
    await page.selectOption('#format', 'gen9championsvgc2026regmd');
    await page.waitForFunction(() => S.source?.teams, null, { timeout: 60000 });
    await page.click('text=Battle Assistant');
    await page.check('input[name=sheets][value=closed]');
    const six = ['Charizard', 'Whimsicott', 'Rillaboom', 'Regidrago', 'Gholdengo', 'Sneasler'];
    for (let i = 0; i < 6; i++) { await page.locator('#opp-species input').nth(i).fill(six[i]); await page.locator('#opp-species input').nth(i).dispatchEvent('change'); }
    await page.waitForFunction(() => /Regidrago @ Life Orb/.test(document.querySelector('#opp-team pre')?.textContent || ''));
    const guessed = await page.locator('#opp-team details').textContent();
    assert.match(guessed, /teams most like theirs, of [\d,.]+ played/, 'says where the guesses come from');
    assert.match(guessed, /Charizardite Y/, 'the stone this team brings');
    await page.click('#analyse-preview');
    await page.waitForSelector('#preview-results [data-lead-best]', { timeout: 240000 });
    await page.click('#preview-results [data-lead-best]');
    await page.click('#best-move');
    await page.waitForSelector('#move-results .recommend', { timeout: 240000 });
    // The first answer is from one guess; the others join it as they come in.
    await page.waitForFunction(() => { const s = document.querySelector('#move-results .thinking [role=status]'); return !s || s.textContent; }, null, { timeout: 60000 });
    const how = await page.locator('#move-results').innerText();
    if (/Dragonite/.test(await page.locator('#move-results h2').first().innerText())) assert.match(how, /average over 4 guesses/, 'the engine answers several guesses');
    else assert.match(how, /guessed from [\d,.]+ teams/, 'the search says so too');
    console.log(`  closed sheets: ${(await page.locator('#move-results .recommend').innerText()).split('\n').join(' / ')}`);

    assert.deepEqual(errors, [], 'no page errors');
    console.log(SITE ? 'Web build test passed.' : 'UI test passed.');
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(e => { console.error('UI test FAILED:', e.message); process.exit(1); });
