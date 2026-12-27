/** Node client for scripts/rust-host.cjs: the Rust engine's `best` on a position from positionLog(). */
import { spawn, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { priorFromPolicy, type EnginePosition } from './position-log.ts';
import type { RustEngine } from './rust-search.ts';
import { SPREADS } from './spreads-worker.ts';

/** The ops a built worker answers besides its review (read from its source: `op === 'best'`, ...), and `plays` if `best` can be asked about given plays. */
export function workerOps(workerSource: string): string[] {
  return [...new Set([...workerSource.matchAll(/op\s*===\s*['"](\w+)['"]/g)].map(m => m[1]).concat(/\bd\.plays\b/.test(workerSource) ? 'plays' : []))].sort();
}

export interface RustBest { choice?: string; values?: [string, number][]; value?: number; p1_win?: number; sims?: number; error?: string }

export class RustHost implements RustEngine {
  private proc: ChildProcess;
  private waiting = new Map<number, (r: RustBest) => void>();
  private next = 1;
  /** `dist`: the engine build to load (worker.js + vgc.wasm); default VGC_ENGINE_DIST or site/engine. */
  constructor(dist?: string) {
    const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/rust-host.cjs');
    this.proc = spawn(process.execPath, [script], { stdio: ['pipe', 'pipe', 'inherit'], env: { ...process.env, VGC_WORKER_WRAP: JSON.stringify(SPREADS), ...(dist ? { VGC_ENGINE_DIST: dist } : {}) } });
    createInterface({ input: this.proc.stdout! }).on('line', line => {
      const m = JSON.parse(line);
      this.waiting.get(m.id)?.(m);
      this.waiting.delete(m.id);
    });
  }
  ask(msg: Record<string, unknown>): Promise<any> {
    const id = this.next++;
    return new Promise(res => {
      this.waiting.set(id, res);
      this.proc.stdin!.write(JSON.stringify({ ...msg, id }) + '\n');
    });
  }
  best(pos: EnginePosition, ms: number, top = 200): Promise<RustBest> {
    return this.ask({ op: 'best', log: pos.log, request: pos.request, ms, sheets: pos.sheets, teams: pos.teams, top });
  }
  /**
   * The Engine's human-play model for one side (no search), as label key -> probability.
   * Keys are our labels joined with ' / ' (labelKey), so they match across sampled worlds.
   */
  async policy(pos: EnginePosition, who: 'self' | 'opp', top = 30): Promise<Record<string, number>> {
    const out = await this.ask({ op: 'policy', who, log: pos.log, request: pos.request, sheets: pos.sheets, teams: pos.teams, top });
    if (out.error || !out.policy) throw new Error(out.error || 'no policy');
    return priorFromPolicy(pos, who, out.policy);
  }
  close() { this.proc.kill(); }
}
