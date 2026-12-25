/**
 * Team preview: which 4 to bring and which 2 to lead.
 *
 * 1. A pairwise matchup table (every one of your Pokémon vs every one of theirs) from damage
 *    calculations and speed.
 * 2. A heuristic score for every bring-4 / lead-2 option of each side (90 x 90), solved as a matrix
 *    game to find the strongest candidates.
 * 3. The candidates are played against each other in simulated games; the win-rate matrix is solved
 *    again to produce the recommendation and the opponent's likely picks.
 */
import { Battle, Dex, toID, type PokemonSet, type PSBattle, type PSPokemon } from '../ps.ts';
import { getFormat } from '../data/formats.ts';
import { estimateDamage, isSpread } from './calc.ts';
import { solveZeroSum } from './nash.ts';
import { getPool } from './pool.ts';
import type { ConcreteBoard } from './state.ts';
import type { GameItem } from './sim.ts';

export interface PairInfo {
  /** Expected fraction of the defender's HP taken by the attacker's best move. */
  dmg: number;
  move: string;
  faster: boolean;
}
export interface MatchupTable {
  mine: string[];
  theirs: string[];
  /** m[i][j] in -1..1: how my i fares 1-on-1 against their j. */
  m: number[][];
  myHits: PairInfo[][];
  theirHits: PairInfo[][];
}

const SPEED_CONTROL = new Set(['tailwind', 'icywind', 'electroweb', 'thunderwave', 'scaryface', 'bulldoze']);
const REDIRECT = new Set(['followme', 'ragepowder']);

function customFormatFor(formatId: string): string {
  const f = getFormat(formatId);
  const id = f.champions ? 'gen9championsdoublescustomgame' : 'gen9doublescustomgame';
  return Dex.formats.get(id).exists ? id : formatId;
}

/** A battle containing both full teams, every Pokémon Mega Evolved where possible, for calcs. */
export function calcBattle(formatId: string, mine: PokemonSet[], theirs: PokemonSet[]): PSBattle {
  const b: PSBattle = new Battle({ formatid: customFormatFor(formatId), seed: [1, 2, 3, 4] });
  // A doubles battle can't start with one Pokémon on a side: a plain copy stands beside it, and leaves the list below.
  const teams = [mine, theirs].map(team => (team.length === 1 ? [team[0], { ...team[0], name: 'Partner', ability: '', item: '' }] : team).map(s => ({ ...s, level: 50 })));
  b.setPlayer('p1', { name: 'You', team: teams[0] });
  b.setPlayer('p2', { name: 'Opponent', team: teams[1] });
  if (b.requestState === 'teampreview') {
    const n = (k: number) => 'team ' + Array.from({ length: k }, (_, i) => i + 1).join(',');
    b.makeChoices(n(teams[0].length), n(teams[1].length));
  }
  if (mine.length === 1) b.sides[0].pokemon.length = 1;
  if (theirs.length === 1) b.sides[1].pokemon.length = 1;
  for (const side of b.sides) {
    for (const p of side.pokemon) {
      const mega = p.canMegaEvo;
      if (mega) {
        try { p.formeChange(mega, p.getItem(), true); } catch { /* ignore */ }
      }
    }
  }
  b.log = [];
  return b;
}

export function pairCalc(b: PSBattle, a: PSPokemon, d: PSPokemon): PairInfo {
  const wasA = a.isActive, wasD = d.isActive;
  a.isActive = true; d.isActive = true;
  let best = 0, bestMove = '';
  let bestPriority = 0;
  try {
    for (const slot of a.moveSlots) {
      const move = b.dex.moves.get(slot.id);
      if (move.category === 'Status' || move.id === 'fakeout') continue;
      const spread = isSpread(move.target);
      const est = estimateDamage(b, a, d, move.id, { spread });
      let v = est.expected / d.maxhp;
      if (spread) v *= 1.15; // hits both foes
      if (move.flags?.charge && !['solarbeam', 'solarblade'].includes(move.id)) v *= 0.5;
      if (move.flags?.recharge) v *= 0.6;
      if (v > best) { best = v; bestMove = move.name; bestPriority = move.priority; }
    }
  } finally {
    a.isActive = wasA; d.isActive = wasD;
  }
  const sa = a.getStat('spe', false, false), sd = d.getStat('spe', false, false);
  return { dmg: best, move: bestMove, faster: bestPriority > 0 || sa > sd };
}

export function matchupTable(formatId: string, mine: PokemonSet[], theirs: PokemonSet[]): MatchupTable {
  const b = calcBattle(formatId, mine, theirs);
  const [p1, p2] = [b.sides[0].pokemon, b.sides[1].pokemon];
  const myHits = p1.map((a: PSPokemon) => p2.map((d: PSPokemon) => pairCalc(b, a, d)));
  const theirHits = p2.map((a: PSPokemon) => p1.map((d: PSPokemon) => pairCalc(b, a, d)));
  const hits = (x: number) => (x <= 0 ? 8 : Math.min(8, Math.ceil(0.98 / x)));
  const m = myHits.map((row: PairInfo[], i: number) => row.map((h, j) => {
    const back = theirHits[j][i];
    const hA = hits(h.dmg), hB = hits(back.dmg);
    // Moving first breaks ties in the race to a KO.
    const edge = hB - hA + (h.faster && !back.faster ? 0.5 : !h.faster && back.faster ? -0.5 : 0);
    return Math.tanh(0.8 * edge);
  }));
  return { mine: p1.map((p: PSPokemon) => p.species.name), theirs: p2.map((p: PSPokemon) => p.species.name), m, myHits, theirHits };
}

/** The matchup table as the UI shows it (rounded, best move names, damage in %). */
export function tableForUi(table: MatchupTable): PreviewResult['table'] {
  const r2 = (x: number) => Math.round(x * 100) / 100;
  return {
    mine: table.mine, theirs: table.theirs, m: table.m.map(r => r.map(r2)),
    myBest: table.myHits.map(r => r.map(h => h.move)), theirBest: table.theirHits.map(r => r.map(h => h.move)),
    myDmg: table.myHits.map(r => r.map(h => Math.round(h.dmg * 100))), theirDmg: table.theirHits.map(r => r.map(h => Math.round(h.dmg * 100))),
  };
}

export interface PickOption {
  /** Indices into the team (6). */
  lead: [number, number];
  back: [number, number];
}

export function options(n: number, size = 4): PickOption[] {
  const out: PickOption[] = [];
  const idx = Array.from({ length: n }, (_, i) => i);
  const combos = (arr: number[], k: number): number[][] => k === 0 ? [[]] : arr.flatMap((x, i) => combos(arr.slice(i + 1), k - 1).map(c => [x, ...c]));
  for (const bring of combos(idx, Math.min(size, n))) {
    for (const lead of combos(bring, Math.min(2, bring.length))) {
      const back = bring.filter(x => !lead.includes(x));
      out.push({ lead: lead as [number, number], back: back as [number, number] });
    }
  }
  return out;
}

function hasMove(set: PokemonSet, ids: Set<string> | string) {
  return set.moves.some(m => typeof ids === 'string' ? toID(m) === ids : ids.has(toID(m)));
}

/** What the bonuses below need to know about one bring-and-lead option. */
interface OptionTraits {
  fakeOut: boolean; intimidate: boolean; trickRoom: boolean; speedControl: boolean; redirect: boolean;
  /** Leads that hit harder physically. */
  physical: number;
  speed: number;
  megas: number;
}

function optionTraits(sets: PokemonSet[], opts: PickOption[], speedOf: (s: PokemonSet) => number): OptionTraits[] {
  const mons = sets.map(x => {
    const sp = Dex.species.get(x.species);
    return {
      fakeOut: hasMove(x, 'fakeout'), intimidate: toID(x.ability) === 'intimidate', trickRoom: hasMove(x, 'trickroom'),
      speedControl: hasMove(x, SPEED_CONTROL), redirect: hasMove(x, REDIRECT),
      physical: sp.baseStats.atk > sp.baseStats.spa, speed: speedOf(x), mega: !!(x.item && Dex.items.get(x.item).megaStone),
    };
  });
  return opts.map(o => {
    const leads = o.lead.map(i => mons[i]), bring = [...o.lead, ...o.back].map(i => mons[i]);
    return {
      fakeOut: leads.some(x => x.fakeOut), intimidate: leads.some(x => x.intimidate), trickRoom: leads.some(x => x.trickRoom),
      speedControl: leads.some(x => x.speedControl), redirect: leads.some(x => x.redirect),
      physical: leads.filter(x => x.physical).length, speed: bring.reduce((a, x) => a + x.speed, 0) / bring.length, megas: bring.filter(x => x.mega).length,
    };
  });
}

/** Team-composition bonuses for an option (speed control, Fake Out, Intimidate...) against one of theirs. */
function supportScore(o: OptionTraits, foe: OptionTraits): number {
  let s = 0;
  if (o.fakeOut) s += 0.08;
  if (o.intimidate) s += 0.04 * foe.physical;
  const slower = o.speed < foe.speed;
  if (o.trickRoom) s += slower ? 0.18 : -0.05;
  if (o.speedControl) s += slower ? 0.1 : 0.04;
  if (o.redirect) s += 0.04;
  // Two Mega Stones brought: only one can Mega Evolve.
  if (o.megas > 1) s -= 0.05 * (o.megas - 1);
  return s;
}

export interface PreviewPick {
  lead: string[];
  back: string[];
  /** Simulated win chance against the opponent's equilibrium picks. */
  winChance: number;
  /** Weight of this pick in the recommended mix (0-100). */
  mix: number;
}
export interface PreviewResult {
  mine: PreviewPick[];
  opponent: PreviewPick[];
  table: { mine: string[]; theirs: string[]; m: number[][]; myBest: string[][]; theirBest: string[][]; myDmg: number[][]; theirDmg: number[][] };
  games: number;
  ms: number;
}

/** Heuristic value of every bring/lead option pair, from a pairwise matchup table. */
export function heuristicMatrix(m: number[][], mine: PokemonSet[], theirs: PokemonSet[], speedOf: (s: PokemonSet) => number, size = 4) {
  const myOpts = options(mine.length, size);
  const theirOpts = options(theirs.length, size);
  const myTraits = optionTraits(mine, myOpts, speedOf), theirTraits = optionTraits(theirs, theirOpts, speedOf);
  // Options share their leads and the Pokémon they bring (15 of each in 90 options), so each pairing is scored once.
  const kinds = (sets: number[][]) => {
    const seen = new Map<string, number>(), list: number[][] = [];
    const of = sets.map(x => {
      const key = [...x].sort((a, b) => a - b).join();
      let k = seen.get(key);
      if (k === undefined) { seen.set(key, k = list.length); list.push(x); }
      return k;
    });
    return { of, list };
  };
  const myLeads = kinds(myOpts.map(o => o.lead)), theirLeads = kinds(theirOpts.map(p => p.lead));
  const myBrings = kinds(myOpts.map(o => [...o.lead, ...o.back])), theirBrings = kinds(theirOpts.map(p => [...p.lead, ...p.back]));
  const leads = myLeads.list.map(o => theirLeads.list.map(p => {
    let lead = 0;
    for (const i of o) for (const j of p) lead += m[i][j];
    return 0.5 * (lead / (o.length * p.length));
  }));
  const wholes = myBrings.list.map(mine4 => theirBrings.list.map(their4 => {
    let answer = 0, exposed = 0;
    for (const j of their4) { let b = -1; for (const i of mine4) if (m[i][j] > b) b = m[i][j]; answer += b; }
    for (const i of mine4) { let w = 1; for (const j of their4) if (m[i][j] < w) w = m[i][j]; exposed += w; }
    return 0.5 * ((answer / their4.length + exposed / mine4.length) / 2);
  }));
  const heur = myOpts.map((_, a) => {
    const lead = leads[myLeads.of[a]], whole = wholes[myBrings.of[a]], mt = myTraits[a];
    return theirTraits.map((tt, c) => lead[theirLeads.of[c]] + whole[theirBrings.of[c]] + (supportScore(mt, tt) - supportScore(tt, mt)));
  });
  return { myOpts, theirOpts, heur };
}

export async function analysePreview(formatId: string, mine: PokemonSet[], theirs: PokemonSet[], quality: 'fast' | 'normal' | 'deep' = 'normal',
  onProgress?: (msg: string, frac: number) => void): Promise<PreviewResult> {
  const t0 = Date.now();
  const format = getFormat(formatId);
  onProgress?.('Calculating matchups', 0.05);
  const table = matchupTable(formatId, mine, theirs);
  const b = calcBattle(formatId, mine, theirs);
  const speedMap = new Map<PokemonSet, number>();
  mine.forEach((s, i) => speedMap.set(s, b.sides[0].pokemon[i].getStat('spe', false, false)));
  theirs.forEach((s, i) => speedMap.set(s, b.sides[1].pokemon[i].getStat('spe', false, false)));
  const speedOf = (s: PokemonSet) => speedMap.get(s) || 100;

  const { myOpts, theirOpts, heur } = heuristicMatrix(table.m, mine, theirs, speedOf, format.pickedTeamSize);
  const hNash = solveZeroSum(heur, 3000);
  const k = quality === 'fast' ? 4 : quality === 'normal' ? 6 : 8;
  const topIdx = (probs: number[], values: number[]) => {
    const chosen = new Set<number>();
    probs.map((p, i) => [p, i]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0]).slice(0, Math.ceil(k / 2)).forEach(([, i]) => chosen.add(i));
    values.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (chosen.size < k) chosen.add(i); });
    return [...chosen];
  };
  const myVal = myOpts.map((_, i) => theirOpts.reduce((a, __, j) => a + hNash.col[j] * heur[i][j], 0));
  const theirVal = theirOpts.map((_, j) => -myOpts.reduce((a, __, i) => a + hNash.row[i] * heur[i][j], 0));
  const myCand = topIdx(hNash.row, myVal);
  const theirCand = topIdx(hNash.col, theirVal);

  // Simulated games between candidate picks.
  const games = quality === 'fast' ? 4 : quality === 'normal' ? 8 : 16;
  const items: GameItem[] = [];
  let seed = 1;
  const boardFor = (o: PickOption, p: PickOption): ConcreteBoard => ({
    formatId: format.id, leadTurn: true, turn: 1, field: {},
    sides: [
      { mons: [...o.lead, ...o.back].map((i, k2) => ({ set: { ...mine[i], level: 50 }, board: { species: mine[i].species, hp: 100, slot: k2 < 2 ? k2 as 0 | 1 : null } })), conditions: { mons: [] } },
      { mons: [...p.lead, ...p.back].map((i, k2) => ({ set: { ...theirs[i], level: 50 }, board: { species: theirs[i].species, hp: 100, slot: k2 < 2 ? k2 as 0 | 1 : null } })), conditions: { mons: [] } },
    ],
  });
  for (const i of myCand) for (const j of theirCand) for (let g = 0; g < games; g++) items.push({ board: boardFor(myOpts[i], theirOpts[j]), seed: seed++ * 7919 });
  onProgress?.('Simulating games between the best picks', 0.15);
  const res = await getPool().run({ type: 'games', key: 'preview' }, items, (d, t) => onProgress?.('Simulating games between the best picks', 0.15 + 0.85 * d / t));
  const win = myCand.map((_, a) => theirCand.map((__, c) => {
    const base = (a * theirCand.length + c) * games;
    const r = res.slice(base, base + games).filter(x => !Number.isNaN(x));
    const sim = r.length ? r.reduce((x, y) => x + y, 0) / r.length : 0.5;
    const h = (Math.tanh(heur[myCand[a]][theirCand[c]] * 2) + 1) / 2;
    return 0.8 * sim + 0.2 * h;
  }));
  const nash = solveZeroSum(win, 3000);
  const names = (team: PokemonSet[], idx: number[]) => idx.map(i => team[i].species);
  const mineOut: PreviewPick[] = myCand.map((i, a) => ({
    lead: names(mine, myOpts[i].lead), back: names(mine, myOpts[i].back),
    winChance: Math.round(theirCand.reduce((acc, _, c) => acc + nash.col[c] * win[a][c], 0) * 1000) / 10,
    mix: Math.round(nash.row[a] * 1000) / 10,
  })).sort((x, y) => y.mix - x.mix || y.winChance - x.winChance);
  const theirOut: PreviewPick[] = theirCand.map((j, c) => ({
    lead: names(theirs, theirOpts[j].lead), back: names(theirs, theirOpts[j].back),
    winChance: Math.round((1 - myCand.reduce((acc, _, a) => acc + nash.row[a] * win[a][c], 0)) * 1000) / 10,
    mix: Math.round(nash.col[c] * 1000) / 10,
  })).sort((x, y) => y.mix - x.mix || y.winChance - x.winChance);
  return {
    mine: mineOut,
    opponent: theirOut,
    table: tableForUi(table),
    games: items.length,
    ms: Date.now() - t0,
  };
}
