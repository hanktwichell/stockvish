/** Node client for scripts/rust-host.cjs: the Rust engine's `best` on a position from positionLog(). */
import { spawn, type ChildProcess } from 'node:child_process';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { EnginePosition } from './position-log.ts';

export interface RustBest { choice?: string; values?: [string, number][]; value?: number; p1_win?: number; sims?: number; error?: string }

export class RustHost {
  private proc: ChildProcess;
  private waiting = new Map<number, (r: RustBest) => void>();
  private next = 1;
  constructor() {
    const script = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/rust-host.cjs');
    this.proc = spawn(process.execPath, [script], { stdio: ['pipe', 'pipe', 'inherit'] });
    createInterface({ input: this.proc.stdout! }).on('line', line => {
      const m = JSON.parse(line);
      this.waiting.get(m.id)?.(m);
      this.waiting.delete(m.id);
    });
  }
  best(pos: EnginePosition, ms: number, top = 200): Promise<RustBest> {
    const id = this.next++;
    return new Promise(res => {
      this.waiting.set(id, res);
      this.proc.stdin!.write(JSON.stringify({ op: 'best', id, log: pos.log, request: pos.request, ms, sheets: pos.sheets, teams: pos.teams, top }) + '\n');
    });
  }
  close() { this.proc.kill(); }
}
