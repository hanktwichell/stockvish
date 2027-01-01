'use strict';
// For the trials only: node --require throw.js with THROW=DIR. When DIR/ours, DIR/foe or DIR/loose appears, the next choice (after the preview) of our player, of the other one, or of either throws an error once: the first two inside the player's promise, `loose` outside of any (nothing can catch it).
const M = require('module'), fs = require('fs'), path = require('path'), D = process.env.THROW, old = M.prototype.require, there = f => { try { fs.unlinkSync(path.join(D, f)); return true; } catch { return false; } };
M.prototype.require = function(id) {
  const x = old.call(this, id); if (!D || !/engine_player\.js$/.test(id) || x.fromSpec.wrapped) return x; const who = id.startsWith(path.resolve(process.env.FOE || process.env.B)) ? 'foe' : 'ours', make = x.fromSpec;
  const wrapped = spec => { const p = make(spec), c = p.choose.bind(p); p.choose = async (q, k) => { if (!q.teamPreview && !k.warm) { if (there(who)) throw new Error(`made to throw, ${who}`); if (there('loose')) setImmediate(() => { throw new Error('made to throw, loose'); }); } return c(q, k); }; return p; }; wrapped.wrapped = true;
  return {...x, fromSpec: wrapped};
};
