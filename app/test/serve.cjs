// The app to test in a browser: its own server on a spare port, or with --site <dir> a static file
// server for the web build, like GitHub Pages. Used by ui.cjs and picture.cjs.
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
// Above the ports browsers refuse to open (6697 and the like).
const PORT = 20000 + Math.floor(Math.random() * 20000);
const base = `http://127.0.0.1:${PORT}`;
const siteArg = process.argv.indexOf('--site');
const SITE = siteArg > 0 ? path.resolve(process.argv[siteArg + 1]) : null;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };

function serveStatic(dir) {
  const server = require('node:http').createServer((req, res) => {
    const rel = decodeURIComponent(new URL(req.url, base).pathname).replace(/\/$/, '/index.html');
    const file = path.join(dir, path.normalize(rel));
    if (!file.startsWith(dir)) { res.writeHead(403); return res.end(); }
    fs.readFile(file, (err, data) => {
      if (err) { res.writeHead(404); return res.end('Not found'); }
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      res.end(data);
    });
  });
  server.listen(PORT, '127.0.0.1');
  return { kill: () => server.close() };
}

/** Starts it; the answer has kill(). Call ready() before the first page. `replays`: the server gets Showdown's replays from stub-replays.mjs. */
const start = ({ replays } = {}) => (SITE ? serveStatic(SITE)
  : spawn(process.execPath, ['--import', 'tsx', ...(replays ? ['--import', './test/stub-replays.mjs'] : []), 'src/server.ts'], { cwd: root, env: { ...process.env, ...(replays ? { STUB_REPLAYS: '1' } : {}), PORT: String(PORT), NO_OPEN: '1' }, stdio: 'ignore' }));

async function ready() {
  if (SITE) return;
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(`${base}/api/formats`)).ok) return; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('server did not start');
}

/** Move the thinking-time slider to one of its stops, in seconds. */
const think = (page, seconds) => page.evaluate(s => { const t = document.querySelector('#think'); t.value = THINK.indexOf(s); t.dispatchEvent(new Event('input')); }, seconds);

module.exports = { base, PORT, SITE, start, ready, think };
