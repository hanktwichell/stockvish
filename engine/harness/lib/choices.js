'use strict';
// Legal choice enumeration for a doubles Showdown request (the JSON in |request| / side.activeRequest).
//
// Target numbers follow Showdown: 1 and 2 are the foe slots (a, b), -1 and -2 are our own slots.
// A choice for the whole side is the per-slot choices joined by ", ", e.g. "move 1 2 mega, switch 3".

const NEEDS_TARGET = new Set(['normal', 'any', 'adjacentAlly', 'adjacentAllyOrSelf', 'adjacentFoe']);

function isFainted(p) {
  return !p || / fnt$/.test(p.condition) || p.condition === '0 fnt';
}

/** Targets a move of the given target type can take from active slot `slot` (0/1). */
function moveTargets(targetType, slot, opts = {}) {
  if (!targetType || !NEEDS_TARGET.has(targetType)) return [null];
  const self = -(slot + 1);
  const ally = -((1 - slot) + 1);
  const foes = [1, 2].filter(t => !opts.foeAlive || opts.foeAlive[t - 1] !== false);
  const foeTargets = foes.length ? foes : [1, 2];
  const allyOk = opts.allyAlive !== false;
  switch (targetType) {
  case 'adjacentFoe': return foeTargets;
  case 'adjacentAlly': return allyOk ? [ally] : [ally];
  case 'adjacentAllyOrSelf': return allyOk ? [ally, self] : [self];
  default: // normal, any
    return opts.noAllyTargets || !allyOk ? foeTargets : [...foeTargets, ally];
  }
}

/**
 * Options for one active slot of a move request. Each option is {choice, kind, moveIndex, move, target, mega, switchTo}.
 * opts: {foeAlive: [bool,bool], noAllyTargets: bool, noMega: bool}
 */
function slotOptions(request, slot, opts = {}) {
  const side = request.side;
  const mon = side.pokemon[slot];
  const act = request.active && request.active[slot];
  if (!act || isFainted(mon) || mon.commanding) return [{choice: 'pass', kind: 'pass'}];
  const allyAlive = !isFainted(side.pokemon[1 - slot]);
  const out = [];
  const megaFlags = [''];
  if (!opts.noMega) {
    if (act.canMegaEvo) megaFlags.push(' mega');
    if (act.canMegaEvoX) megaFlags.push(' megax');
    if (act.canMegaEvoY) megaFlags.push(' megay');
  }
  act.moves.forEach((m, i) => {
    if (m.disabled) return;
    // (in singles Showdown takes a move without a target, and refuses the slots that aren't there)
    const targets = m.target && request.active.length > 1 ? moveTargets(m.target, slot, {...opts, allyAlive}) : [null];
    for (const t of targets) {
      for (const mg of megaFlags) {
        const choice = `move ${i + 1}${t === null ? '' : ' ' + t}${mg}`;
        out.push({choice, kind: 'move', moveIndex: i, move: m.id, target: t, mega: mg.trim()});
      }
    }
  });
  if (!act.trapped) {
    for (const k of benchIndices(request)) out.push({choice: `switch ${k + 1}`, kind: 'switch', switchTo: k});
  }
  if (!out.length) out.push({choice: 'move 1', kind: 'move', moveIndex: 0, move: act.moves[0] && act.moves[0].id});
  return out;
}

/** Indices (0-based into side.pokemon) of Pokémon that can be switched in. */
function benchIndices(request) {
  const side = request.side;
  const nActive = (request.active || request.forceSwitch || [0, 0]).length;
  const res = [];
  side.pokemon.forEach((p, k) => {
    if (k < nActive) return;
    if (isFainted(p) || p.reviving) return;
    res.push(k);
  });
  return res;
}

/** Whether the slot's Pokémon used Revival Blessing: its "switch" picks who comes back, one of our fainted Pokémon. */
function revivingSlot(request, slot) {
  const p = request.side.pokemon[slot];
  return !!(request.forceSwitch && request.forceSwitch[slot] && p && p.reviving);
}

/** Per-slot options for a forced switch request. */
function switchSlotOptions(request, slot) {
  if (!request.forceSwitch[slot]) return [{choice: 'pass', kind: 'pass'}];
  if (revivingSlot(request, slot)) {
    return request.side.pokemon.map((p, k) => ({choice: `switch ${k + 1}`, kind: 'switch', switchTo: k}))
      .filter(o => isFainted(request.side.pokemon[o.switchTo]));
  }
  const bench = benchIndices(request);
  if (!bench.length) return [{choice: 'pass', kind: 'pass'}];
  const out = bench.map(k => ({choice: `switch ${k + 1}`, kind: 'switch', switchTo: k}));
  // more slots to fill than Pokémon left: some forced slot passes (which one is up to the player)
  if (bench.length < forcedCount(request)) out.push({choice: 'pass', kind: 'pass'});
  return out;
}

function forcedCount(request) {
  return request.forceSwitch ? request.forceSwitch.filter(Boolean).length : 0;
}

function combinable(a, b) {
  if (a.kind === 'switch' && b.kind === 'switch' && a.switchTo === b.switchTo) return false;
  if (a.mega && b.mega) return false;
  return true;
}

/**
 * Whether per-slot options (one per slot) make a legal joint choice: no two switches to the same Pokémon, one Mega
 * at most, and on a forced switch exactly min(Pokémon left, slots to fill) switches (Showdown refuses passing while
 * a Pokémon could come in, and there are not enough for every slot).
 */
function jointOk(request, slots) {
  if (slots.length === 2 && !combinable(slots[0], slots[1])) return false;
  if (request.forceSwitch) {
    // a revival takes one of these switches, and is made even when nobody is left to switch in
    const reviving = request.forceSwitch.filter((_, slot) => revivingSlot(request, slot)).length;
    const need = Math.max(reviving, Math.min(benchIndices(request).length, forcedCount(request)));
    if (slots.filter(o => o.kind === 'switch').length !== need) return false;
  }
  return true;
}

/** Joint per-slot option lists for any non-preview request: [[opts slot0], [opts slot1]]. */
function perSlot(request, opts = {}) {
  if (request.forceSwitch) return request.forceSwitch.map((_, i) => switchSlotOptions(request, i));
  if (request.active) return request.active.map((_, i) => slotOptions(request, i, opts));
  return [];
}

/**
 * All legal joint choices for the side (strings), for move and switch requests.
 * For forced switches where fewer Pokémon remain than slots to fill, the extra slot passes.
 */
function jointChoices(request, opts = {}) {
  if (request.wait) return [];
  if (request.teamPreview) return teamPreviewChoices(request);
  const slots = perSlot(request, opts);
  if (slots.length === 1) return slots[0].map(o => o.choice);
  const res = [];
  for (const a of slots[0]) {
    for (const b of slots[1]) if (jointOk(request, [a, b])) res.push(`${a.choice}, ${b.choice}`);
  }
  return res;
}

/** Team preview: all ordered picks of `size` from the team (first two lead). Returned as "team 1234". */
function teamPreviewChoices(request, ordered = false) {
  const n = request.side.pokemon.length;
  const size = request.maxChosenTeamSize || Math.min(4, n);
  const res = [];
  const rec = (cur, used) => {
    if (cur.length === size) {
      // the order of the back two does not matter for play: canonicalise unless asked
      if (!ordered && size > 2) {
        const back = cur.slice(2);
        for (let i = 1; i < back.length; i++) if (back[i] < back[i - 1]) return;
        if (cur[0] > cur[1]) return; // lead slots a/b: canonicalise too (positions are symmetric for preview)
      }
      res.push('team ' + cur.map(x => x + 1).join(''));
      return;
    }
    for (let i = 0; i < n; i++) if (!used.has(i)) { used.add(i); cur.push(i); rec(cur, used); cur.pop(); used.delete(i); }
  };
  rec([], new Set());
  return res;
}

/** Uniformly random legal choice, sampling each slot independently (re-drawing on conflicts). */
function randomChoice(request, rand, opts = {}) {
  if (request.wait) return null;
  if (request.teamPreview) {
    const n = request.side.pokemon.length;
    const size = request.maxChosenTeamSize || Math.min(4, n);
    const idx = rand.shuffle([...Array(n).keys()]).slice(0, size);
    return 'team ' + idx.map(x => x + 1).join('');
  }
  const slots = perSlot(request, opts);
  for (let tries = 0; tries < 50; tries++) {
    const picks = slots.map(s => s[rand.int(s.length)]);
    if (!jointOk(request, picks)) continue;
    return picks.map(p => p.choice).join(', ');
  }
  const all = jointChoices(request, opts);
  return all.length ? all[rand.int(all.length)] : 'default';
}

/**
 * Whether Showdown rejected a legal-looking choice for something the request had hidden: a trap nobody had seen, or a
 * move Imprison seals. The request it sends next shows it. (A move shown as disabled never gets this far: see legalize.)
 */
function hiddenRejection(error) {
  return /trapped|'s [^|]+ is disabled/i.test(error || '');
}

module.exports = {
  NEEDS_TARGET, isFainted, moveTargets, slotOptions, switchSlotOptions, revivingSlot, benchIndices, perSlot, jointChoices,
  teamPreviewChoices, randomChoice, combinable, jointOk, hiddenRejection,
};
