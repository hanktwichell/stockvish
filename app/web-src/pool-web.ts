/**
 * Browser build of src/engine/pool.ts: the same chunked pool over Web Workers. Each worker loads
 * its own copy of the simulator (tens of MB), so the pool is smaller than on the desktop.
 */
type Task = { type: 'pairs' | 'rollouts' | 'games' | 'matches' | 'picks' | 'lookahead'; key: string; json?: string; extraTurns?: number; k?: number };
interface Job { msg: any; resolve: (v: number[]) => void; reject: (e: Error) => void }

/** One worker per spare core, fewer on low-memory devices (each holds a copy of the simulator). */
function defaultSize(): number {
  const cores = self.navigator?.hardwareConcurrency || 4;
  const memory = (self.navigator as any)?.deviceMemory as number | undefined; // GB, Chromium only
  const cap = memory !== undefined && memory <= 4 ? 2 : 6;
  return Math.max(1, Math.min(cap, cores - 1));
}

export class SimPool {
  private workers: Worker[] = [];
  private idle: Worker[] = [];
  private queue: Job[] = [];
  private pending = new Map<number, Job>();
  private busy = new Map<Worker, number>();
  private nextId = 1;
  readonly size: number;

  constructor(size = defaultSize()) {
    this.size = size;
    for (let i = 0; i < size; i++) this.spawn();
  }

  private spawn() {
    const w = new Worker(new URL('sim-worker.js', self.location.href), { type: 'module' });
    w.onmessage = (e: MessageEvent) => {
      const m = e.data;
      const job = this.pending.get(m.id);
      this.pending.delete(m.id);
      this.busy.delete(w);
      this.idle.push(w);
      if (job) {
        if (m.error) job.reject(new Error(m.error));
        else job.resolve(m.out);
      }
      this.pump();
    };
    w.onerror = (err: ErrorEvent) => {
      const id = this.busy.get(w);
      if (id !== undefined) {
        const job = this.pending.get(id);
        this.pending.delete(id);
        job?.reject(new Error(err.message || 'Simulation worker failed'));
      }
      this.busy.delete(w);
      this.workers = this.workers.filter(x => x !== w);
      this.idle = this.idle.filter(x => x !== w);
      w.terminate();
      this.spawn();
      this.pump();
    };
    this.workers.push(w);
    this.idle.push(w);
  }

  private pump() {
    while (this.idle.length && this.queue.length) {
      const w = this.idle.pop()!;
      const job = this.queue.shift()!;
      this.pending.set(job.msg.id, job);
      this.busy.set(w, job.msg.id);
      w.postMessage(job.msg);
    }
  }

  async run<T>(task: Task, items: T[], onProgress?: (done: number, total: number) => void): Promise<number[]> {
    if (!items.length) return [];
    const chunk = Math.max(1, Math.min(task.type === 'pairs' ? 24 : task.type === 'lookahead' ? 2 : task.type === 'matches' ? 64 : 4, Math.ceil(items.length / (this.size * (task.type === 'matches' ? 8 : 3)))));
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += chunk) chunks.push(items.slice(i, i + chunk));
    let done = 0;
    const results = await Promise.all(chunks.map(c => new Promise<number[]>((resolve, reject) => {
      const msg = { ...task, id: this.nextId++, items: c };
      this.queue.push({ msg, resolve: v => { done += c.length; onProgress?.(done, items.length); resolve(v); }, reject });
      this.pump();
    })));
    return results.flat();
  }

  close() {
    for (const w of this.workers) w.terminate();
    this.workers = [];
  }
}

let shared: SimPool | null = null;
export function getPool(): SimPool {
  if (!shared) shared = new SimPool();
  return shared;
}
