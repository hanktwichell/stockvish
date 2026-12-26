/** Starts and minds the checker processes: one question at a time gets an answer, a crash or a hang gets an error. */
import { fork, type ChildProcess } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), TSX = pathToFileURL(path.join(HERE, '../../app/node_modules/tsx/dist/loader.mjs')).href;
/** No answer and no progress for this long means that it hangs. The first check downloads usage statistics. */
const HANG = 180_000;

interface Wait { ok: (v: any) => void; no: (e: Error) => void; tell?: (p: { msg: string; frac: number }) => void; timer?: NodeJS.Timeout }

export class Checker {
  private proc: ChildProcess | null = null;
  private waits = new Map<number, Wait>();
  private next = 1;
  private readonly cache: string;
  constructor(cache: string) { this.cache = cache; }

  private start(): ChildProcess {
    // It needs no secrets: the environment it gets is a short list.
    const env = Object.fromEntries(['PATH', 'HOME', 'TMPDIR', 'TEMP', 'SystemRoot', 'HTTP_PROXY', 'HTTPS_PROXY', 'http_proxy', 'https_proxy', 'NO_PROXY', 'no_proxy', 'NODE_EXTRA_CA_CERTS', 'NODE_USE_ENV_PROXY', 'VGC_ENGINE_DIST'].flatMap(k => process.env[k] === undefined ? [] : [[k, process.env[k]!]]));
    const p = fork(path.join(HERE, 'checker.ts'), [], { execArgv: ['--disable-warning=UNDICI-EHPA', '--max-old-space-size=2048', '--import', TSX], env: { ...env, NODE_NO_WARNINGS: '1', VGC_CACHE_DIR: this.cache }, stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
    p.on('message', (m: any) => {
      const w = this.waits.get(m.id);
      if (!w) return;
      if (m.progress) { this.arm(m.id, w); w.tell?.(m.progress); return; }
      clearTimeout(w.timer); this.waits.delete(m.id);
      if ('error' in m) w.no(new Error(m.error)); else w.ok(m.ok);
    });
    p.on('exit', () => { if (this.proc === p) { this.proc = null; this.failAll('the checker stopped unexpectedly'); } });
    p.on('error', () => { if (this.proc === p) { this.proc = null; this.failAll('the checker could not start'); } });
    return this.proc = p;
  }
  private failAll(why: string) { for (const w of this.waits.values()) { clearTimeout(w.timer); w.no(Object.assign(new Error(why), { crashed: true })); } this.waits.clear(); }
  private arm(id: number, w: Wait) { clearTimeout(w.timer); w.timer = setTimeout(() => { const p = this.proc; this.proc = null; this.failAll('the checker took too long'); p?.kill('SIGKILL'); }, HANG); void id; }

  ask<T = any>(op: string, m: Record<string, unknown> = {}, tell?: Wait['tell']): Promise<T> {
    const p = this.proc || this.start(), id = this.next++;
    return new Promise<T>((ok, no) => { const w: Wait = { ok, no, tell }; this.waits.set(id, w); this.arm(id, w); p.send({ ...m, op, id }); });
  }
  stop() { const p = this.proc; this.proc = null; this.failAll('stopping'); p?.disconnect(); }
}
