// Browser test of the Watch page: node test/watch.cjs, or with --site <dir> on the web build. Its two parts run side
// by side; --one-by-one runs them in turn.
// Draws a match as the spectator's screen shows it (nobody's video is needed), first as a video file, then as the
// picture of a stand-in for YouTube's player, whose tab is really shared and cropped by the browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Watch test skipped: Playwright is not installed.'); process.exit(0); }
const { base, SITE, start, ready } = require('./serve.cjs');

/** Seconds, then the screen: two Pokémon a side as [name, HP, status], who has fainted or been out, and conditions; or a line the game writes. */
const LEFT = ['Charizard', 'Incineroar', 'Rillaboom', 'Sneasler', 'Kingambit', 'Basculegion'], RIGHT = ['Gholdengo', 'Whimsicott', 'Farigiraf', 'Charizard', 'Incineroar', 'Basculegion'];
const MATCH = [
  [1, null],
  [3, { slots: [['Charizard', 100], ['Incineroar', 100], ['Whimsicott', 100], ['Farigiraf', 100]], left: {}, right: {} }],
  [1, { say: ['The opposing Whimsicott used Tailwind!'] }],
  [1, { say: ['Charizard used Heat Wave!'] }],
  [1, { say: ['Incineroar used Flare Blitz!'] }],
  [1, { say: ['The opposing Whimsicott fainted!'], banner: ['Farigiraf’s', 'Armor Tail'] }],
  [1, { say: ['The opposing Farigiraf used Nasty Plot!'] }],
  [1, { say: ['The opposing Farigiraf’s Sp. Atk rose sharply!'] }],
  [1, { say: ['The opposing Farigiraf’s Sp. Def rose sharply!'] }],
  [3, { slots: [['Charizard', 62], ['Incineroar', 45, 'brn'], ['Gholdengo', 100], ['Farigiraf', 78]], left: {}, right: { Whimsicott: 0 }, field: ['Rain', '4/5'], wind: ['Tailwind', '3/4'] }],
  [1, { say: ['The opposing Gholdengo used Make It Rain!'] }],
  [1, { say: ['The opposing Gholdengo’s Sp. Atk fell!'] }],
  [1, { say: ['Charizard fainted!'] }],
  [1, { say: ['The opposing Gholdengo restored its health', 'using its Sitrus Berry!'] }],
  [3, { slots: [['Rillaboom', 100], ['Incineroar', 45, 'brn'], ['Gholdengo', 31], ['Farigiraf', 78]], left: { Charizard: 0 }, right: { Whimsicott: 0 }, field: ['Rain', '3/5'], wind: ['Tailwind', '2/4'] }],
];
/** Two games to their end: one by the last faint, one by a forfeit. */
const FRESH = { slots: [['Rillaboom', 100], ['Incineroar', 100], ['Gholdengo', 100], ['Whimsicott', 100]], left: {}, right: {} };
const ENDS = [
  [3, FRESH],
  [1, { say: ['Rillaboom used Wood Hammer!'] }],
  [1, { say: ['The opposing Whimsicott fainted!'] }],
  [1, { say: ['Incineroar used Flare Blitz!'] }],
  [1, { say: ['The opposing Gholdengo fainted!'] }],
  [3, { slots: [['Rillaboom', 60], ['Incineroar', 45], ['Farigiraf', 20], ['Basculegion', 30]], left: {}, right: { Whimsicott: 0, Gholdengo: 0 } }],
  [1, { say: ['Rillaboom used Wood Hammer!'] }],
  [1, { say: ['The opposing Basculegion fainted!'] }],
  [1, { say: ['Incineroar used Flare Blitz!'] }],
  [1, { say: ['The opposing Farigiraf fainted!'] }],
  [2, null],
  [3, { ...FRESH, slots: [['Charizard', 100], ['Incineroar', 100], ['Farigiraf', 100], ['Whimsicott', 100]] }],
  [1, { say: ['Charizard used Heat Wave!'] }],
  [1, { say: ['The battle has ended due to a forfeit.'] }],
];

/** Runs in the page: the screen `t` seconds in. */
const drawer = `(match, LEFT, RIGHT) => {
  const COLOURS = { fnt: '#e82860', brn: '#f08020', slp: '#50a0f0', par: '#f0d020' };
  const round = (g, x, y, r, mark) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.fillStyle = '#20204a'; g.beginPath(); g.arc(x, y, r * 1.1, 0, 7); g.fill(); g.fillStyle = COLOURS[mark]; g.beginPath(); g.arc(x, y, r * 0.65, 0, 7); g.fill(); };
  const at = t => { for (const [s, screen] of match) { if (t < s) return screen; t -= s; } return match.at(-1)[1]; };
  return (g, t, moves = t) => {
    g.setTransform(g.canvas.width / 1280, 0, 0, g.canvas.height / 720, 0, 0);
    g.fillStyle = '#3c5a78'; g.fillRect(0, 0, 1280, 720);
    g.fillStyle = '#46688a'; g.fillRect((moves * 200) % 1100, 250, 180, 180); // something moves
    const s = at(t);
    if (!s) return;
    g.textBaseline = 'middle';
    const text = (w, x, y, size) => { g.fillStyle = '#fff'; g.font = '600 ' + size + 'px "Trebuchet MS", Arial, sans-serif'; g.fillText(w, x, y); };
    if (s.say) {
      s.say.forEach((w, i) => text(w, 206, 547 + 43 * i, 24));
      if (s.banner) { g.fillStyle = '#20203c'; g.fillRect(930, 256, 340, 70); g.textAlign = 'right'; s.banner.forEach((w, i) => text(w, 1173, 278 + 31 * i, 23)); g.textAlign = 'left'; }
      return;
    }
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
/** The middle of each turn, in seconds. The video is taken there and held, so that a slow machine sees every turn. */
const middleOf = (test, match = MATCH) => match.map(([s, screen], i) => test(screen) && match.slice(0, i).reduce((a, [x]) => a + x, 0) + s / 2).filter(Boolean);
const TURNS = middleOf(s => s?.slots), LINES = middleOf(s => s?.say);

/** What both parts look at on the page. */
const looks = page => ({
  middle: re => page.waitForFunction(s => new RegExp(s).test(document.querySelector('.watch-m').textContent), re, { timeout: 120000 }).catch(async e => { throw new Error(`${await page.innerText('.watch-m')}, not ${re}; ${await page.innerText('#watch-note')}`, { cause: e }); }),
  mons: side => page.$$eval(`.watch-side.${side} .watch-mon`, x => x.map(m => m.title)),
  paste: f => fs.readFileSync(`${__dirname}/fixtures/${f}.txt`, 'utf8'),
});
/** A page of its own, in a browser of its own, for each part: they run side by side. */
async function part(name, run) {
  let browser;
  try {
    browser = await chromium.launch({ channel: 'chromium', args: ['--auto-accept-this-tab-capture', '--autoplay-policy=no-user-gesture-required'] });
    const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1300, height: 950 } })).newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.stack || String(e)));
    if (process.env.UI_DEBUG) page.on('console', m => console.log('  page:', m.text()));
    // BUILT_IN=1: as where the Engine project's simulator isn't built.
    if (process.env.BUILT_IN) await page.route('**/engine/features.json', r => r.fulfill({ status: 204 }));
    await page.route('https://www.youtube.com/embed/**', r => r.fulfill({ contentType: 'text/html', body: `<body style="margin:0;background:#000"><canvas width="1280" height="720" style="display:block;width:100vw;height:100vh"></canvas><script>
      const draw = (${drawer})(${JSON.stringify(/endofgame/.test(r.request().url()) ? ENDS : MATCH)}, ${JSON.stringify(LEFT)}, ${JSON.stringify(RIGHT)}), g = document.querySelector('canvas').getContext('2d');
      window.state = 2; window.at = window.picture = ${/endofgame/.test(r.request().url()) ? 1.5 : TURNS[0]}; // held there; something on the screen keeps moving, as in a battle
      setInterval(() => { draw(g, picture, performance.now() / 1000); parent?.postMessage(JSON.stringify({ event: 'infoDelivery', info: { currentTime: at, playerState: state, playbackRate: 1 } }), '*'); }, 100);
      addEventListener('message', e => { const d = JSON.parse(e.data); if (d.func === 'seekTo') at = picture = d.args[0]; });
    </script>` }));
    await page.goto(base + '/');
    await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
    await page.selectOption('#format', 'gen9championsvgc2026regmc');
    await page.click('[data-tab=watch]');
    await run(page, errors);
    assert.deepEqual(errors, []);
  } catch (e) {
    if (browser && process.env.KEEP) { const p = browser.contexts()[0]?.pages()[0]; console.log(await p?.evaluate(() => [document.querySelector('.watch-m').textContent, document.querySelector('#watch-says').textContent, document.querySelector('#watch-note').textContent, document.querySelector('#watch-sides').innerText, document.querySelector('#watch-who').innerText].join('\n--\n')).catch(() => '')); await p?.screenshot({ path: process.env.KEEP.replace('.png', `-fail-${name}.png`), fullPage: true }).catch(() => {}); }
    throw e;
  } finally { if (browser) await browser.close(); }
}

async function videoFile(page, errors) {
  const { middle, mons, paste } = looks(page);
  // A side with only one play left gets no value from the engine, and the bar must not break.
  assert.deepEqual(await page.evaluate('[[{ value: 0.6 }, { value: 0.2 }], [{ value: 0.25 }, { forced: true }], [{ forced: true }, { value: 0.25 }], [{}, {}]].map(Watch.chance).map(x => x && Math.round(x))'), [70, 25, 75, null]);
  // Links that can't work say why.
  for (const [link, why] of [['https://vimeo.com/1', /isn’t a YouTube link/], ['https://www.youtube.com/@someone', /No video in that link/]]) {
    await page.fill('#watch-link', link); await page.press('#watch-link', 'Enter');
    assert.match(await page.innerText('#watch-says'), why);
  }

  // ---- a video file, with the left team given and the right one learned from the screen ----
  // A busy computer can leave a screen out of the recording, or be stuck on the last picture after a jump. That says
  // nothing about the page, so the test makes sure that the video shows what was drawn.
  await page.evaluate(([source, match, L, R]) => {
    const W = 640, H = 110, small = () => { const c = document.createElement('canvas'); c.width = W; c.height = 360; return c.getContext('2d', { willReadFrequently: true }); }, draw = eval(source)(match, L, R);
    // Only the lower part: nothing moves there. Lines of text differ by few pixels, some by one word, so it isn't enough
    // to look like the screen that is meant: it must look more like it than like any other of the match.
    const low = g => g.getImageData(0, 250, W, H).data, seen = small(), starts = match.map((_, i) => match.slice(0, i).reduce((a, [s]) => a + s, 0));
    const screens = starts.map((s, i) => { const g = small(); draw(g, s + match[i][0] / 2); return low(g); });
    window.shows = (v, t) => {
      seen.drawImage(v, 0, 0, W, 360);
      const a = low(seen), off = screens.map(b => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 60) n++; return n; }), is = starts.findLastIndex(s => s <= t);
      return off[is] < 0.01 * a.length && off.every((n, i) => i === is || n > off[is]);
    };
    window.jump = async (v, t) => { for (let k = 0; k < 4; k++) { v.pause(); v.currentTime = t + k / 50; for (let i = 0; i < 40; i++) { await new Promise(ok => { setTimeout(ok, 50); }); if (!v.seeking && shows(v, t)) return true; } } return false; };
  }, [drawer, MATCH, LEFT, RIGHT]);
  const record = async () => Buffer.from(await page.evaluate(async ([source, match, L, R, length]) => {
    const c = document.createElement('canvas'); c.width = 1280; c.height = 720;
    const g = c.getContext('2d'), draw = eval(source)(match, L, R), rec = new MediaRecorder(c.captureStream(4), { mimeType: 'video/webm;codecs=vp8', videoBitsPerSecond: 6e6 }), parts = [];
    rec.ondataavailable = e => parts.push(e.data);
    const done = new Promise(ok => { rec.onstop = ok; }), t0 = performance.now(), drawing = setInterval(() => draw(g, (performance.now() - t0) / 1000), 100);
    // A busy computer writes the recording late, so go on (on the last screen) until all of it is really there.
    const written = () => new Promise(ok => {
      const v = document.createElement('video'), url = URL.createObjectURL(new Blob(parts)), end = () => { URL.revokeObjectURL(url); ok(v.duration); };
      v.onerror = () => { URL.revokeObjectURL(url); ok(0); };
      v.onloadedmetadata = () => { if (isFinite(v.duration)) end(); else { v.ondurationchange = () => { if (isFinite(v.duration)) end(); }; v.currentTime = 1e6; } };
      v.src = url;
    });
    rec.start(500);
    const wait = ms => new Promise(ok => { setTimeout(ok, ms); });
    await wait(length * 1000);
    while (performance.now() - t0 < 90000 && await written() < length) await wait(1000);
    clearInterval(drawing); rec.stop(); await done;
    const b = new Uint8Array(await new Blob(parts).arrayBuffer());
    let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode(...b.subarray(i, i + 32768));
    return btoa(s);
  }, [drawer, MATCH, LEFT, RIGHT, LENGTH]), 'base64');
  const missing = video => page.evaluate(async ([b64, times]) => {
    const v = document.createElement('video'), out = []; v.muted = true; v.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))]));
    await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('the recording doesn’t play')); });
    for (const t of times) if (!await jump(v, t)) out.push(t);
    URL.revokeObjectURL(v.src);
    return out;
  }, [video.toString('base64'), [...TURNS, ...LINES]]);
  let video, gone;
  for (let k = 0; k < 3; k++) { video = await record(); gone = await missing(video); if (!gone.length) break; console.log(`  recorded again: nothing of ${gone.join(', ')} s`); }
  assert.deepEqual(gone, [], 'this computer is too busy to record the test’s video');
  await page.fill('#watch-left', paste('team-mine'));
  await page.setInputFiles('#watch-file', { name: 'match.webm', mimeType: 'video/webm', buffer: video });
  const bar = async () => { const [l, r] = [await page.innerText('.watch-l'), await page.innerText('.watch-r')].map(x => parseInt(x)); assert.equal(l + r, 100); return l; };
  const hold = async t => assert.ok(await page.$eval('#watch-video video', (v, t) => jump(v, t), t), `the video never showed ${t} s`);
  await page.waitForFunction(() => document.querySelector('#watch-video video').readyState > 1);
  await hold(TURNS[0]); await middle('^Turn 1$');
  const first = await bar();
  // The lines in between, one by one.
  const listen = async (from, to) => {
    for (const t of LINES.filter(t => t > from && t < to)) {
      await hold(t);
      const said = MATCH.map((x, i) => [x[1], MATCH.slice(0, i + 1).reduce((a, [s]) => a + s, 0)]).find(([, end]) => end > t)[0].say.join(' ').replace(/[^a-z]/gi, '');
      await page.waitForFunction(w => document.querySelector('#watch-heard').textContent.replace(/[^a-z]/gi, '').includes(w), said.slice(0, 40), { timeout: 20000 }).catch(async e => { throw new Error(`not read: ${said}; last ${await page.innerText('#watch-heard')}`, { cause: e }); });
    }
  };
  await listen(TURNS[0], TURNS[1]); await hold(TURNS[1]); await middle('^Turn 2$');
  const notes = side => page.$$eval(`.watch-side.${side} .watch-notes li`, x => x.map(l => l.textContent));
  assert.deepEqual(await notes('right'), ['Farigiraf −1 Atk, +2 SpA, +2 SpD']);
  await listen(TURNS[1], TURNS[2]); await hold(TURNS[2]); await middle('^Turn 3$');
  assert.deepEqual((await notes('right')).sort(), ['Farigiraf −1 Atk, +2 SpA, +2 SpD', 'Gholdengo −1 SpA, Sitrus Berry used up']);
  const last = await bar();
  if (process.env.UI_DEBUG) console.log('  bar', first, last);
  assert.ok(last < 50, `a Pokémon and tailwind down is behind: ${last}`);
  assert.deepEqual(await mons('left'), ['Charizard: fainted', 'Kingambit: not seen yet', 'Incineroar: 45% brn', 'Sneasler: not seen yet', 'Rillaboom: 100%', 'Basculegion: not seen yet']);
  assert.deepEqual((await mons('right')).sort(), ['Farigiraf: 78%', 'Gholdengo: 31%', 'Whimsicott: fainted']);
  await page.waitForFunction(() => document.querySelectorAll('.watch-side p b').length >= 4, null, { timeout: 20000 });
  assert.match(await page.innerText('#watch-note'), /estimate.*guesses the right side’s sets/);
  // The match so far: where it turned and why, and chess.com's marks on the plays that could be made out.
  // Marks are Dragonite's; the turning points are there with the built-in search too.
  const marks = await page.evaluate('!!S.rustAvailable');
  await page.waitForFunction(marks => document.querySelectorAll('.turning > li').length >= 1 && (!marks || document.querySelectorAll('.watch-plays .grade').length >= 1), marks, { timeout: 60000 });
  const turning = await page.innerText('.turning'), plays = marks ? await page.innerText('.watch-plays') : '';
  if (process.env.UI_DEBUG) console.log(turning, '\n', plays);
  assert.match(turning, /Turn [12] .*\n?.*The (left|right) side .*: \d+% → \d+%/);
  assert.match(turning, /Charizard fainted to Gholdengo’s Make It Rain|Whimsicott fainted to Incineroar’s Flare Blitz/);
  assert.doesNotMatch(turning, /wins|100%$/m, 'nobody has won yet');
  if (marks) { assert.match(plays, /Whimsicott: Tailwind/); assert.doesNotMatch(plays, /Mega Evolve/, 'nobody Mega Evolved'); }
  // Charizard didn't Mega Evolve, which the engine's search leaves out: it goes back to that play once it has time.
  if (marks && await page.evaluate("S.rustOps.includes('plays')")) {
    await page.waitForFunction(() => /Charizard: Heat Wave/.test(document.querySelector('.watch-plays tr:nth-child(2) td:nth-child(2)')?.textContent || ''), null, { timeout: 90000 }).catch(async e => { throw new Error(`the left side's first turn was never marked: ${await page.innerText('#watch-recap')}`, { cause: e }); });
    if (process.env.UI_DEBUG) console.log(await page.innerText('.watch-plays'));
  }
  if (!marks) assert.equal(await page.locator('.watch-recap .grade').count(), 0);
  if (process.env.KEEP) await page.locator('#tab-watch').screenshot({ path: process.env.KEEP });

  // ---- corrections: turn 3 isn't one; turn 2's HP was another; and what the left side did in it ----
  const axis = () => page.$$eval('#watch-graph svg text.eg-axis', x => x.map(t => t.textContent).filter(t => /^[1-9]$/.test(t)).join());
  const drawn = turns => page.waitForFunction(w => [...document.querySelectorAll('#watch-graph svg text.eg-axis')].map(t => t.textContent).filter(t => /^[1-9]$/.test(t)).join() === w, turns, { timeout: 20000 }).catch(async e => { throw new Error(`turns ${await axis()}, not ${turns}: ${await page.innerText('#watch-fix')}`, { cause: e }); });
  const incineroar = text => page.waitForFunction(w => document.querySelector('.watch-side.left').innerHTML.includes(`Incineroar: ${w}`), text, { timeout: 20000 }).catch(async e => { throw new Error(`${await mons('left')}, not ${text}; ${await page.innerText('#watch-fix')}`, { cause: e }); });
  await page.click('#watch-correct'); await page.waitForSelector('.fix h3', { timeout: 8000 }).catch(async e => { throw new Error(`no form: ${await page.innerText('#watch-fix')}; ${errors}`, { cause: e }); });
  if (process.env.KEEP) await page.locator('.fix').screenshot({ path: process.env.KEEP.replace('.png', '-fix.png') });
  await page.click('.fix [data-do=join]'); await drawn('1,2');
  await page.waitForTimeout(3000); // the screen is still there, and is read again
  assert.equal(await axis(), '1,2', 'the same screen makes no new turn');
  await page.click('.fix-done button'); await drawn('1,2,3'); await middle('^Turn 3$');
  await page.locator('.watch-plays [data-turn="1"], .turning [data-turn="1"], #watch-graph').first().waitFor();
  await hold(TURNS[1]); await middle('^Turn 2$');
  await page.click('#watch-correct'); await page.waitForSelector('.fix h3');
  await page.fill('[aria-label="Incineroar: HP in percent"]', '75'); await page.click('.fix .primary');
  await incineroar('75% brn'); await drawn('1,2,3');
  // The next turn reads the same wrong HP; and winding back and forth keeps the correction.
  await hold(TURNS[2]); await middle('^Turn 3$'); await incineroar('75% brn');
  await hold(TURNS[0]); await middle('^Turn 1$'); await incineroar('100%');
  await hold(TURNS[1]); await middle('^Turn 2$'); await incineroar('75% brn');
  await page.waitForTimeout(2500); await incineroar('75% brn'); await drawn('1,2,3');
  await page.click('#watch-correct'); await page.waitForSelector('.fix h3');
  await page.selectOption('.fix-play:has(b:text-is("Incineroar")) select', 'move:throatchop');
  await page.selectOption('.fix-play:has(b:text-is("Incineroar")) .fix-aim select', '1:Gholdengo');
  await page.selectOption('.fix-play:has(b:text-is("Charizard")) select', 'move:heatwave');
  if (process.env.KEEP) {
    await page.locator('.fix').screenshot({ path: process.env.KEEP.replace('.png', '-fix2.png') });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.fix').screenshot({ path: process.env.KEEP.replace('.png', '-phone.png') });
    await page.setViewportSize({ width: 1300, height: 950 });
  }
  await page.click('.fix .primary'); await page.waitForSelector('.fix-done');
  if (marks && await page.evaluate("S.rustOps.includes('plays')")) await page.waitForFunction(() => /Throat Chop → Gholdengo/.test(document.querySelector('.watch-plays tr:nth-child(3) td:nth-child(2)')?.textContent || ''), null, { timeout: 90000 }).catch(async e => { throw new Error(`the play filled in was never marked: ${await page.innerText('#watch-recap')}`, { cause: e }); });
  if (process.env.KEEP) await page.locator('#tab-watch').screenshot({ path: process.env.KEEP.replace('.png', '-fixed.png') });
  await page.click('#watch-correct'); await page.click('.fix [data-do=back]'); await incineroar('45% brn');
  await drawn('1,2,3');
  await hold(TURNS[2]); await middle('^Turn 3$'); await incineroar('45% brn');
  // Another Pokémon than the one that was read, on the side without a sheet: in the turn before, too.
  const right = who => page.waitForFunction(w => document.querySelector('.watch-side.right').innerHTML.includes(w), who, { timeout: 20000 }).catch(async e => { throw new Error(`${await mons('right')}, not ${who}; ${await page.innerText('#watch-fix')}`, { cause: e }); });
  const whoIs = page.locator('[aria-label="Right side, who is out"]').first();
  await page.click('#watch-correct'); await whoIs.fill('Nobody'); await page.click('.fix .primary');
  assert.match(await page.innerText('.fix-says'), /No Pokémon is called “Nobody”/);
  await whoIs.fill('Kingambit'); await page.click('.fix .primary'); await right('Kingambit: 31%');
  await hold(TURNS[1]); await middle('^Turn 2$'); await right('Kingambit: 100%');
  await page.click('.fix-done button'); await right('Gholdengo: 100%');
  await hold(TURNS[2]); await middle('^Turn 3$'); await right('Gholdengo: 31%');

  // Back to turn 1 by moving the video: what was worked out is there at once, and the turns aren't counted twice.
  await hold(TURNS[0]);
  await middle('^Turn 1$');
  assert.deepEqual(await notes('right'), []);
  assert.equal(await page.$$eval('#watch-graph svg text.eg-axis', x => x.map(t => t.textContent).slice(-3).join()), '1,2,3');
  // The other team's sheet arrives: same turn, no longer a guess.
  await hold(TURNS[2]);
  await middle('^Turn 3$');
  await page.fill('#watch-right', paste('team-opp'));
  await page.waitForFunction(() => !/guesses/.test(document.querySelector('#watch-note').textContent), null, { timeout: 20000 });
  assert.equal((await mons('right')).filter(x => /fainted|31%|78%/.test(x)).length, 3);
  assert.equal((await notes('right')).length, 2, 'what was read stays when the sheet comes');
  await page.click('#watch-board');
  await page.waitForSelector('#board-card:not(.hidden)');
  assert.match(await page.innerText('#board-card .notice'), /^Turn 3 of the match/);
  assert.equal(await page.inputValue('#turn'), '3');
  assert.equal(await page.inputValue('#opp-paste').then(t => /Gholdengo @ Leftovers/.test(t)), true);

}

async function youtube(page) {
  const { middle, mons, paste } = looks(page);
  await page.fill('#watch-left', paste('team-mine')); await page.fill('#watch-right', paste('team-opp'));
  // ---- YouTube: the tab is shared, and only the player is looked at ----
  await page.fill('#watch-link', 'https://youtu.be/abcdefghijk?t=1m'); await page.press('#watch-link', 'Enter');
  assert.match(await page.getAttribute('#watch-video iframe', 'src'), /embed\/abcdefghijk\?.*start=60/);
  /** Move the player there, with its picture so many ms late, as while it loads. */
  const show = async (t, late = 0) => { for (const f of page.frames()) if (/youtube/.test(f.url())) await f.evaluate(([t, late]) => { window.at = t; window.state = 2; setTimeout(() => { window.picture = t; }, late); }, [t, late]); };
  await page.click('#watch-start');
  await page.waitForSelector('#watch-ask.hidden', { state: 'attached' }).catch(async e => { throw new Error(`the eval bar didn’t start: ${await page.innerText('#watch-says') || 'no message'}`, { cause: e }); });
  for (const [i, t] of TURNS.entries()) { await show(t, i === 1 ? 9000 : 0); await middle(`^Turn ${i + 1}$`); }
  assert.equal((await mons('left')).filter(x => /fainted|45% brn/.test(x)).length, 2);
  if (process.env.KEEP) await page.locator('#tab-watch').screenshot({ path: process.env.KEEP.replace('.png', '-yt.png') });
  // Back by the graph.
  assert.equal(await page.$$eval('#watch-graph svg text.eg-axis', x => x.map(t => t.textContent).slice(-3).join()), '1,2,3');
  const svg = page.locator('#watch-graph svg'), g = await svg.boundingBox();
  await svg.click({ position: { x: g.width * 0.035, y: g.height / 2 } });
  await middle('^Turn 1$');

  // ---- how a game ended: read, asked, corrected, and over a match ----
  await page.fill('#watch-link', 'https://youtu.be/endofgame01'); await page.press('#watch-link', 'Enter');
  await page.click('#watch-start'); await page.waitForSelector('#watch-ask.hidden', { state: 'attached' });
  const result = re => page.waitForFunction(s => new RegExp(s).test(document.querySelector('#watch-result').innerText.replace(/\s+/g, ' ')), re, { timeout: 30000 }).catch(async e => { throw new Error(`${await page.innerText('#watch-result') || 'no result'}, not ${re}; ${await page.innerText('.watch-m')}; ${await page.innerText('#watch-note')}`, { cause: e }); });
  const over = async (from, to) => { for (const t of middleOf(s => s?.say, ENDS).filter(t => t > from && t < to)) { await show(t); const w = ENDS.map((x, i) => [x[1], ENDS.slice(0, i + 1).reduce((a, [s]) => a + s, 0)]).find(([, end]) => end > t)[0].say[0].replace(/[^a-z]/gi, ''); await page.waitForFunction(w => document.querySelector('#watch-heard').textContent.replace(/[^a-z]/gi, '').includes(w), w.slice(0, 30), { timeout: 20000 }); } };
  const [one, two, next] = middleOf(s => s?.slots, ENDS), forfeit = middleOf(s => s?.say, ENDS).at(-1);
  await middle('^Turn 1$');
  // Asked only now: right after loading, the page hasn't looked for the engine yet.
  const marks = await page.evaluate('!!S.rustAvailable');
  // The guided review below needs a mistake to ask about, whatever the engine thinks of this game's first turn.
  await page.evaluate(() => {
    const ask = api, run = runJob;
    api = async (path, body) => { const r = await ask(path, body); if (path === '/api/grade' && body.opening && body.did.some(d => d.side === 0 && d.kind === 'move')) r.mark = { labels: body.did.map(d => `${d.species}: ${d.move}`), best: ['x'], ...r.mark, grade: 'blunder', cost: 30 }; return r; };
    runJob = async (path, body, ...rest) => {
      const g = await run(path, body, ...rest);
      if (path !== '/api/jobs/guided-watch') return g;
      window.looked = { turns: body.turns.length, checked: g.checked };
      const play = (score, ok, played, ...labels) => ({ labels, score, ok, played, human: 5 }), a = play(60, true, false, 'Incineroar: Fake Out → Gholdengo', 'Rillaboom: Protect'), b = play(30, false, true, 'Incineroar: Flare Blitz → Gholdengo', 'Rillaboom: Wood Hammer → Whimsicott');
      // Of a match, one from each game.
      const made = (body.turns[0].game ? body.turns : body.turns.slice(0, 1)).map((t, i) => ({ turn: t.turn, ...(t.game ? { game: t.game } : {}), options: [a, b], best: a.labels, played: b.labels, fix: a.labels, cost: 30 - i, grade: 'blunder', themes: [{ kind: 'move', text: 'Picked a weaker move' }], facts: [], likely: [] }));
      return g.stops.length >= made.length ? g : { ...g, dropped: 0, stops: made, focus: made[0].game ? { text: 'Picked a weaker move', turns: made.map(m => m.turn), games: made.map(m => m.game) } : null };
    };
  });
  await over(one, two); await show(two); await middle('^Turn 2$');
  assert.equal(await page.innerText('#watch-result'), ''); assert.ok(await page.isVisible('#watch-over'));
  // Both sheets are there, so what hit whom for how much says something about the stat points, and the engine is told.
  const known = re => page.waitForFunction(s => new RegExp(s).test(document.querySelector('#watch-points').textContent.replace(/\s+/g, ' ')), re, { timeout: 60000 }).catch(async e => { throw new Error(`stat points: ${await page.textContent('#watch-points') || 'nothing'}, not ${re}`, { cause: e }); });
  await known('^Stat points from (one hit or turn order|\\d+ hits)');
  // Not with the mouse: the story above it still grows, and would push it away from under the pointer.
  await page.focus('#watch-points summary'); await page.keyboard.press('Enter');
  assert.match(await page.innerText('#watch-points'), /Left[^]*Right[^]*Use what the match shows/);
  if (process.env.KEEP) await page.locator('#watch-points').screenshot({ path: process.env.KEEP.replace('.png', '-points.png') });
  const tick = () => page.$eval('#watch-points input', x => x.click());
  await tick(); await known('^Stat points Use what'); await middle('^Turn 2$');
  await tick(); await known('^Stat points from'); await middle('^Turn 2$');
  // Only a player that is all in sight is read.
  await page.$eval('#watch-video', v => v.scrollIntoView({ block: 'center' }));
  await over(two, next); await middle('^Left won$');
  await result('^The left side won in turn 2, with 4 Pokémon left\\. Farigiraf fainted to .*Incineroar’s Flare Blitz\\. Not right\\?$');
  assert.equal(await page.innerText('.watch-l'), '100%');
  assert.ok(!await page.isVisible('#watch-over') && await page.isDisabled('#watch-correct'));
  assert.match(await page.textContent('#watch-graph svg'), /won/);
  // The last turn has its marks like the others.
  if (marks) await page.waitForFunction(() => /Wood Hammer/.test(document.querySelector('.watch-plays tr:nth-child(3) td:nth-child(2)')?.textContent || ''), null, { timeout: 90000 }).catch(async e => { throw new Error(`the last turn was never marked: ${await page.innerText('#watch-recap')}`, { cause: e }); });
  if (process.env.KEEP) await page.locator('#tab-watch').screenshot({ path: process.env.KEEP.replace('.png', '-end.png') });
  // ---- a guided review of it: nothing gives the answer away until one is chosen, and then everything is back ----
  if (marks) {
    // By keyboard: a click while the page still scrolls lands elsewhere.
    const guided = async () => { await page.focus('#watch-guided'); await page.keyboard.press('Enter'); await page.waitForSelector('#watch-coach [data-side]'); };
    await guided();
    const hidden = () => page.$$eval('.watch-bar, #watch-graph, #watch-recap, .watch-tools, #watch-result, .watch-last', x => x.every(e => !e.offsetParent));
    assert.ok(await hidden(), 'no verdict in sight');
    // Leaving it changes nothing.
    await page.click('#watch-coach [data-quit]'); await middle('^Left won$'); assert.ok(!await hidden());
    let stops = 0;
    for (const side of [0, 1]) {
      await guided(); await page.click(`#watch-coach [data-side="${side}"]`);
      await page.waitForSelector('#watch-coach [data-stop], #watch-coach [data-full], #watch-coach .error', { timeout: 180000 });
      if (side) {
        // Nothing the right side did is written in this video, so there's nothing to go by.
        assert.match(await page.innerText('#watch-coach .error'), /didn’t show enough of the right side’s plays/);
        await page.click('#watch-coach [data-quit]'); await middle('^Left won$');
        break;
      }
      assert.equal(await page.locator('#watch-coach .error').count(), 0, await page.innerText('#watch-coach'));
      while (await page.locator('#watch-coach [data-stop]').count()) {
        assert.ok(await hidden()); assert.equal(await page.locator('#watch-coach .stop-reveal table').count(), 0);
        assert.match(await page.innerText('#watch-coach'), /video stands at this turn/);
        if (process.env.KEEP && !stops) await page.locator('#watch-stage').screenshot({ path: process.env.KEEP.replace('.png', '-coach.png') });
        await page.locator('#watch-coach [data-stop]').first().click();
        assert.ok(await page.locator('#watch-coach .puzzle-option.right').count() >= 1); assert.ok(await hidden());
        if (process.env.KEEP && !stops) await page.locator('#watch-stage').screenshot({ path: process.env.KEEP.replace('.png', '-coach2.png') });
        stops++;
        await page.click('#watch-coach [data-next]');
        await page.waitForFunction(() => !document.querySelector('#watch-coach .stop-reveal table'));
      }
      assert.match(await page.innerText('#watch-coach h3'), /better play on \d of \d|No clear mistakes/);
      if (process.env.KEEP) await page.locator('#watch-coach').screenshot({ path: process.env.KEEP.replace('.png', `-coach-end${side}.png`) });
      await page.click('#watch-coach [data-full]'); await middle('^Left won$');
      assert.ok(!await hidden()); assert.equal(await page.innerText('.watch-l'), '100%');
    }
    assert.ok(stops >= 1);
    assert.deepEqual(await page.evaluate('looked'), { turns: 1, checked: 1 }, 'the engine looked at the turn again');
    const kept = await page.evaluate(() => ({ log: JSON.parse(localStorage.getItem('vgc.coachLog')), mine: myPuzzles() }));
    assert.deepEqual(kept.log.map(g => g.won), [true]);
    assert.equal(kept.log[0].slips.length, stops);
    assert.equal(kept.mine.length, stops, 'each turn is a puzzle, with its position');
    assert.ok(kept.mine.every(p => p.position.board.mine.mons.length === 6));
    if (stops) {
      // One that's due again comes with its board, not with a replay.
      await page.evaluate(() => { saveMine(myPuzzles().map(p => ({ ...p, due: 0 }))); });
      await page.click('[data-tab=coach]'); await page.click('#coach-mine');
      await page.waitForSelector('#review-box [data-stop]', { timeout: 20000 });
      assert.equal(Number(await page.inputValue('#turn')), kept.mine[0].stop.turn);
      assert.match(await page.innerText('#board-card .notice'), /of a match you watched/);
      await page.locator('#review-box [data-stop]').first().click();
      assert.match(await page.innerText('#review-box'), /Back in \d+ days?/);
      await page.click('[data-tab=watch]');
    }
    // Only a player that is all in sight is read, and the review ends at the list of plays.
    await page.$eval('#watch-video', v => v.scrollIntoView({ block: 'center' }));
    console.log(`  guided review of a watched match: ${stops} stop${stops === 1 ? '' : 's'}`);
  }
  // The next game, which a forfeit ends: the page can't know whose, and asks.
  await show(next); await middle('^Turn 1$'); await result('^$');
  await over(next, forfeit); await show(forfeit); await middle('^Game over$'); await result('^The game ended by forfeit, .* Who won\\? Left side Right side It isn’t over$');
  await page.click('#watch-result [data-won="1"]');
  // To reach the buttons the page is scrolled, and the player isn't all in sight: the bar still says who won.
  const hint = there => page.waitForFunction(on => /^Scroll so the whole video shows/.test(document.querySelector('#watch-heard').textContent) === on, there, { timeout: 20000 });
  await page.$eval('#watch-video', v => scrollBy(0, v.getBoundingClientRect().top + 200)); await hint(true);
  await page.waitForTimeout(1000); assert.equal(await page.innerText('.watch-m'), 'Right won'); await result('^The right side won in turn 1 by forfeit\\. That’s 1–1 in the games watched\\.');
  assert.deepEqual(await page.$$eval('.watch-games button', x => x.map(b => b.textContent)), ['Game 1: left won', 'Game 2: right won']);
  await page.click('#watch-result [data-wrong]'); await page.click('#watch-result [data-won="0"]'); await middle('^Left won$'); await result('2–0 to the left side');
  if (process.env.KEEP) { await page.setViewportSize({ width: 390, height: 844 }); await page.locator('#watch-stage').screenshot({ path: process.env.KEEP.replace('.png', '-end-phone.png') }); await page.setViewportSize({ width: 1300, height: 950 }); }
  await page.click('.fix-done button'); await middle('^Right won$');
  // Both games together: the turns say which game they're from, and the video goes there. Each game counts by itself.
  assert.deepEqual(await page.evaluate(() => {
    const a = ['Charizard', 'Incineroar', 'Sneasler'], b = ['Gholdengo', 'Whimsicott', 'Farigiraf'], other = ['Milotic', 'Garchomp', 'Raichu'];
    return [[[a, b], [a, b]], [[a, b], [b, a]], [[a, b], [a, other]], [[a, b], [other, a]]].map(([x, y]) => Watch.turned(x, y));
  }), [false, true, null, null], 'the same players, the other way round, and others');
  if (marks) {
    await page.focus('#watch-guided'); await page.keyboard.press('Enter');
    await page.waitForSelector('#watch-coach [name=coach-games][value=all]:checked');
    assert.match(await page.innerText('#watch-coach'), /All 2 games of the match/);
    await page.click('#watch-coach [data-side="0"]');
    await page.waitForSelector('#watch-coach [data-stop], #watch-coach .error', { timeout: 180000 });
    assert.equal(await page.evaluate('looked.turns'), 2, 'a turn of each game is looked at');
    const from = [];
    while (await page.locator('#watch-coach [data-stop]').count()) {
      from.push(/Game (\d), turn 1/.exec(await page.innerText('#watch-coach h3'))[1]);
      assert.equal((await mons('left')).filter(x => /^(Charizard|Rillaboom)/.test(x)).length, 2);
      assert.ok(Math.abs(await page.frames().find(f => /youtube/.test(f.url())).evaluate('at') - (from.at(-1) === '1' ? one : next)) < 6, 'the video is at that game');
      await page.locator('#watch-coach [data-stop]').first().click(); await page.click('#watch-coach [data-next]');
      await page.waitForFunction(() => !document.querySelector('#watch-coach .stop-reveal table'));
    }
    assert.deepEqual([...from].sort(), ['1', '2']);
    assert.match(await page.innerText('#watch-coach'), /of 2 turns/);
    const log = await page.evaluate(() => JSON.parse(localStorage.getItem('vgc.coachLog')));
    assert.deepEqual(log.map(g => g.won), [true, false]);
    if (process.env.KEEP) await page.locator('#watch-coach').screenshot({ path: process.env.KEEP.replace('.png', '-coach-match.png') });
    await page.click('#watch-coach [data-full]'); await middle('^Right won$');
    console.log(`  guided review of a watched match of 2 games: ${from.length} stops, games ${from}`);
  }
  // Not over after all; and when the video runs out without an end, it asks as well.
  await page.click('#watch-result [data-wrong]'); await page.click('#watch-result [data-won=""]'); await middle('^Turn 1$'); await result('^$');
  for (const f of page.frames()) if (/youtube/.test(f.url())) await f.evaluate(() => { window.state = 0; });
  await result('^Who won\\? Left side Right side$');
  await page.click('#watch-result [data-won="0"]'); await middle('^Left won$'); await result('^The left side won in turn 1, as you said\\.');
  // Back to the first game's last turn: its end is still there after it.
  // The clicks may have scrolled the player out of sight, and only all of it can be read.
  await page.$eval('#watch-video', v => v.scrollIntoView({ block: 'center' })); await hint(false);
  assert.equal(await page.innerText('.watch-m'), 'Left won');
  await show(two); await middle('^Turn 2$');
  await result('^The left side won in turn 2');

  // Where cropping to the player never finishes, its place on the page is used; and with no picture at all, the page says so.
  await page.evaluate(() => { BrowserCaptureMediaStreamTrack.prototype.cropTo = () => new Promise(() => {}); });
  await page.press('#watch-link', 'Enter');
  await page.click('#watch-start');
  await middle('^Turn 1$');
  await page.evaluate(() => { const c = document.createElement('canvas'); c.getContext('2d'); navigator.mediaDevices.getDisplayMedia = async () => c.captureStream(0); });
  await page.press('#watch-link', 'Enter');
  await page.click('#watch-start');
  await page.waitForFunction(() => /No picture has come/.test(document.querySelector('#watch-says').textContent) && !document.querySelector('#watch-ask').classList.contains('hidden'), null, { timeout: 10000 });
}

(async () => {
  const server = start();
  try {
    await ready();
    // --one-by-one: for a computer that is busy with other things.
    const parts = [() => part('file', videoFile), () => part('youtube', youtube)], ends = [];
    if (process.argv.includes('--one-by-one')) for (const p of parts) ends.push(...await Promise.allSettled([p()]));
    else ends.push(...await Promise.allSettled(parts.map(p => p())));
    const bad = ends.filter(r => r.status === 'rejected');
    if (bad.length) { for (const r of bad.slice(1)) console.error(r.reason); throw bad[0].reason; }
    console.log(`Watch test passed (${SITE ? 'web build' : 'local app'}).`);
  } finally { server.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
