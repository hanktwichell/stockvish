/**
 * A small pool of worker threads for simulations. Work is split into chunks; results come back in
 * input order.
 */
import { Worker } from 'node:worker_threads';
import os from 'node:os';

type Task = { type: 'pairs' | 'rollouts' | 'games' | 'matches' | 'picks' | 'lookahead'; key: string; json?: string; extraTurns?: number; k?: number };
interface Job { msg: any; resolve: (v: number[]) => void; reject: (e: Error) => void }

/** Worker threads: VGC_THREADS if it's a whole number from 1 to 64, else one fewer than the cores (at most 16). */
function defaultSize(): number {
  const n = Number(process.env.VGC_THREADS);
  if (Number.isInteger(n) && n >= 1 && n <= 64) return n;
  return Math.max(1, Math.min(16, (os.availableParallelism?.() || os.cpus().length) - 1));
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
    const w = new Worker(new URL('./worker.ts', import.meta.url));
    w.on('message', (m: any) => {
      const job = this.pending.get(m.id);
      this.pending.delete(m.id);
      this.busy.delete(w);
      this.idle.push(w);
      if (job) {
        if (m.error) job.reject(new Error(m.error));
        else job.resolve(m.out);
      }
      this.pump();
    });
    w.on('error', err => {
      if (process.env.VGC_DEBUG) console.error('worker error', err);
      const id = this.busy.get(w);
      if (id !== undefined) {
        const job = this.pending.get(id);
        this.pending.delete(id);
        job?.reject(err as Error);
      }
      this.busy.delete(w);
      this.workers = this.workers.filter(x => x !== w);
      this.idle = this.idle.filter(x => x !== w);
      this.spawn();
      this.pump();
    });
    w.on("exit", code => { if (code && process.env.VGC_DEBUG) console.error("worker exit", code); });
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

  /** Run items through the workers in chunks. */
  async run<T>(task: Task, items: T[], onProgress?: (done: number, total: number) => void): Promise<number[]> {
    if (!items.length) return [];
    const chunk = Math.max(1, Math.min(task.type === 'pairs' ? 24 : task.type === 'lookahead' ? 2 : task.type === 'matches' ? 64 : 4, Math.ceil(items.length / (this.size * (task.type === 'matches' ? 8 : 3)))));
    const chunks: T[][] = [];
    for (let i = 0; i < items.length; i += chunk) chunks.push(items.slice(i, i + chunk));
    let done = 0;
    const results = await Promise.all(chunks.map(c => new Promise<number[]>((resolve, reject) => {
      const msg = { ...task, id: this.nextId++, items: c };
      this.queue.push({
        msg,
        resolve: v => { done += c.length; onProgress?.(done, items.length); resolve(v); },
        reject,
      });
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
