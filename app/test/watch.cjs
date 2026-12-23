// Browser test of the Watch page: node test/watch.cjs, or with --site <dir> on the web build.
// Draws a match as the spectator's screen shows it (nobody's video is needed), first as a video file, then as the
// picture of a stand-in for YouTube's player, whose tab is really shared and cropped by the browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Watch test skipped: Playwright is not installed.'); process.exit(0); }
const { base, SITE, start, ready } = require('./serve.cjs');

/** Seconds, then the screen: two Pokémon a side as [name, HP, status], who has fainted or been out, and conditions. */
const LEFT = ['Charizard', 'Incineroar', 'Rillaboom', 'Sneasler', 'Kingambit', 'Basculegion'], RIGHT = ['Gholdengo', 'Whimsicott', 'Farigiraf', 'Charizard', 'Incineroar', 'Basculegion'];
const MATCH = [
  [2, null],
  [4, { slots: [['Charizard', 100], ['Incineroar', 100], ['Whimsicott', 100], ['Farigiraf', 100]], left: {}, right: {} }],
  [1, null],
  [4, { slots: [['Charizard', 62], ['Incineroar', 45, 'brn'], ['Gholdengo', 100], ['Farigiraf', 78]], left: {}, right: { Whimsicott: 0 }, field: ['Rain', '4/5'], wind: ['Tailwind', '3/4'] }],
  [1, null],
  [5, { slots: [['Rillaboom', 100], ['Incineroar', 45, 'brn'], ['Gholdengo', 31], ['Farigiraf', 78]], left: { Charizard: 0 }, right: { Whimsicott: 0 }, field: ['Rain', '3/5'], wind: ['Tailwind', '2/4'] }],
];

/** Runs in the page: the screen `t` seconds in. */
const drawer = `(match, LEFT, RIGHT) => {
  const COLOURS = { fnt: '#e82860', brn: '#f08020', slp: '#50a0f0', par: '#f0d020' };
  const round = (g, x, y, r, mark) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.fillStyle = '#20204a'; g.beginPath(); g.arc(x, y, r * 1.1, 0, 7); g.fill(); g.fillStyle = COLOURS[mark]; g.beginPath(); g.arc(x, y, r * 0.65, 0, 7); g.fill(); };
  const at = t => { for (const [s, screen] of match) { if (t < s) return screen; t -= s; } return match.at(-1)[1]; };
  return (g, t) => {
    g.setTransform(g.canvas.width / 1280, 0, 0, g.canvas.height / 720, 0, 0);
    g.fillStyle = '#3c5a78'; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = '#46688a'; g.fillRect((t * 200) % 1100, 250, 180, 180); // something moves
    const s = at(t);
    if (!s) return;
    g.textBaseline = 'middle';
    const text = (w, x, y, size) => { g.fillStyle = '#fff'; g.font = '600 ' + size + 'px "Trebuchet MS", Arial, sans-serif'; g.fillText(w, x, y); };
    s.slots.forEach(([name, hp, status], i) => {
      const x = [22, 230, 854, 1062][i];
      g.fillStyle = i < 2 ? '#30306a' : '#6a2040'; g.fillRect(x - 6, 630, 200, 74);
      text(name, x + 6, 650, 20);
      g.fillStyle = '#181828'; g.fillRect(x + 6, 664, 152, 14);
      g.fillStyle = hp > 50 ? '#50d040' : hp > 20 ? '#f0c020' : '#e83030'; g.fillRect(x + 6, 664, 152 * hp / 100, 7);
      text(String(hp), x + 70, 687, 21);
      if (status) round(g, x + 176, 632, 12, status);
    });
    [[LEFT, 64, s.left, 0], [RIGHT, 1214, s.right, 2]].forEach(([team, x, known, from]) => team.forEach((name, i) => {
      const y = 167 + 66 * i, out = s.slots.slice(from, from + 2).find(q => q[0] === name), hp = out ? out[1] : known[name];
      g.fillStyle = out ? '#f5eaa0' : '#5a5a78'; g.fillRect(x - 25, y - 25, 50, 50);
      g.fillStyle = '#707088'; g.fillRect(x - 13, y - 13, 26, 26);
      if (hp !== undefined) { g.fillStyle = '#181828'; g.fillRect(x - 20, y + 27, 40, 4); g.fillStyle = '#50d040'; g.fillRect(x - 20, y + 27, 40 * hp / 100, 4); }
      if (hp === 0) round(g, x + 28, y + 14, 10, 'fnt');
    }));
    if (s.field) { g.fillStyle = '#28283c'; g.fillRect(350, 30, 500, 36); text(s.field[0], 380, 48, 20); text(s.field[1], 765, 48, 20); }
    if (s.wind) { g.fillStyle = '#28283c'; g.fillRect(735, 515, 440, 36); text(s.wind[0], 755, 533, 20); text(s.wind[1], 1095, 533, 20); }
  };
}`;
const LENGTH = MATCH.reduce((a, [s]) => a + s, 0);

(async () => {
  const server = start();
  let browser;
  try {
    await ready();
    browser = await chromium.launch({ channel: 'chromium', args: ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required'] });
    const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1300, height: 950 } })).newPage(), errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    if (process.env.UI_DEBUG) page.on('console', m => console.log('  page:', m.text()));
    await page.route('https://www.youtube.com/embed/**', r => r.fulfill({ contentType: 'text/html', body: `<body style="margin:0;background:#000"><canvas width="1280" height="720" style="display:block;width:100vw;height:100vh"></canvas><script>
      const draw = (${drawer})(${JSON.stringify(MATCH)}, ${JSON.stringify(LEFT)}, ${JSON.stringify(RIGHT)}), g = document.querySelector('canvas').getContext('2d');
      let from = performance.now();
      const now = () => (performance.now() - from) / 1000;
      setInterval(() => { draw(g, now()); parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: { currentTime: now(), playerState: 1, playbackRate: 1 } }), '*'); }, 100);
      addEventListener('message', e => { const d = JSON.parse(e.data); if (d.func === 'seekTo') from = performance.now() - d.args[0] * 1000; });
    </script>` }));
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.click('[data-tab=watch]');
    const paste = f => fs.readFileSync(`${__dirname}/fixtures/${f}.txt`, 'utf8');

    // Links that can't work say why.
    for (const [link, why] of [['https://vimeo.com/1', /isn’t a YouTube link/], ['https://www.youtube.com/@someone', /No video in that link/]]) {
      await page.fill('#watch-link', link); await page.press('#watch-link', 'Enter');
      assert.match(await page.innerText('#watch-says'), why);
    }

    // ---- a video file, with the left team given and the right one learned from the screen ----
    const video = Buffer.from(await page.evaluate(async ([source, match, L, R, length]) => {
      const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
      const g = c.getContext('2d'), draw = eval(source)(match, L, R), rec = new MediaRecorder(c.captureStream(10), { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 6e6 }), parts = [];
      rec.ondataavailable = e => parts.push(e.data);
      const done = new Promise(ok => { rec.onstop = ok; }), t0 = performance.now();
      rec.start(1000);
      await new Promise(ok => { const i = setInterval(() => { const t = (performance.now() - t0) / 1000; draw(g, t); if (t > length) { clearInterval(i); ok(); } }, 60); });
      rec.stop(); await done;
      const b = new Uint8Array(await new Blob(parts).arrayBuffer());
      let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
      return btoa(s);
    }, [drawer, MATCH, LEFT, RIGHT, LENGTH]), 'base64');
    await page.fill('#watch-left', paste('team-mine'));
    await page.setInputFiles('#watch-file', { name: 'match.webm', mimeType: 'video/webm', buffer: video });
    const middle = re => page.waitForFunction(s => new RegExp(s).test(document.querySelector('.watch-m').textContent), re, { timeout: 40000 });
    const bar = async () => { const [l, r] = [await page.innerText('.watch-l'), await page.innerText('.watch-r')].map(x => parseInt(x)); assert.equal(l + r, 100); return l; };
    await middle('^Turn 1$');
    const first = await bar();
    await middle('^Turn 2$'); await middle('^Turn 3$');
    const last = await bar();
    if (process.env.UI_DEBUG) console.log('  bar', first, last);
    assert.ok(last < 50, `a Pokémon and tailwind down is behind: ${last}`);
    const mons = side => page.$$eval(`.watch-side.${side} .watch-mon`, x => x.map(m => m.title));
    assert.deepEqual(await mons('left'), ['Charizard: fainted', 'Kingambit: not seen yet', 'Incineroar: 45% brn', 'Sneasler: not seen yet', 'Rillaboom: 100%', 'Basculegion: not seen yet']);
    assert.deepEqual((await mons('right')).sort(), ['Farigiraf: 78%', 'Gholdengo: 31%', 'Whimsicott: fainted']);
    await page.waitForFunction(() => document.querySelectorAll('.watch-side p b').length >= 4, null, { timeout: 20000 });
    assert.match(await page.innerText('#watch-note'), /estimate.*guesses the right side’s sets/);
    if (process.env.KEEP) await page.locator('#tab-watch').screenshot({ path: process.env.KEEP });

    // Back to turn 1 by moving the video: what was worked out is there at once, and the turns aren't counted twice.
    await page.$eval('#watch-video video', v => { v.currentTime = 3; });
    await middle('^Turn 1$');
    assert.equal(await page.$$eval('#watch-graph svg text.eg-axis', x => x.map(t => t.textContent).slice(-3).join()), '1,2,3');
    // The other team's sheet arrives: same turn, no longer a guess.
    await page.$eval('#watch-video video', v => { v.currentTime = 14; });
    await middle('^Turn 3$');
    await page.$eval('#watch-video video', v => v.pause());
    await page.fill('#watch-right', paste('team-opp'));
    await page.waitForFunction(() => !/guesses/.test(document.querySelector('#watch-note').textContent), null, { timeout: 20000 });
    assert.equal((await mons('right')).filter(x => /fainted|31%|78%/.test(x)).length, 3);
    await page.click('#watch-board');
    await page.waitForSelector('#board-card:not(.hidden)');
    assert.match(await page.innerText('#board-card .notice'), /^Turn 3 of the match/);
    assert.equal(await page.inputValue('#turn'), '3');
    assert.equal(await page.inputValue('#opp-paste').then(t => /Gholdengo @ Leftovers/.test(t)), true);

    // ---- YouTube: the tab is shared, and only the player is looked at ----
    await page.click('[data-tab=watch]');
    await page.fill('#watch-link', 'https://youtu.be/abcdefghijk?t=1m'); await page.press('#watch-link', 'Enter');
    assert.match(await page.getAttribute('#watch-video iframe', 'src'), /embed\/abcdefghijk\?.*start=60/);
    await page.click('#watch-start');
    await page.waitForSelector('#watch-ask.hidden', { state: 'attached' });
    await middle('^Turn 3$');
    assert.equal((await mons('left')).filter(x => /fainted|45% brn/.test(x)).length, 2);
    if (process.env.KEEP) await page.locator('#tab-watch').screenshot({ path: process.env.KEEP.replace('.png', '-yt.png') });
    // Back by the graph.
    assert.equal(await page.$$eval('#watch-graph svg text.eg-axis', x => x.map(t => t.textContent).slice(-3).join()), '1,2,3');
    const svg = page.locator('#watch-graph svg'), g = await svg.boundingBox();
    await svg.click({ position: { x: g.width * 0.035, y: g.height / 2 } });
    await middle('^Turn 1$');
    assert.deepEqual(errors, []);
    console.log(`Watch test passed (${SITE ? 'web build' : 'local app'}).`);
  } catch (e) {
    if (browser && process.env.KEEP) { const p = browser.contexts()[0]?.pages()[0]; console.log(await p?.evaluate(() => [document.querySelector('.watch-m').textContent, document.querySelector('#watch-says').textContent, document.querySelector('#watch-note').textContent, document.querySelector('#watch-sides').innerText, document.querySelector('#watch-who').innerText].join('\n--\n')).catch(() => '')); await p?.screenshot({ path: process.env.KEEP.replace('.png', '-fail.png'), fullPage: true }).catch(() => {}); }
    throw e;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})().catch(e => { console.error(e); process.exit(1); });
