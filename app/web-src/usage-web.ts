/**
 * Browser build of src/data/usage.ts: Smogon's stats server sends no CORS headers, so the build
 * pre-bakes each regulation's compacted usage into data/usage/<format>.json next to the page.
 */
export type { Dist, UsageEntry, UsageData } from '../src/data/usage.ts';
import type { UsageData } from '../src/data/usage.ts';

const memo = new Map<string, Promise<UsageData | null>>();

export function loadUsage(formatId: string): Promise<UsageData | null> {
  let p = memo.get(formatId);
  if (!p) {
    p = fetch(new URL(`data/usage/${formatId}.json`, self.location.href)).then(async r => {
      if (r.status === 404) return null;
      if (!r.ok) throw new Error(`Could not load usage stats (HTTP ${r.status}).`);
      return (await r.json()) as UsageData | null;
    });
    p.catch(() => memo.delete(formatId));
    memo.set(formatId, p);
  }
  return p;
}
