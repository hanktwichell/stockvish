// The Team Finder on the built site as a visitor finds it: open the page, press "Find best teams", with nothing else set.
// Then the same in the other regulation with full lists. Any error on the page fails it. Part of npm run test:web:
// finder-web.cjs [site folder]. test/ui.cjs covers the finder's options, with its quickest setting.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Finder web test skipped: Playwright is not installed.'); process.exit(0); }

const dir = path.resolve(process.argv[2] || path.join(__dirname, '../site'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const file = path.join(dir, path.normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html')));
  if (!file.startsWith(dir) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
  res.end(fs.readFileSync(file));
});

server.listen(0, '127.0.0.1', async () => {
  let browser, failed = false;
  try {
    browser = await chromium.launch();
    for (const other of [null, 'gen9championsvgc2026regmc']) {
      const page = await (await browser.newContext()).newPage(), errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });
      if (other) await page.selectOption('#format', other);
      const at = await page.evaluate(() => `${document.querySelector('#format').value}, ${document.querySelector('#quality').value}`), t0 = Date.now();
      await page.click('text=Team Finder');
      await page.click('#find-teams');
      await page.waitForFunction(() => document.querySelector('#finder-results .team-card') || document.querySelector('#tab-finder .error, #finder-progress .error'), null, { timeout: 300000 });
      const shown = await page.locator('#tab-finder .error').allInnerTexts(), cards = await page.locator('#finder-results .team-card').count();
      assert.deepEqual([...shown, ...errors], [], `${at}: the finder shows an error`);
      assert.ok(cards >= 3, `${at}: ${cards} teams`);
      console.log(`  ${at}: ${cards} cards in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
      await page.close();
    }
    console.log('Finder web test passed.');
  } catch (e) { console.error(e.message); failed = true; }
  await browser?.close();
  process.exit(failed ? 1 : 0);
});
