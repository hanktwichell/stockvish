'use strict';
// What play has shown about each hidden set, apart from what the harness believed beforehand: makes the harness's
// inference (engine/harness/infer.js) keep, per particle, the sum of the log likelihoods of everything it has read from
// the battle (damage dealt and taken against the sixteen rolls, who moved first, items and abilities that would have
// shown by now), and gives it out per Pokémon as likelihood ratios that `metagross/src/belief.rs` multiplies onto its own
// prior (`evidence` on an entry of the other side):
//   {item: {id: L}, ability: {id: L}, spread: [[nature, [hp, atk, def, spa, spd, spe], L], ...]}
// each L the chance of what was seen given that item / ability / nature and points, the largest of a table set to 1.
// A table is left out when play has said nothing on it. What a reveal says outright (a move, an item or ability shown)
// is not in here: the state has it. Nor is what the harness's own book of teams makes of a revealed move.
//   const {install, evidenceFor} = require('./evidence'); install(require(H + '/infer'));
//   state.sides[foe].pokemon[i].evidence = evidenceFor(inference)[i]
const STATS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

function install(infer) {
  const B = infer.Belief.prototype;
  if (B.__evidence) return;
  B.__evidence = true;
  const reweight = B.reweight, addMove = B.addMove;
  B.reweight = function (f, key) {
    const before = this.particles.map(p => p.logw);
    const out = reweight.call(this, f, key);
    if (!this.__quiet) {
      // normalising moves every particle by the same amount, which no ratio sees
      this.particles.forEach((p, i) => { p.ev = (p.ev || 0) + (p.logw - before[i]); });
    }
    return out;
  };
  B.addMove = function (move) {
    this.__quiet = true;
    try { return addMove.call(this, move); } finally { this.__quiet = false; }
  };
}

/** Per entry of the other side's list (as `Inference.forState` orders them): the tables above, or null. */
function evidenceFor(inf) {
  if (!inf.beliefs) return null;
  return inf.beliefs.map(b => {
    if (!b || !b.particles.some(p => p.ev)) return null;
    const ps = b.particles.filter(p => isFinite(p.logw) && p.logw > -50);
    if (!ps.length) return null;
    const post = ps.map(p => Math.exp(p.logw));
    const prior = ps.map((p, i) => post[i] * Math.exp(-Math.max(-50, Math.min(50, p.ev || 0))));
    const table = keyOf => {
      const m = new Map();
      ps.forEach((p, i) => {
        const k = keyOf(p);
        const x = m.get(k) || [0, 0];
        x[0] += post[i]; x[1] += prior[i];
        m.set(k, x);
      });
      const l = [...m].map(([k, x]) => [k, x[1] > 0 ? x[0] / x[1] : 0]);
      const top = Math.max(...l.map(x => x[1]));
      if (!(top > 0)) return null;
      const out = l.map(([k, v]) => [k, +(v / top).toPrecision(4)]);
      return out.every(x => x[1] > 0.99) ? null : out;
    };
    const out = {};
    const item = table(p => p.item), ability = table(p => p.ability);
    const spread = table(p => { const s = b.spread(p); return s.nature.toLowerCase() + ':' + STATS.map(k => s.sp[k]).join('/'); });
    if (item) out.item = Object.fromEntries(item);
    if (ability) out.ability = Object.fromEntries(ability);
    if (spread) out.spread = spread.map(([k, v]) => { const [n, sp] = k.split(':'); return [n, sp.split('/').map(Number), v]; });
    return Object.keys(out).length ? out : null;
  });
}

module.exports = {install, evidenceFor};
