/** Browser build of src/data/curated.ts: the build bakes data/curated/<format>.json. */
export type { CuratedTeam, EventTeam, EventTop, Curated } from '../src/data/curated.ts';
import type { Curated } from '../src/data/curated.ts';

export async function loadCurated(formatId: string): Promise<Curated | null> {
  const r = await fetch(new URL(`data/curated/${formatId}.json`, self.location.href));
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`Could not load tournament teams (HTTP ${r.status}).`);
  return (await r.json()) as Curated | null;
}
