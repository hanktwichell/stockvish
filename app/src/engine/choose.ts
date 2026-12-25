/**
 * A Showdown player built on the app's search: given the battle log so far and our side's |request|,
 * return the choice string to send ("team 1234", "move 1 2, move 3 -1", "switch 3, pass"...).
 *
 *   import { bestChoice, shutdown } from 'app/src/engine/choose.ts';
 *   const choice = await bestChoice('gen9championsvgc2026regmd', logLines, request, { ms: 3000 });
 *
 * Used by the shared benchmark's arena (engine/tools/sd_arena.js) to play the app's search against the
 * engine's. Our sets come from the request (nature and stat points are recovered from the shown stats);
 * the opponent is closed-sheet: what the log revealed plus usage stats.
 */
import { Battle, Dex, toID, type PokemonSet, type StatsTable } from '../ps.ts';
import { getFormat, formatDex } from '../data/formats.ts';
import { loadUsage } from '../data/usage.ts';
import { SetFactory } from '../data/sets.ts';
import { parseReplay } from '../data/replay.ts';
import { inferReplaySets, boardFromReplay } from './replay-board.ts';
import { bestMove, type Quality } from './search.ts';
import { analysePreview } from './preview.ts';
import { buildWorlds } from './worlds.ts';
import { createBattle } from './state.ts';
import { evaluate } from './eval.ts';
import { getPool } from './pool.ts';
import type { Board, StatusID } from './types.ts';

export interface ChooseOptions {
  /** Think time in ms; picks the search preset: < 2500 fast, < 8000 normal, otherwise deep. Default 3000. */
  ms?: number;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
type Req = any;

const factories = new Map<string, Promise<SetFactory>>();
function factoryFor(formatId: string) {
  if (!factories.has(formatId)) factories.set(formatId, loadUsage(formatId).then(u => new SetFactory(formatId, u)));
  return factories.get(formatId)!;
}

/** "gen9championsvgc2026regmdbo3" and friends map to the regulation's base format. */
export function resolveFormat(id: string): string {
  try { return getFormat(id).id; } catch { return getFormat(toID(id).replace(/bo3$/, '')).id; }
}

const qualityFor = (ms = 3000): Quality => (ms < 2500 ? 'fast' : ms < 8000 ? 'normal' : 'deep');
const speciesOfDetails = (details: string) => details.split(',')[0].trim();
const sameMon = (a: string, b: string) => {
  const base = (s: string) => toID(s.replace(/-(Mega(-[XYZ])?|Crowned|\*)$/i, ''));
  const x = base(a), y = base(b);
  return x === y || x.startsWith(y) || y.startsWith(x);
};

/** HP %, status and fainted from a request condition ("123/170 par", "0 fnt"). */
function condition(c: string): { hp: number; status: string; fainted: boolean } {
  const [frac, status = ''] = c.split(' ');
  if (status === 'fnt' || frac === '0') return { hp: 0, status: '', fainted: true };
  const [cur, max] = frac.split('/').map(Number);
  return { hp: max ? Math.max(1, Math.round((cur / max) * 100)) : 100, status, fainted: false };
}

/**
 * Our set for one request entry. The request shows the real stats, so nature and stat points
 * (Champions SP 0-32, or EVs in steps of 4) are fitted to reproduce them exactly when possible.
 */
export function setFromRequest(formatId: string, mon: Req): PokemonSet {
  const f = getFormat(formatId);
  const dex = formatDex(f.id);
  const shown = speciesOfDetails(mon.details);
  const sp = dex.species.get(shown);
  // Mega / battle-only formes go back to the team-sheet species (the stone stays as the item).
  const species = typeof sp.battleOnly === 'string' ? sp.battleOnly : sp.isMega || sp.isPrimal ? sp.baseSpecies : sp.name;
  const level = Number(/, L(\d+)/.exec(mon.details)?.[1] || 100);
  const maxhp = Number(String(mon.condition).split(' ')[0].split('/')[1]) || 0;
  const stats: StatsTable = { hp: maxhp, ...mon.stats };
  const fit = fitSpread(f.id, sp.baseStats, stats, level, f.champions);
  return {
    name: species, species,
    item: mon.item ? dex.items.get(mon.item).name : '',
    ability: dex.abilities.get(mon.baseAbility || mon.ability || '').name || '',
    moves: (mon.moves || []).map((m: string) => dex.moves.get(m).name),
    nature: fit.nature, evs: fit.evs, ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    gender: / F(,|$)/.test(mon.details) ? 'F' : / M(,|$)/.test(mon.details) ? 'M' : '',
    level,
    teraType: mon.teraType || undefined,
  };
}

const STAT_IDS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'] as const;
let statBattle: any = null;
function fitSpread(formatId: string, base: StatsTable, want: StatsTable, level: number, champions: boolean) {
  if (!statBattle || statBattle.format.id !== formatId) statBattle = new Battle({ formatid: formatId });
  const steps = champions ? Array.from({ length: 33 }, (_, i) => i) : Array.from({ length: 64 }, (_, i) => i * 4);
  const ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 };
  const statAt = (nature: string, s: typeof STAT_IDS[number], v: number) => {
    const evs: any = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 };
    evs[s] = v;
    return statBattle.spreadModify(base, { evs, ivs, nature, level })[s];
  };
  let best: { nature: string; evs: StatsTable; total: number } | null = null;
  for (const n of Dex.natures.all()) {
    const evs: any = {};
    let total = 0, ok = true;
    for (const s of STAT_IDS) {
      if (!want[s]) { evs[s] = 0; continue; }
      const v = steps.find(x => statAt(n.name, s, x) === want[s]);
      if (v === undefined) { ok = false; break; }
      evs[s] = v; total += v;
    }
    if (ok && (!best || total < best.total)) best = { nature: n.name, evs, total };
  }
  return best ?? { nature: 'Serious', evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 } };
}

/** The board as our side sees it now: the replay snapshot at the end of the log, corrected by the request. */
async function boardNow(formatId: string, log: string[], req: Req): Promise<{ board: Board; me: 0 | 1; mySets: PokemonSet[] }> {
  const me: 0 | 1 = req.side.id === 'p2' ? 1 : 0;
  const lastTurn = Math.max(0, ...log.map(l => /^\|turn\|(\d+)/.exec(l)?.[1]).filter(Boolean).map(Number));
  const ended = log.length && /^\|turn\|/.test(log[log.length - 1]);
  // Mid-turn (forced switches): a synthetic |turn| line makes the parser snapshot the current state.
  const lines = ended ? log : [...log, `|turn|${lastTurn + 1}`];
  const r = parseReplay(lines.join('\n'), { id: 'live', formatId });
  const f = await factoryFor(formatId);
  const sets = inferReplaySets(r, f);
  const reqMons: Req[] = req.side.pokemon;
  const mySets = reqMons.map(m => setFromRequest(formatId, m));
  sets[me] = r.teams[me].map((sp, i) => mySets.find(s => sameMon(s.species, sp)) || sets[me][i]);
  const board = boardFromReplay(r, r.turns.length, me, sets, 'closed', formatId);
  // The request is the truth for our own side: HP, status, who is in, which 4 were brought.
  for (const mb of board.mine.mons) {
    const i = reqMons.findIndex(m => sameMon(speciesOfDetails(m.details), mb.species));
    if (i < 0) { mb.brought = false; mb.slot = null; continue; }
    const c = condition(reqMons[i].condition);
    mb.brought = true;
    mb.hp = c.hp; mb.fainted = c.fainted; mb.status = c.status as StatusID;
    mb.slot = reqMons[i].active && i < 2 ? (i as 0 | 1) : null;
  }
  return { board, me, mySets };
}

/** "move 1 2, switch 4" from the search's labels, with switch numbers in the request's order. */
function toRequestChoice(choice: string, labels: string[], req: Req): string {
  const reqMons: Req[] = req.side.pokemon;
  return choice.split(',').map((part, i) => {
    const p = part.trim();
    if (!p.startsWith('switch')) return p;
    const into = /switch to (.+)$/.exec(labels[i] || '')?.[1];
    const k = into ? reqMons.findIndex(m => sameMon(speciesOfDetails(m.details), into)) : -1;
    return k >= 0 ? `switch ${k + 1}` : p;
  }).join(', ');
}

/**
 * Replacements after a faint: try each assignment of healthy benched Pokémon and keep the best
 * evaluation. After Revival Blessing the request asks for a fainted teammate instead (its user is
 * marked `reviving`), who comes back with half its HP.
 */
async function forcedSwitch(formatId: string, log: string[], req: Req): Promise<string> {
  const { board } = await boardNow(formatId, log, req);
  const reqMons: Req[] = req.side.pokemon;
  const forced: boolean[] = req.forceSwitch;
  const bench = reqMons.map((m, i) => ({ m, i })).filter(({ m, i }) => !(m.active && i < 2) && !condition(m.condition).fainted);
  const slots = forced.map((f, pos) => (f ? pos : -1)).filter(p => p >= 0);
  const f = await factoryFor(formatId);
  const reviver = reqMons.findIndex((m, i) => m.reviving && forced[i]);
  if (reviver >= 0) {
    let pick = -1, top = -Infinity;
    reqMons.forEach((m, i) => {
      if (!condition(m.condition).fainted) return;
      if (pick < 0) pick = i;
      const b: Board = JSON.parse(JSON.stringify(board));
      const mb = b.mine.mons.find(x => sameMon(x.species, speciesOfDetails(m.details)));
      if (!mb) return;
      // One that fell on the field comes straight back into its slot; the others wait on the bench.
      Object.assign(mb, { hp: 50, fainted: false, status: '', boosts: {}, notFirstTurn: false, slot: i < forced.length ? i : null });
      try {
        const score = evaluate(createBattle(buildWorlds(b, f, 1)[0]));
        if (score > top) { top = score; pick = i; }
      } catch { /* a board the engine can't express: skip it */ }
    });
    return forced.map((_, i) => (i === reviver && pick >= 0 ? `switch ${pick + 1}` : 'pass')).join(', ');
  }
  let best = { score: -Infinity, picks: [] as number[] };
  const tryPicks = (picks: number[]) => {
    const b: Board = JSON.parse(JSON.stringify(board));
    slots.forEach((pos, j) => {
      for (const mb of b.mine.mons) if (mb.slot === pos) { mb.slot = null; mb.fainted = true; mb.hp = 0; }
      const into = speciesOfDetails(reqMons[picks[j]].details);
      const mb = b.mine.mons.find(x => sameMon(x.species, into));
      if (mb) { mb.slot = pos as 0 | 1; mb.notFirstTurn = false; }
    });
    try {
      const world = buildWorlds(b, f, 1)[0];
      const score = evaluate(createBattle(world));
      if (score > best.score) best = { score, picks };
    } catch { /* an assignment the board can't express: skip it */ }
  };
  const choose = (j: number, used: number[]) => {
    if (j === slots.length || used.length === bench.length) { tryPicks(used); return; }
    for (const { i } of bench) if (!used.includes(i)) choose(j + 1, [...used, i]);
  };
  choose(0, []);
  if (!best.picks.length) best.picks = bench.slice(0, slots.length).map(x => x.i);
  let n = 0;
  return forced.map(f => (f && n < best.picks.length ? `switch ${best.picks[n++] + 1}` : 'pass')).join(', ');
}

/** Team preview: the app's bring-4 and lead analysis, as "team <leads><back>" in request order. */
async function teamPreview(formatId: string, log: string[], req: Req, quality: Quality): Promise<string> {
  const me: 0 | 1 = req.side.id === 'p2' ? 1 : 0;
  const r = parseReplay(log.join('\n'), { id: 'live', formatId });
  const f = await factoryFor(formatId);
  const reqMons: Req[] = req.side.pokemon;
  const mine = reqMons.map(m => setFromRequest(formatId, m));
  const theirs = inferReplaySets(r, f)[1 - me];
  const size = getFormat(formatId).pickedTeamSize || 4;
  const order = (names: string[]) => names.map(n => mine.findIndex(s => sameMon(s.species, n))).filter(i => i >= 0);
  try {
    const res = await analysePreview(formatId, mine, theirs, quality === 'deep' ? 'normal' : 'fast');
    const pick = [...res.mine].sort((a, b) => b.mix - a.mix || b.winChance - a.winChance)[0];
    const idx = order([...pick.lead, ...pick.back]);
    for (let i = 0; idx.length < size && i < mine.length; i++) if (!idx.includes(i)) idx.push(i);
    return 'team ' + idx.slice(0, size).map(i => i + 1).join('');
  } catch {
    return 'team ' + Array.from({ length: size }, (_, i) => i + 1).join('');
  }
}

/** The choice to send for this request. Returns '' when there is nothing to choose (a wait request). */
export async function bestChoice(format: string, logLines: string[], request: Req, opts: ChooseOptions = {}): Promise<string> {
  if (!request || request.wait) return '';
  const formatId = resolveFormat(format);
  const quality = qualityFor(opts.ms);
  if (request.teamPreview) return teamPreview(formatId, logLines, request, quality);
  if (request.forceSwitch) return forcedSwitch(formatId, logLines, request);
  const { board } = await boardNow(formatId, logLines, request);
  const res = await bestMove(board, quality);
  const top = res.best[0];
  if (!top) return 'default';
  return toRequestChoice(top.choice, top.labels, request);
}

/** Stop the simulation threads so a Node process using bestChoice can exit. */
export function shutdown() {
  getPool().close();
}
