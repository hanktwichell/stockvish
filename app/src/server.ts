/**
 * Local web app: serves the UI from ./web and a small JSON API around the engine.
 * The API itself lives in src/api.ts, shared with the static web build.
 */
import http from 'node:http';
import { existsSync } from 'node:fs';
import { networkInterfaces } from 'node:os';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { handleApi, listVgcFormats, loadUsage, provideRust } from './api.ts';
import { workerOps, RustHost } from './engine/rust-host.ts';
import { salamenceWorker } from './engine/salamence-worker.ts';
import { spreadsWorker } from './engine/spreads-worker.ts';
import { getPool } from './engine/pool.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'web');
/** The Engine project's own build if there is one, else the copy the web app ships. The desktop app gives its own (native) engine in VGC_ENGINE_DIST. */
const ENGINE_DIST = process.env.VGC_ENGINE_DIST || [path.join(ROOT, '..', 'engine', 'web', 'dist'), path.join(ROOT, 'site', 'engine')].find(d => existsSync(path.join(d, 'worker.js'))) || path.join(ROOT, 'site', 'engine');
/** Stockvish Salamence (scripts/build-salamence.ts), in the Engine's worker: not with another program's engine, which may be faster than this one is as WebAssembly. */
const SALAMENCE = path.join(WEB, 'salamence.wasm'), hasSalamence = () => !process.env.VGC_ENGINE_DIST && existsSync(SALAMENCE);
const PORT = Number(process.env.PORT || 3000);
/** 127.0.0.1 by default (this computer only). HOST=0.0.0.0 lets a phone on the same Wi-Fi use it. */
const HOST = process.env.HOST || '127.0.0.1';

// Reviews with the Rust engine run it in a child process (started on first use, kept for the session).
let rustHost: RustHost | null = null;
provideRust(async () => {
  if (!existsSync(path.join(ENGINE_DIST, 'worker.js'))) return null;
  if (!rustHost) {
    rustHost = new RustHost(ENGINE_DIST);
    process.once('exit', () => rustHost?.close());
  }
  return rustHost;
});

const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm' };

function send(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req: http.IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

async function api(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  const body = req.method === 'POST' ? await readBody(req) : {};
  const r = await handleApi(req.method || 'GET', url.pathname, url.searchParams, body);
  send(res, r.status, r.body);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    // The Engine project's simulator, when it has been built next door (cd ../engine/web && node build.js).
    if (url.pathname.startsWith('/engine/')) {
      const name = url.pathname.slice('/engine/'.length);
      const built = existsSync(path.join(ENGINE_DIST, 'worker.js'));
      // Not built: the page's probe (features.json) gets 204 ("nothing here"), which a browser doesn't log as an error.
      if (name === 'features.json') {
        if (!built) { res.writeHead(204); return res.end(); }
        return send(res, 200, { ops: workerOps(await readFile(path.join(ENGINE_DIST, 'worker.js'), 'utf8')), salamence: hasSalamence() });
      }
      if (!built || !['worker.js', 'vgc.wasm'].includes(name)) { res.writeHead(404); return res.end(); }
      const file = path.join(ENGINE_DIST, name);
      const data = await readFile(file);
      res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
      return res.end(name === 'worker.js' ? spreadsWorker(data.toString('utf8')) : data);
    }
    if (url.pathname.startsWith('/salamence/')) {
      const name = url.pathname.slice('/salamence/'.length), script = path.join(ENGINE_DIST, 'worker.js');
      if (!hasSalamence() || !existsSync(script) || !['worker.js', 'vgc.wasm'].includes(name)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'content-type': MIME[path.extname(name)] });
      return res.end(name === 'worker.js' ? spreadsWorker(salamenceWorker(await readFile(script, 'utf8'))) : await readFile(SALAMENCE));
    }
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = path.join(WEB, path.normalize(rel));
    if (!file.startsWith(WEB)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (e: any) {
    if (e?.code === 'ENOENT') { res.writeHead(404); return res.end('Not found'); }
    send(res, 500, { error: e?.message || String(e) });
  }
});

server.listen(PORT, HOST, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n  Stockvish is running at ${url}\n  (${getPool().size} simulation threads; press Ctrl+C to stop)\n`);
  if (HOST !== '127.0.0.1' && HOST !== 'localhost') {
    const lan = Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => `http://${a!.address}:${PORT}`);
    if (lan.length) console.log(`  On your phone (same Wi-Fi): ${lan.join('  ')}\n  Anyone on this network can use it while it runs.\n`);
  }
  if (!process.env.NO_OPEN) {
    const cmd = process.platform === 'darwin' ? `open ${url}` : process.platform === 'win32' ? `start "" ${url}` : `xdg-open ${url}`;
    exec(cmd, () => { /* browser may not be available; ignore */ });
  }
  // Warm the newest regulation's usage stats in the background.
  loadUsage(listVgcFormats()[0].id).catch(() => {});
});
