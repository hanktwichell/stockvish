// Turns the app's engine messages ({op, log, request, ...}) into the position JSON the native engine reads.
//
// The code that does this belongs to the Engine project and is bundled in its WebAssembly worker, together with a call
// into the module. So we run that worker as it is, with a stand-in for the module that hands back what it was called
// with (the interface in engine/src/wasm.rs) instead of searching. Nothing of theirs is copied here.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export function positionBuilder(workerFile) {
  let memory = new ArrayBuffer(0);
  let outLen = 0;
  const reply = json => {
    const bytes = new TextEncoder().encode(json);
    memory = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length);
    outLen = bytes.length;
    return 0;
  };
  const text = len => new TextDecoder().decode(new Uint8Array(memory, 0, len));
  const exports = {
    memory: { get buffer() { return memory; } },
    vgc_alloc: len => { memory = new ArrayBuffer(Math.max(1, len)); return 0; },
    vgc_free: () => {},
    vgc_out_len: () => outLen,
    vgc_best: (p, len, ms, seed, top) => reply(`{"job":{"op":"best","ms":${ms},"seed":${seed},"top":${top},"state":${text(len)}}}`),
    vgc_policy: (p, len, top, opp) => reply(`{"job":{"op":"policy","top":${top},"opp":${opp !== 0},"state":${text(len)}}}`),
  };

  const waiting = new Map();
  let next = 1;
  const scope = { postMessage: m => { waiting.get(m.id)?.(m); waiting.delete(m.id); } };
  const context = vm.createContext({
    self: scope, TextEncoder, TextDecoder, performance, console,
    fetch: async () => ({ arrayBuffer: async () => null }),
  });
  vm.runInContext('WebAssembly', context).instantiate = async () => ({ instance: { exports } });
  vm.runInContext(readFileSync(workerFile, 'utf8'), context, { filename: workerFile });

  /** {job, sheets} for a message, or {error}. */
  return msg => new Promise(resolve => {
    const id = next++;
    waiting.set(id, resolve);
    scope.onmessage({ data: { ...msg, id } });
  });
}
