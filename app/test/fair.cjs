// Browser test of the Fair Play tab: a made-up game checked by the real engine, and what the page says about it.
// With --site <dir> it tests the static web build. Skips without Playwright.
const assert = require('node:assert/strict');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Fair play browser test skipped: Playwright is not installed.'); process.exit(0); }
const { base, start, ready } = require('./serve.cjs');

const SHEETS = ['|showteam|p1|Garchomp||ChoiceScarf|RoughSkin|RockSlide,EarthPower,Protect,DragonClaw|Jolly||M|||50|]Sneasler||WhiteHerb|Unburden|CloseCombat,DireClaw,FakeOut,Protect|Jolly||M|||50|',
  '|showteam|p2|Heatran||Leftovers|FlashFire|HeatWave,EarthPower,FlashCannon,Protect|Modest||M|||50|]Rillaboom||MiracleSeed|GrassySurge|GrassyGlide,WoodHammer,FakeOut,Protect|Adamant||M|||50|'];
const LOG = sheets => ['|gametype|doubles', '|player|p1|Ann <b>|1|', '|player|p2|Ben|2|', '|gen|9', '|tier|[Gen 9 Champions] VGC 2026 Reg M-D', '|poke|p1|Garchomp, L50|', '|poke|p1|Sneasler, L50|', '|poke|p2|Heatran, L50|', '|poke|p2|Rillaboom, L50|', '|teampreview|4',
  ...(sheets ? SHEETS : []), '|start', '|switch|p1a: Garchomp|Garchomp, L50|100/100', '|switch|p1b: Sneasler|Sneasler, L50|100/100', '|switch|p2a: Heatran|Heatran, L50|100/100', '|switch|p2b: Rillaboom|Rillaboom, L50|100/100', '|turn|1',
  '|move|p1b: Sneasler|Fake Out|p2b: Rillaboom', '|cant|p2b: Rillaboom|flinch', '|move|p1a: Garchomp|Earth Power|p2a: Heatran', '|-damage|p2a: Heatran|20/100', '|move|p2a: Heatran|Heat Wave|p1a: Garchomp|[spread] p1a,p1b', '|-damage|p1b: Sneasler|60/100', '|', '|upkeep', '|turn|2',
  '|move|p1b: Sneasler|Close Combat|p2a: Heatran', '|-damage|p2a: Heatran|0 fnt', '|faint|p2a: Heatran', '|move|p1a: Garchomp|Earth Power|p2b: Rillaboom', '|-damage|p2b: Rillaboom|50/100', '|move|p2b: Rillaboom|Wood Hammer|p1b: Sneasler', '|', '|upkeep', '|turn|3', '|win|Ann <b>'].join('\n');

(async () => {
  const server = start(), errors = [];
  let browser;
  try {
    await ready();
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1300, height: 900 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(base + '/'); await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.click('[data-tab=fair]');

    // What it was measured on is there before anything is checked.
    await page.waitForSelector('.fair-groups');
    const study = await page.locator('#fair-study').innerText();
    assert.match(study, /finished in the top 16/); assert.match(study, /Follows Stockvish every turn/); assert.doesNotMatch(study, /draft|undefined|NaN/);

    const check = async log => { await page.fill('#fair-source', log); await page.click('#fair-go'); await page.waitForSelector('#fair-result .card, #fair-progress .error', { timeout: 120000 }); return page.locator('#fair-result').innerText(); };
    const text = await check(LOG(true));
    assert.equal(await page.locator('.fair-person').count(), 2);
    assert.match(text, /Ann <b>/, 'a name is only text');
    assert.match(text, /Too few turns to tell/); assert.doesNotMatch(text, /cheat|undefined|NaN/i);
    assert.equal(await page.locator('.fair-curves svg').count(), 2);
    await page.locator('.fair-person details').first().evaluate(d => { d.open = true; });
    assert.match(await page.locator('.fair-person details').first().innerText(), /Sneasler: (Fake Out|Close Combat)/);

    // One player only; closed sheets aren't checked, and it says so.
    await page.fill('#fair-player', 'ben'); assert.doesNotMatch(await check(LOG(true)), /Ann <b> ·/); assert.equal(await page.locator('.fair-person').count(), 1);
    await page.fill('#fair-player', ''); assert.match(await check(LOG(false)), /closed team sheets/);

    for (const width of [390, 768]) { await page.setViewportSize({ width, height: 800 }); assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `no sideways scrolling at ${width}`); }
    assert.deepEqual(errors, []);
    console.log('Fair play browser test passed.');
  } finally { await browser?.close(); server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
