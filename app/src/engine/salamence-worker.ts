/**
 * Stockvish Salamence in the Engine's own worker (engine/web/src/worker.js): the same messages in and out, with
 * `best` answered by web/salamence.wasm (salamence/, built by scripts/build-salamence.ts). The worker loads `vgc.wasm` from its own
 * folder, so this one is served beside that module, as salamence/worker.js and salamence/vgc.wasm.
 */
export const salamenceWorker = (engineWorker: string) => `// Stockvish Salamence answers "best" here: the Engine's worker below, with its module's function swapped.
{
  const make = WebAssembly.instantiate;
  WebAssembly.instantiate = async (bytes, imports) => {
    const { instance: { exports: e } } = await make(bytes, imports);
    let own = false;
    return { instance: { exports: { ...e,
      vgc_best: (...a) => { own = true; return e.sal_best(...a); },
      vgc_policy: (...a) => { own = false; return e.vgc_policy(...a); },
      vgc_out_len: () => own ? e.sal_out_len() : e.vgc_out_len(),
    } } };
  };
}
${engineWorker}`;
