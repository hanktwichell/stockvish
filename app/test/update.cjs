// The web build while a new version goes up: node test/update.cjs <site>. Parts that are missing for a moment, and an old
// script in the browser's cache whose parts are gone, only delay the start. A broken connection says so.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), http = require('node:http');
let chromium;
try { ({ chromium } = require('playwright')); } catch { console.log('Update test skipped: Playwright is not installed.'); process.exit(0); }
const dir = path.resolve(process.argv[2] || 'site'), TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };

/** Serves the site as GitHub Pages does, except for what `answer(file, times asked)` replaces: null for not found. */
async function site(answer) {
  const asked = {}, server = http.createServer((req, res) => {
    const file = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/\/$/, '/index.html').slice(1), at = path.join(dir, path.normalize(file));
    asked[file] = (asked[file] || 0) + 1;
    let body = answer(file, asked[file]);
    if (body === undefined && at.startsWith(dir) && fs.existsSync(at)) body = fs.readFileSync(at);
    if (body == null) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPE[path.extname(file)] || 'application/octet-stream', 'cache-control': 'max-age=600' });
    res.end(body);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/`, asked, close: () => server.close() };
}
const formats = page => page.waitForFunction(() => document.querySelectorAll('#format option').length > 0, null, { timeout: 60000 });

(async () => {
  const browser = await chromium.launch(), part = /chunks\/[\w-]+\.js/.exec(fs.readFileSync(path.join(dir, 'api-worker.js'), 'utf8'))[0];
  try {
    const run = async (answer, then) => { const s = await site(answer), c = await browser.newContext({ serviceWorkers: 'block' }), page = await c.newPage(); try { await page.goto(s.url); await then(page, s, c); } finally { await c.close(); s.close(); } };
    await Promise.all([
      run((f, n) => (f === part && n <= 6 ? null : undefined), async (page, s) => {
        await page.waitForSelector('#updating'); assert.match(await page.locator('#updating').innerText(), /just updated/);
        await formats(page);
        assert.equal(await page.locator('#updating, .card.error').count(), 0, 'the note goes, and no error stays');
        assert.ok(s.asked[part] > 6);
      }),
      run((f, n) => (f === 'api-worker.js' && n === 1 ? 'import "./chunks/chunk-GONE0000.js";' : undefined), async (page, s) => { await formats(page); assert.ok(s.asked['api-worker.js'] >= 2, 'the old script was replaced'); }),
      run(f => (f === part ? null : undefined), async (page, s, c) => {
        await page.waitForSelector('#updating');
        await c.setOffline(true);
        await page.waitForSelector('.card.error', { timeout: 30000 });
        assert.match(await page.locator('.card.error').first().innerText(), /connection/);
      }),
    ]);
    console.log('Update test passed: a site that is changing over only starts later.');
  } finally { await browser.close(); }
})().catch(e => { console.error('Update test FAILED:', e.message); process.exit(1); });
