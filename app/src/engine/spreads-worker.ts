/**
 * The Engine's worker (engine/web/src/worker.js), told what is likely about the opponent's stat points.
 *
 * An open sheet shows no points, and the worker reads none from the one it's given: the engine then draws them from what
 * people run. But the position it's handed may list sets for each of the opponent's Pokémon, with weights
 * (`with_inferred` in engine/src/position.rs): a search plays the likeliest and draws the others. A message with
 * `spreads`, [{species, sets: [{w, evs}]}], fills that list in on the way to the module. Without it nothing changes.
 */
import type { StatsTable } from '../ps.ts';

export interface MonSpreads { species: string; sets: { w: number; evs: StatsTable }[] }

/** What goes before and after the worker's own source. */
export const SPREADS: [string, string] = [`// Stockvish: a message's "spreads" (the opponent's likely stat points) reach the engine here; the Engine's worker is below.
{
  const make = WebAssembly.instantiate, id = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const tell = text => {
    const state = JSON.parse(text), foe = state.sides && state.sides[1 - state.side], list = self.spreads.map(x => ({ id: id(x.species), sets: x.sets }));
    for (const p of (foe && foe.pokemon) || []) {
      const at = id(p.baseSpecies || p.species), of = list.find(x => x.id === at) || list.find(x => x.id.startsWith(at) || at.startsWith(x.id));
      if (of && of.sets.length && !p.sets) p.sets = of.sets.map(s => ({ w: s.w, sp: s.evs }));
    }
    return JSON.stringify(state);
  };
  WebAssembly.instantiate = async (bytes, imports) => {
    const { instance: { exports: e } } = await make(bytes, imports), out = { ...e };
    for (const f of ['vgc_best', 'vgc_policy', 'sal_best']) if (e[f]) out[f] = (p, n, ...rest) => {
      if (!self.spreads) return e[f](p, n, ...rest);
      const b = new TextEncoder().encode(tell(new TextDecoder().decode(new Uint8Array(e.memory.buffer, p, n)))), q = e.vgc_alloc(b.length);
      new Uint8Array(e.memory.buffer, q, b.length).set(b);
      try { return e[f](q, b.length, ...rest); } finally { e.vgc_free(q, b.length); }
    };
    return { instance: { exports: out } };
  };
}
`, `
// One message at a time, each with its own points.
{
  const answer = self.onmessage;
  let last = Promise.resolve();
  self.onmessage = e => last = last.then(() => { self.spreads = e.data && e.data.spreads; return answer(e); });
}
`];
export const spreadsWorker = (worker: string) => SPREADS[0] + worker + SPREADS[1];
