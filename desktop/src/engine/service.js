// The engine behind the app's "Rust" engine: the native binary when there is one, the WebAssembly build otherwise.
// Answers the messages of the Engine project's worker (engine/docs/ENGINE.md, "Browser (WebAssembly)").
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { createInterface } from 'node:readline';
import os from 'node:os';
import path from 'node:path';
import { positionBuilder } from './position.js';

/** The think times app/ asks for at each depth (app/web/app.js rustMs, app/src/api.ts RUST_MS), in ms. */
const APP_MS = { 1500: 'fast', 4000: 'normal', 10000: 'deep' };
/** Beyond its think time, a search that hasn't answered after this long is stuck. Preview playouts have a minimum. */
const GRACE_MS = 30_000;

/** A process that answers one JSON line with one JSON line. */
class LineProcess {
  constructor(command, args, options) {
    this.proc = spawn(command, args, { stdio: ['pipe', 'pipe', 'ignore'], windowsHide: true, ...options });
    this.busy = null;
    this.dead = false;
    const end = why => { this.dead = true; this.busy?.reject(new Error(why)); this.busy = null; };
    this.proc.on('error', e => end(e.message));
    this.proc.on('exit', (code, signal) => end(`the engine process ended (${signal || code})`));
    this.proc.stdin.on('error', () => { /* reported by exit */ });
    createInterface({ input: this.proc.stdout }).on('line', line => {
      const b = this.busy;
      this.busy = null;
      try { b?.resolve(JSON.parse(line)); } catch (e) { b?.reject(e); }
    });
  }
  ask(msg, timeoutMs, signal) {
    return new Promise((resolve, reject) => {
      const done = fn => v => { clearTimeout(timer); signal?.removeEventListener('abort', stop); fn(v); };
      this.busy = { resolve: done(resolve), reject: done(reject) };
      // Neither engine can be interrupted, so stopping a search means ending its process.
      const stop = () => this.kill('cancelled');
      const timer = setTimeout(() => this.kill('the engine took too long'), timeoutMs);
      if (signal?.aborted) return stop();
      signal?.addEventListener('abort', stop);
      this.proc.stdin.write(JSON.stringify(msg) + '\n');
    });
  }
  kill(why = 'stopped') {
    const b = this.busy;
    this.busy = null;
    this.dead = true;
    this.proc.kill();
    b?.reject(new Error(why));
  }
}

/** Reuses idle processes and starts another when all are busy (team preview asks for both sides at once). */
class Pool {
  constructor(start) { this.start = start; this.all = []; }
  async ask(msg, timeoutMs, signal) {
    this.all = this.all.filter(p => !p.dead);
    let p = this.all.find(x => !x.busy);
    if (!p) this.all.push(p = this.start());
    return p.ask(msg, timeoutMs, signal);
  }
  close() { for (const p of this.all) p.kill(); this.all = []; }
}

export class EngineService {
  /**
   * paths: {binary, wasmDir, wasmHost: app/scripts/rust-host.cjs}
   * settings(): {native: boolean, threads: number (0 = automatic), think: {fast, normal, deep} in seconds}
   */
  constructor(paths, settings, log = () => {}) {
    Object.assign(this, { paths, settings, log });
    this.build = positionBuilder(path.join(paths.wasmDir, 'worker.js'));
    this.native = new Pool(() => new LineProcess(paths.binary, []));
    this.wasm = new Pool(() => new LineProcess(process.execPath, [paths.wasmHost],
      { env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', VGC_ENGINE_DIST: paths.wasmDir } }));
    this.nativeError = existsSync(paths.binary) ? '' : 'not in this build';
    this.last = null;
  }

  threads() {
    const cores = os.availableParallelism();
    const n = this.settings().threads;
    return n > 0 ? Math.min(n, cores) : Math.max(1, cores - 1);
  }

  /** What is answering right now, for the settings window. */
  status() {
    const native = this.settings().native && !this.nativeError;
    return { engine: native ? 'native' : 'wasm', threads: native ? this.threads() : 1, cores: os.availableParallelism(), nativeError: this.nativeError, last: this.last };
  }

  async ask(msg, signal) {
    const depth = APP_MS[msg.ms];
    const ms = depth ? Math.round(this.settings().think[depth] * 1000) : msg.ms;
    const t0 = Date.now();
    const done = (engine, threads, out) => {
      if (msg.op === 'best') this.last = { engine, threads, ms: Date.now() - t0, sims: out.sims || out.playouts || 0 };
      return { ...out, engine, threads, ms: Date.now() - t0 };
    };
    if (this.settings().native && !this.nativeError) {
      const { job, sheets, error } = await this.build({ ...msg, ms });
      if (error) return { op: msg.op, error };
      // Team preview is asked for both players at the same time: they share the threads.
      const preview = !!(typeof msg.request === 'string' ? JSON.parse(msg.request) : msg.request)?.teamPreview;
      const threads = Math.max(1, preview ? Math.floor(this.threads() / 2) : this.threads());
      try {
        const { id, ...out } = await this.native.ask({ ...job, threads, id: 1 }, (ms || 0) + GRACE_MS, signal);
        return done('native', threads, { op: msg.op, sheets, ...out });
      } catch (e) {
        if (signal?.aborted) throw e;
        // One crash is one bad position; a binary that can't start at all won't get better.
        this.log(`native engine: ${e.message}; using WebAssembly for this one`);
        if (/ENOENT|EACCES|ENOEXEC|UNKNOWN|EBADARCH/.test(e.message)) this.nativeError = e.message;
      }
    }
    return done('wasm', 1, await this.wasm.ask({ ...msg, ms, id: 1 }, (ms || 0) + GRACE_MS, signal));
  }

  close() { this.native.close(); this.wasm.close(); }
}
