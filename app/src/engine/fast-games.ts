/**
 * Tyranitar's battles (games/, built to web/games.wasm): whole games between two teams, many times
 * faster than the simulator's (sim.ts), with players that look one turn ahead. They predict real ladder results
 * better too (docs/BENCHMARKS.md). Each worker has its own copy.
 */
export interface MatchItem {
  /** Two teams as Showdown pastes. */
  a: string;
  b: string;
  /** Same seed and game number, same luck, whatever team `a` is. */
  seed: number;
  /** Games lo..hi-1. */
  lo: number;
  hi: number;
  /** Quick games that first decide what each side likes to bring; 0: any four are as likely. */
  scout: number;
}
interface Exports {
  memory: WebAssembly.Memory;
  buffer(n: number): number;
  team(len: number): number;
  play_games(a: number, b: number, seed: number, lo: number, hi: number, scout: number): number;
}

export class FastGames {
  private teams = new Map<string, number>();
  private constructor(private x: Exports) {}

  static async load(bytes: BufferSource): Promise<FastGames> {
    const { instance } = await WebAssembly.instantiate(bytes, {});
    return new FastGames(instance.exports as unknown as Exports);
  }

  /** The team's number, or -1 when Tyranitar lacks a Pokémon, move or item in it. */
  team(paste: string): number {
    let id = this.teams.get(paste);
    if (id === undefined) {
      const text = new TextEncoder().encode(paste);
      const at = this.x.buffer(text.length);
      new Uint8Array(this.x.memory.buffer, at, text.length).set(text);
      this.teams.set(paste, id = this.x.team(text.length));
    }
    return id;
  }

  /** 1 for each game `a` wins, 0 for a loss, all items in a row. NaN when a team can't be read. */
  play(items: MatchItem[]): number[] {
    return items.flatMap(({ a, b, seed, lo, hi, scout }) => {
      const x = this.team(a), y = this.team(b);
      if (x < 0 || y < 0) return new Array<number>(hi - lo).fill(NaN);
      const at = this.x.play_games(x, y, seed, lo, hi, scout);
      return Array.from(new Float32Array(this.x.memory.buffer, at, hi - lo));
    });
  }
}
