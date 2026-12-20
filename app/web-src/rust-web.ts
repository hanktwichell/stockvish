/**
 * The Engine project's simulator for the API worker in the web build: a nested classic Worker on
 * engine/worker.js, one question at a time (the search is synchronous inside it). Reviews use it
 * through api.ts's provideRust(); Best move and team preview talk to their own workers on the page.
 */
import type { RustEngine } from '../src/engine/rust-search.ts';

class WebRust implements RustEngine {
  private worker: Worker;
  private chain: Promise<unknown> = Promise.resolve();
  private next = 1;
  constructor() {
    this.worker = new Worker(new URL('engine/worker.js', self.location.href));
  }
  ask(msg: Record<string, unknown>): Promise<any> {
    const id = this.next++;
    const run = () => new Promise((resolve, reject) => {
      const onMessage = (e: MessageEvent) => {
        if (e.data?.id !== undefined && e.data.id !== id) return;
        this.worker.removeEventListener('message', onMessage);
        this.worker.removeEventListener('error', onError);
        resolve(e.data);
      };
      const onError = (e: ErrorEvent) => {
        this.worker.removeEventListener('message', onMessage);
        this.worker.removeEventListener('error', onError);
        reject(new Error(e.message || 'The Rust engine failed to load.'));
      };
      this.worker.addEventListener('message', onMessage);
      this.worker.addEventListener('error', onError);
      this.worker.postMessage({ ...msg, id });
    });
    const p = this.chain.then(run, run);
    this.chain = p.catch(() => undefined);
    return p;
  }
}

let engine: Promise<RustEngine | null> | null = null;
/** The worker, if this site has an engine build (engine/features.json lists its ops). */
export function webRust(): Promise<RustEngine | null> {
  engine ??= fetch(new URL('engine/features.json', self.location.href))
    .then(r => (r.ok && r.status !== 204 ? r.json() : null))
    .then(f => (f?.ops?.includes('best') ? new WebRust() : null))
    .catch(() => null);
  return engine;
}
