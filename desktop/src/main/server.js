// Runs app/'s own server (app/src/server.ts, compiled by scripts/stage.mjs) as a child process.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const freePort = () => new Promise((resolve, reject) => {
  const s = createServer().on('error', reject).listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

/** Starts the server; resolves with {base, stop} once it answers. onExit(code, output) if it ends on its own later. */
export async function startServer({ payload, cache, env = {}, onExit = () => {}, log = () => {} }) {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const app = path.join(payload, 'app');
  const child = spawn(process.execPath, ['--import', pathToFileURL(path.join(payload, 'server', 'offline.mjs')).href, path.join(app, 'src', 'server.js')], {
    cwd: app, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', NO_OPEN: '1', HOST: '127.0.0.1', PORT: String(port), VGC_CACHE_DIR: cache, STOCKVISH_USAGE_SEED: path.join(payload, 'usage'), ...env },
  });
  let output = '', ended = null, stopped = false;
  const collect = d => { output = (output + d).slice(-8000); log(String(d).trimEnd()); };
  child.stdout.on('data', collect);
  child.stderr.on('data', collect);
  child.on('error', e => { ended = e.message; });
  child.on('exit', code => { ended ??= `exit ${code}`; if (!stopped && ready) onExit(code, output); });
  const stop = () => { stopped = true; child.kill(); };
  let ready = false;
  for (let i = 0; i < 600 && ended === null; i++) {
    try { if ((await fetch(`${base}/api/formats`)).ok) { ready = true; return { base, stop }; } } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 100));
  }
  stop();
  throw new Error(`Stockvish's server didn't start (${ended ?? 'no answer after a minute'}).\n\n${output.slice(-1500)}`);
}
