'use strict';
// Baseline players for harness/battle.js.
//   random     - uniformly random legal choice per slot (random team preview)
//   heuristic  - best immediate damage (via @smogon/calc Champions mechanics) with spread/ally awareness, KO
//                and overkill sense, Fake Out on the first turn out, Protect when threatened, speed control,
//                matchup-based switching and team preview
//   engine[:opts] / stub[:opts] - see engine_player.js
//
// Information discipline: the heuristic reads its own side fully, the opponent's open team sheet (ctx.oppSheet:
// species, items, abilities, moves) and public battle state (species/forme, HP fraction, status, boosts, field,
// side conditions, revealed item loss). For the opponent's unknown stat points and nature it assumes the most
// common spread from data/usage.json.
const {dex, toID} = require('./lib/sd');
const {randomChoice, slotOptions, switchSlotOptions, benchIndices, combinable, isFainted} = require('./lib/choices');
const C = require('./lib/calc');
const usage = require('../data/usage.json').species;

const usageById = new Map(Object.entries(usage).map(([k, v]) => [toID(k), v]));

function randomPlayer() {
  const choose = (request, ctx) => randomChoice(request, ctx.rng);
  return {name: 'random', choose};
}

// ---------------------------------------------------------------------------------------------------------------
// helpers

const PROTECT = new Set(['protect', 'detect', 'spikyshield', 'kingsshield', 'banefulbunker', 'silktrap',
  'burningbulwark', 'obstruct', 'maxguard']);
const SLEEP = new Set(['spore', 'sleeppowder', 'hypnosis', 'yawn', 'lovelykiss', 'sing', 'grasswhistle', 'darkvoid']);
const SETUP = new Set(['swordsdance', 'nastyplot', 'calmmind', 'dragondance', 'bulkup', 'quiverdance', 'shellsmash',
  'coil', 'irondefense', 'tailglow', 'geomancy', 'victorydance', 'agility', 'rockpolish', 'shiftgear', 'growth',
  'workup', 'howl', 'bellydrum', 'filletaway', 'tidyup']);
const HEAL = new Set(['recover', 'roost', 'slackoff', 'moonlight', 'synthesis', 'morningsun', 'softboiled',
  'strengthsap', 'shoreup', 'milkdrink', 'healorder', 'lifedew', 'junglehealing', 'lunarblessing']);
const WEATHER_MOVES = {sunnyday: 'sunnyday', raindance: 'raindance', sandstorm: 'sandstorm', snowscape: 'snowscape',
  chillyreception: 'snowscape'};
const TERRAIN_MOVES = {electricterrain: 1, grassyterrain: 1, mistyterrain: 1, psychicterrain: 1};
const SPEED_DROP = new Set(['icywind', 'electroweb', 'bulldoze', 'rocktomb', 'mudshot', 'lowsweep', 'scaryface',
  'stringshot', 'cottonspore']);

function mostCommonSpread(species) {
  const u = usageById.get(toID(species));
  if (u && u.spreads && u.spreads.length) {
    const [nature, sp] = u.spreads[0][0].split(':');
    const v = sp.split('/').map(Number);
    return {nature, sp: {hp: v[0], atk: v[1], def: v[2], spa: v[3], spd: v[4], spe: v[5]}};
  }
  return {nature: 'Serious', sp: {hp: 16, atk: 16, def: 8, spa: 16, spd: 8, spe: 2}};
}

function sideFlags(side) {
  const sc = side.sideConditions;
  return {tailwind: !!sc.tailwind, reflect: !!sc.reflect, lightScreen: !!sc.lightscreen, auroraVeil: !!sc.auroraveil};
}

/** Public snapshot for the heuristic. Own side: full info. Foes: species, HP fraction, status, boosts, sheet. */
function snapshot(ctx) {
  const b = ctx.battle;
  const me = b.sides[ctx.sideIndex];
  const foe = b.sides[1 - ctx.sideIndex];
  const field = {
    weather: b.field.isWeather('') ? '' : b.field.weather, terrain: b.field.terrain,
    trickRoom: !!b.field.pseudoWeather.trickroom, gravity: !!b.field.pseudoWeather.gravity,
  };
  const own = me.pokemon.map(p => ({
    ref: p, species: p.species.name, ability: p.ability, item: p.item, nature: p.set.nature, sp: p.set.evs,
    moves: p.moveSlots.map(m => m.id), boosts: {...p.boosts}, status: p.status, hpFrac: p.hp / p.maxhp,
    curHP: p.hp, fainted: p.fainted, active: p.isActive ? p.position : null,
    firstTurn: p.isActive && p.activeMoveActions === 0, protectCount: p.volatiles.stall ? p.volatiles.stall.counter : 0,
    lastMove: p.lastMove ? p.lastMove.id : '', canMega: !!(p.canMegaEvo), types: p.getTypes(),
    spe: p.getStat('spe'),
  }));
  const sheetBySpecies = new Map(ctx.oppSheet.map(s => [toID(dex.species.get(s.species).baseSpecies), s]));
  const foes = foe.active.map((p, slot) => {
    if (!p || p.fainted) return null;
    const sheet = sheetBySpecies.get(toID(p.species.baseSpecies)) || {moves: [], ability: '', item: ''};
    const spread = mostCommonSpread(p.species.name);
    // item: as on the sheet unless it was visibly removed/consumed (public via -enditem / knock off)
    const item = p.item ? sheet.item : '';
    const est = C.mkPokemon({species: p.species.name, nature: spread.nature, sp: spread.sp, ability: sheet.ability,
      item});
    return {ref: p, slot, species: p.species.name, ability: sheet.ability, item, moves: sheet.moves.map(toID),
      boosts: {...p.boosts}, status: p.status, hpFrac: p.hp / p.maxhp, types: p.getTypes(), spread,
      spe: est.stats.spe * boostMult(p.boosts.spe) * (p.status === 'par' ? 0.5 : 1) *
        (foe.sideConditions.tailwind ? 2 : 1)};
  });
  return {b, me, foe, field, own, foes, mySide: sideFlags(me), foeSide: sideFlags(foe)};
}

function boostMult(n) {
  n = n || 0;
  return n >= 0 ? (2 + n) / 2 : 2 / (2 - n);
}

function calcOwn(o, mega) {
  let species = o.species;
  if (mega) {
    const it = dex.items.get(o.item);
    if (it.megaStone) species = typeof it.megaStone === 'string' ? it.megaStone : Object.values(it.megaStone)[0];
  }
  const sp = dex.species.get(species);
  const ability = mega && sp.abilities ? sp.abilities[0] : o.ability;
  return C.mkPokemon({species, nature: o.nature, sp: o.sp, ability, item: o.item, boosts: o.boosts, status: o.status,
    curHP: o.curHP});
}

function calcFoe(f) {
  return C.mkPokemon({species: f.species, nature: f.spread.nature, sp: f.spread.sp, ability: f.ability, item: f.item,
    boosts: f.boosts, status: f.status, hpFrac: f.hpFrac});
}

// ---------------------------------------------------------------------------------------------------------------

function heuristicPlayer(opts = {}) {
  const noise = opts.noise ?? 0.05;

  function damageFrac(att, def, move, field, defCurHP) {
    const rs = C.rolls(att, def, move, field);
    if (!rs) return {avg: 0, min: 0};
    const s = C.summary(rs);
    const hp = Math.max(1, defCurHP ?? def.curHP());
    return {avg: Math.min(1, s.avg / hp), min: Math.min(1, s.min / hp), raw: s};
  }

  /** Best expected damage fraction (of current HP) the attacker deals to the defender with any of its moves. */
  function bestDamage(att, def, moves, field) {
    let best = 0;
    for (const m of moves) {
      const mv = dex.moves.get(m);
      if (!mv.exists || mv.category === 'Status') continue;
      const d = damageFrac(att, def, mv.name, field);
      const acc = mv.accuracy === true ? 1 : mv.accuracy / 100;
      best = Math.max(best, d.avg * acc);
    }
    return best;
  }

  function fieldFor(snap, attackerIsMe) {
    const atkSide = attackerIsMe ? snap.mySide : snap.foeSide;
    const defSide = attackerIsMe ? snap.foeSide : snap.mySide;
    return C.mkField({weather: snap.field.weather, terrain: snap.field.terrain, gravity: snap.field.gravity,
      attacker: atkSide, defender: defSide});
  }

  /** Threat a foe poses to each of my active mons: best damage fraction. */
  function threats(snap) {
    const field = fieldFor(snap, false);
    const res = {};
    for (const f of snap.foes) {
      if (!f) continue;
      const fp = calcFoe(f);
      for (const o of snap.own) {
        if (o.active === null || o.fainted) continue;
        const d = bestDamage(fp, calcOwn(o, false), f.moves, field);
        res[`${f.slot}:${o.active}`] = d;
      }
    }
    return res;
  }

  /** Matchup of an own mon vs the current foes: offense minus defense (fractions of HP). */
  function matchup(snap, o) {
    let off = 0, def = 0;
    const me = calcOwn(o, o.canMega);
    for (const f of snap.foes) {
      if (!f) continue;
      const fp = calcFoe(f);
      off += bestDamage(me, fp, o.moves, fieldFor(snap, true));
      def += bestDamage(fp, calcOwn(o, false), f.moves, fieldFor(snap, false)) / Math.max(0.05, o.hpFrac);
    }
    return off - 0.8 * def;
  }

  /**
   * Evaluates one slot option: returns {dmg: [foe0, foe1] (fractions of current HP), ko: [..], val: non-damage value}.
   */
  function evalOption(snap, o, opt, ctx, thr) {
    const res = {dmg: [0, 0], ko: [0, 0], val: 0};
    if (opt.kind === 'pass') return res;
    if (opt.kind === 'switch') {
      const cand = snap.own[opt.switchTo];
      const gain = matchup(snap, cand) - matchup(snap, o);
      res.val = gain - (opts.switchCost ?? 0.6) - (snap.b.turn <= 1 ? 0.3 : 0);
      return res;
    }
    const mv = dex.moves.get(opt.move);
    if (!mv.exists) return res;
    const mega = !!opt.mega;
    const me = calcOwn(o, mega);
    const field = fieldFor(snap, true);
    const acc = mv.accuracy === true ? 1 : mv.accuracy / 100;
    const allySlot = 1 - o.active;
    const ally = snap.own.find(x => x.active === allySlot && !x.fainted);
    if (mega) res.val += 0.15;

    if (mv.id === 'fakeout') {
      if (!o.firstTurn) { res.val = -1; return res; }
      const tIdx = opt.target - 1;
      const f = snap.foes[tIdx];
      if (!f) { res.val = -1; return res; }
      const immune = f.types.includes('Ghost') || ['innerfocus', 'armortail', 'queenlymajesty', 'dazzling']
        .includes(toID(f.ability)) || (snap.field.terrain === 'psychicterrain' && !f.types.includes('Flying') &&
        toID(f.ability) !== 'levitate');
      const allyArmorTail = snap.foes.some(x => x && ['armortail', 'queenlymajesty', 'dazzling'].includes(toID(x.ability)));
      if (immune || allyArmorTail) { res.val = -0.5; return res; }
      const d = damageFrac(me, calcFoe(f), mv.name, field);
      res.dmg[tIdx] = d.avg;
      let foeThreat = 0;
      for (const o2 of snap.own) if (o2.active !== null && !o2.fainted) foeThreat += thr[`${tIdx}:${o2.active}`] || 0;
      res.val += 0.35 + 0.5 * Math.min(1.5, foeThreat);
      return res;
    }

    if (mv.category !== 'Status') {
      // which foes / allies does it hit?
      let hitsFoes = [];
      let hitsAlly = false;
      if (mv.target === 'allAdjacentFoes') hitsFoes = [0, 1];
      else if (mv.target === 'allAdjacent') { hitsFoes = [0, 1]; hitsAlly = true; }
      else if (opt.target > 0) hitsFoes = [opt.target - 1];
      else if (opt.target < 0) hitsAlly = true; // single-target move into the ally
      else hitsFoes = [0, 1].filter(i => snap.foes[i]).slice(0, 1);
      hitsFoes = hitsFoes.filter(i => snap.foes[i]);
      for (const i of hitsFoes) {
        const f = snap.foes[i];
        const d = damageFrac(me, calcFoe(f), mv.name, field);
        res.dmg[i] = d.avg * acc;
        if (d.min >= 1) res.ko[i] = acc;
        else if (d.avg >= 1) res.ko[i] = 0.5 * acc;
      }
      if (hitsAlly && ally) {
        const allyMon = calcOwn(ally, false);
        const d = damageFrac(me, allyMon, mv.name, C.mkField({weather: snap.field.weather,
          terrain: snap.field.terrain}));
        res.val -= 1.3 * d.avg + (d.avg >= 1 ? 1 : 0);
      }
      if (SPEED_DROP.has(mv.id) && !snap.field.trickRoom) res.val += 0.08 * hitsFoes.length;
      if (mv.id === 'snarl' || mv.id === 'strugglebug') res.val += 0.05 * hitsFoes.length;
      if (mv.self && mv.self.volatileStatus === 'mustrecharge') res.val -= 0.3;
      if (mv.id === 'uturn' || mv.id === 'voltswitch' || mv.id === 'flipturn') res.val += 0.05;
      if (mv.priority > 0 && mv.id !== 'fakeout') {
        // priority is worth more against low foes; Sucker Punch fails into status moves: discount a bit
        for (const i of hitsFoes) if (snap.foes[i].hpFrac < 0.35) res.val += 0.1;
        if (mv.id === 'suckerpunch') res.val -= 0.1;
        if (snap.field.terrain === 'psychicterrain') { res.dmg = [0, 0]; res.ko = [0, 0]; }
      }
      return res;
    }

    // status moves
    const id = mv.id;
    const threatOnMe = Math.max(thr[`0:${o.active}`] || 0, thr[`1:${o.active}`] || 0) +
      0.5 * Math.min(thr[`0:${o.active}`] || 0, thr[`1:${o.active}`] || 0);
    const myAvgSpe = avg(snap.own.filter(x => x.active !== null && !x.fainted).map(x => x.spe));
    const foeAvgSpe = avg(snap.foes.filter(Boolean).map(f => f.spe));
    if (PROTECT.has(id)) {
      if (o.protectCount > 0 || o.lastMove && PROTECT.has(o.lastMove)) res.val = -0.6;
      else res.val = 0.05 + 0.55 * Math.min(1.2, threatOnMe) - (o.firstTurn ? 0.1 : 0);
      return res;
    }
    const tgt = opt.target > 0 ? snap.foes[opt.target - 1] : null;
    switch (id) {
    case 'tailwind':
      res.val = snap.mySide.tailwind || snap.field.trickRoom ? -0.5 : 0.75 + (foeAvgSpe > myAvgSpe ? 0.2 : 0);
      return res;
    case 'trickroom':
      if (snap.field.trickRoom) res.val = myAvgSpe > foeAvgSpe * 1.1 ? 0.5 : -1;
      else res.val = myAvgSpe < foeAvgSpe * 0.9 ? 0.95 : -0.3;
      return res;
    case 'helpinghand': res.val = ally ? 0.25 : -1; return res;
    case 'followme': case 'ragepowder': case 'spotlight': {
      const allyThreat = ally ? Math.max(thr[`0:${ally.active}`] || 0, thr[`1:${ally.active}`] || 0) : 0;
      res.val = ally ? 0.2 + 0.45 * Math.min(1, allyThreat) : -1;
      return res;
    }
    case 'wideguard': {
      const spread = snap.foes.some(f => f && f.moves.some(m => ['allAdjacentFoes', 'allAdjacent']
        .includes(dex.moves.get(m).target) && dex.moves.get(m).category !== 'Status'));
      res.val = spread ? 0.35 : 0.02; return res;
    }
    case 'quickguard': res.val = 0.05; return res;
    case 'partingshot': res.val = 0.3; return res;
    case 'willowisp':
      res.val = tgt && !tgt.status && !tgt.types.includes('Fire') && physical(tgt) ? 0.55 * acc : 0.02; return res;
    case 'thunderwave': case 'glare': case 'stunspore': case 'nuzzle':
      res.val = tgt && !tgt.status && tgt.spe > myAvgSpe && !snap.field.trickRoom &&
        !(id === 'thunderwave' && (tgt.types.includes('Ground') || tgt.types.includes('Electric'))) ? 0.4 * acc : 0.02;
      return res;
    case 'taunt': res.val = tgt && tgt.moves.some(m => dex.moves.get(m).category === 'Status' && !PROTECT.has(m))
      ? 0.3 : 0.02; return res;
    case 'encore': res.val = 0.12; return res;
    case 'haze': case 'clearsmog': {
      const boosts = snap.foes.reduce((s, f) => s + (f ? Object.values(f.boosts).reduce((a, x) => a + Math.max(0, x), 0) : 0), 0);
      res.val = boosts >= 2 ? 0.6 : 0; return res;
    }
    case 'reflect': res.val = snap.mySide.reflect ? -0.5 : 0.4; return res;
    case 'lightscreen': res.val = snap.mySide.lightScreen ? -0.5 : 0.4; return res;
    case 'auroraveil':
      res.val = !snap.mySide.auroraVeil && ['snowscape', 'snow', 'hail'].includes(snap.field.weather) ? 0.7 : -0.5;
      return res;
    case 'coaching': case 'decorate': case 'howl': res.val = ally ? 0.2 : 0; return res;
    case 'substitute': res.val = o.hpFrac > 0.5 ? 0.1 : -0.3; return res;
    }
    if (SLEEP.has(id)) {
      const powder = !!(mv.flags && mv.flags.powder);
      const ok = tgt && !tgt.status && !(powder && tgt.types.includes('Grass')) &&
        !['electricterrain', 'mistyterrain'].includes(snap.field.terrain) &&
        !['insomnia', 'vitalspirit', 'sweetveil', 'overcoat', 'goodasgold'].includes(toID(tgt.ability));
      res.val = ok ? (id === 'yawn' ? 0.3 : 0.75) * acc : -0.2;
      return res;
    }
    if (SETUP.has(id)) {
      const cur = Math.max(...Object.values(o.boosts).map(x => x || 0), 0);
      res.val = o.hpFrac > 0.7 && cur < 2 && threatOnMe < 0.6 ? 0.45 : 0.02;
      return res;
    }
    if (HEAL.has(id)) { res.val = o.hpFrac < 0.5 ? 0.5 : 0; return res; }
    if (WEATHER_MOVES[id]) { res.val = snap.field.weather === WEATHER_MOVES[id] ? -0.3 : 0.35; return res; }
    if (TERRAIN_MOVES[id]) { res.val = snap.field.terrain === id ? -0.3 : 0.3; return res; }
    if (id === 'pollenpuff' || id === 'healpulse' || id === 'lifedew') {
      res.val = opt.target < 0 && ally && ally.hpFrac < 0.6 ? 0.35 : 0.05; return res;
    }
    res.val = 0.08;
    return res;
  }

  function physical(f) {
    let phys = 0, spec = 0;
    for (const m of f.moves) {
      const mv = dex.moves.get(m);
      if (mv.category === 'Physical') phys++; else if (mv.category === 'Special') spec++;
    }
    return phys > spec;
  }

  function avg(xs) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0; }

  function jointValue(e0, e1) {
    let v = e0.val + e1.val;
    for (let i = 0; i < 2; i++) {
      const tot = e0.dmg[i] + e1.dmg[i];
      v += Math.min(1, tot);
      const ko = Math.max(e0.ko[i], e1.ko[i], tot >= 1.15 ? 0.7 : 0);
      v += 0.6 * ko;
    }
    return v;
  }

  function chooseMoves(request, ctx) {
    const snap = snapshot(ctx);
    const thr = threats(snap);
    const foeAlive = [0, 1].map(i => !!snap.foes[i]);
    const slots = request.active.map((_, i) => slotOptions(request, i, {foeAlive, noAllyTargets: false}));
    const evals = slots.map((opts, i) => {
      const o = snap.own.find(x => x.active === i);
      return opts.map(opt => {
        if (!o || o.fainted || opt.kind === 'pass') return {opt, e: {dmg: [0, 0], ko: [0, 0], val: 0}};
        const e = evalOption(snap, o, opt, ctx, thr);
        e.val += noise * (ctx.rng() - 0.5);
        return {opt, e};
      });
    });
    if (evals.length === 1) {
      const best = evals[0].reduce((a, b) => (jointValue(a.e, NONE) >= jointValue(b.e, NONE) ? a : b));
      return best.opt.choice;
    }
    // keep the top options per slot, then pick the best combination
    const top = evals.map(list => list
      .map(x => ({...x, solo: jointValue(x.e, NONE)}))
      .sort((a, b) => b.solo - a.solo).slice(0, 8));
    let best = null;
    for (const a of top[0]) {
      for (const b of top[1]) {
        if (!combinable(a.opt, b.opt)) continue;
        const v = jointValue(a.e, b.e);
        if (!best || v > best.v) best = {v, c: `${a.opt.choice}, ${b.opt.choice}`};
      }
    }
    return best ? best.c : randomChoice(request, ctx.rng);
  }

  function chooseSwitch(request, ctx) {
    const snap = snapshot(ctx);
    const used = new Set();
    const parts = request.forceSwitch.map((need, slot) => {
      if (!need) return 'pass';
      const opts = switchSlotOptions(request, slot).filter(o => o.kind === 'switch' && !used.has(o.switchTo));
      if (!opts.length) return 'pass';
      let best = null;
      for (const o of opts) {
        const v = matchup(snap, snap.own[o.switchTo]) + noise * (ctx.rng() - 0.5);
        if (!best || v > best.v) best = {v, o};
      }
      used.add(best.o.switchTo);
      return best.o.choice;
    });
    return parts.join(', ');
  }

  function choosePreview(request, ctx) {
    const mine = ctx.team;
    const theirs = ctx.oppSheet;
    const field = C.mkField({});
    const opp = theirs.map(s => {
      const spread = mostCommonSpread(s.species);
      return {set: s, mon: C.mkPokemon({species: s.species, nature: spread.nature, sp: spread.sp, ability: s.ability,
        item: s.item})};
    });
    const scored = mine.map((s, i) => {
      const it = dex.items.get(s.item);
      let species = s.species;
      if (it.megaStone) species = typeof it.megaStone === 'string' ? it.megaStone : Object.values(it.megaStone)[0];
      const me = C.mkPokemon({species, nature: s.nature, sp: s.evs, ability: s.ability, item: s.item});
      const meBase = C.mkPokemon({species: s.species, nature: s.nature, sp: s.evs, ability: s.ability, item: s.item});
      let score = 0;
      for (const o of opp) {
        score += bestDamage(me, o.mon, s.moves, field) - 0.7 * bestDamage(o.mon, meBase, o.set.moves, field);
      }
      const ids = s.moves.map(toID);
      let lead = 0;
      if (ids.includes('fakeout')) lead += 0.6;
      if (['intimidate', 'drizzle', 'drought', 'sandstream', 'snowwarning', 'grassysurge', 'psychicsurge',
        'electricsurge', 'mistysurge', 'prankster'].includes(toID(s.ability))) lead += 0.4;
      if (ids.includes('tailwind') || ids.includes('trickroom')) lead += 0.5;
      if (ids.includes('followme') || ids.includes('ragepowder')) lead += 0.3;
      return {i, score: score / opp.length, lead, mega: !!it.megaStone};
    });
    scored.sort((a, b) => b.score - a.score + noise * (ctx.rng() - 0.5));
    const size = request.maxChosenTeamSize || 4;
    let pick = [];
    let megas = 0;
    for (const s of scored) {
      if (pick.length >= size) break;
      if (s.mega && megas >= 1 && scored.length - pick.length > size - pick.length) continue; // one mega is plenty
      pick.push(s);
      if (s.mega) megas++;
    }
    for (const s of scored) if (pick.length < size && !pick.includes(s)) pick.push(s);
    pick.sort((a, b) => (b.lead + b.score) - (a.lead + a.score));
    return 'team ' + pick.map(s => s.i + 1).join('');
  }

  function choose(request, ctx) {
    try {
      if (request.teamPreview) return choosePreview(request, ctx);
      if (request.forceSwitch) return chooseSwitch(request, ctx);
      if (request.active) return chooseMoves(request, ctx);
    } catch (e) {
      if (process.env.HEURISTIC_DEBUG) console.error('heuristic error', e);
    }
    return randomChoice(request, ctx.rng);
  }
  return {name: 'heuristic', choose};
}
const NONE = {dmg: [0, 0], ko: [0, 0], val: 0};

/** Player registry for the CLI: "random", "heuristic[:noise]", "engine[:opts]", "stub[:opts]" (engine_player.js). */
function makePlayer(spec) {
  const [kind, ...rest] = spec.split(':');
  const arg = rest.join(':');
  switch (kind) {
  case 'random': return randomPlayer();
  case 'heuristic': return heuristicPlayer(arg ? {noise: +arg} : {});
  case 'engine': case 'eng': case 'stub': case 'engine-cts': case 'eng-cts': case 'stub-cts':
    return require('./engine_player').fromSpec(spec);
  default: throw new Error('unknown player ' + spec);
  }
}

module.exports = {randomPlayer, heuristicPlayer, makePlayer, snapshot, mostCommonSpread, benchIndices, isFainted};
