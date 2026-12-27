/**
 * Rates the bots of the Play page: they play each other and the engines, on closed sheets with their own teams, and one Elo is
 * fitted for all of them. The engine versions keep the Elo of our ladder and matches (versus/elo/elo.json) and hold the scale.
 *
 *   tsx scripts/rate-bots.ts [--minutes 30] [--margin 60] [--only id,id] [--seed 1]   play on, then write src/data/play/ratings.json
 *   tsx scripts/rate-bots.ts --fit                                                    only fit what's been played and show it
 *
 * Games go to scratch/brain/ratings.jsonl, each with a print of who played: a bot that was changed starts over, the others
 * keep their games. Several can run at once with different seeds. A weak bot loses every game to an engine, which says
 * little, so each plays whoever is near it, and the games go where they settle most.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Battle, type PokemonSet, type PSBattle } from '../src/ps.ts';
import { SetFactory, importTeam, makeRng } from '../src/data/sets.ts';
import { loadUsage } from '../src/data/usage.ts';
import { sideLog, engineView } from '../src/play/game.ts';
import { think, isEngine, type Situation } from '../src/play/think.ts';
import { AIMED, BOTS, botOf } from '../src/play/cast.ts';
import type { Bot, BotRating, EngineReply } from '../src/play/types.ts';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), at = (...p: string[]) => path.join(root, ...p);
const arg = (name: string, or: string) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const F = 'gen9championsvgc2026regmd', FILE = arg('games', at('scratch/brain/ratings.jsonl')), OUT = at('src/data/play/ratings.json');
/** Raise it when think.ts or style.ts changes how well bots play: older games no longer count. */
const BRAIN = 3;
const PER_ELO = Math.LN10 / 400;

interface Row { a: string; b: string; pa: string; pb: string; /** a's result: 1, 0.5 or 0. */ r: number; turns: number }

const published: { name: string; elo: number | null; pm?: number }[] = JSON.parse(readFileSync(at('../versus/elo/elo.json'), 'utf8')).engines;
const engineElo = new Map(published.filter(e => e.elo !== null).map(e => [e.name.toLowerCase().replace(' v', '-'), { elo: e.elo!, pm: e.pm || 0 }]));
const builds: { id: string; ms?: number }[] = existsSync(at('web/engines/index.json')) ? JSON.parse(readFileSync(at('web/engines/index.json'), 'utf8')) : [];

const ANCHORS = arg('anchors', 'dragonite-1.0,dragonite-1.5,dragonite-1.9,dragonite-1.3').split(',').filter(id => engineElo.has(id) && builds.some(b => b.id === id));
const players: Bot[] = [...BOTS, ...ANCHORS.map(id => { const b = botOf(id); return { ...b, mind: { ...b.mind, ms: builds.find(x => x.id === id)!.ms ?? 2000 } }; })];
const byId = new Map(players.map(b => [b.id, b]));
const printOf = (b: Bot) => createHash('sha1').update(JSON.stringify([BRAIN, b.mind, b.style, b.moods, b.teams.map(t => t.paste)])).digest('hex').slice(0, 10);
const prints = new Map(players.map(b => [b.id, printOf(b)]));

function rows(): Row[] {
  if (!existsSync(FILE)) return [];
  const all: Row[] = readFileSync(FILE, 'utf8').split('\n').filter(l => l.endsWith('}')).map(l => JSON.parse(l));
  return all.filter(r => prints.get(r.a) === r.pa && prints.get(r.b) === r.pb);
}

/** Maximum likelihood by Newton's method, one player at a time; a faint pull to what each is meant to be keeps those who only lose finite. */
interface Fit { of: Map<string, { elo: number; margin: number; near: number; games: number }>; /** The errors' covariance, in the order of BOTS. */ M: number[][] }
function fit(games: Row[]): Fit {
  const free = BOTS.map(b => b.id), idx = new Map(free.map((id, i) => [id, i])), x = free.map(id => AIMED[id] ?? 1200), PULL = 1 / 500 ** 2;
  const rating = (id: string) => idx.has(id) ? x[idx.get(id)!] : engineElo.get(id)!.elo;
  const pairs = new Map<string, { a: string; b: string; n: number; s: number }>();
  for (const g of games) { const k = `${g.a}/${g.b}`, p = pairs.get(k) || { a: g.a, b: g.b, n: 0, s: 0 }; p.n++; p.s += g.r; pairs.set(k, p); }
  const list = [...pairs.values()], expect = (p: { a: string; b: string }) => 1 / (1 + 10 ** ((rating(p.b) - rating(p.a)) / 400));
  for (let pass = 0; pass < 400; pass++) free.forEach((id, i) => {
    let g = -(x[i] - (AIMED[id] ?? 1200)) * PULL, h = PULL;
    for (const p of list) if (p.a === id || p.b === id) { const e = expect(p); g += (p.a === id ? 1 : -1) * (p.s - p.n * e) * PER_ELO; h += p.n * e * (1 - e) * PER_ELO ** 2; }
    x[i] += Math.max(-100, Math.min(100, g / h));
  });
  // How far off each may be, with everyone else's uncertainty in it: the inverse of the curvature.
  const n = free.length, H = free.map((_, i) => free.map((_, j) => (i === j ? PULL : 0)));
  for (const p of list) {
    const e = expect(p), w = p.n * e * (1 - e) * PER_ELO ** 2, i = idx.get(p.a), j = idx.get(p.b);
    if (i !== undefined) H[i][i] += w;
    if (j !== undefined) H[j][j] += w;
    if (i !== undefined && j !== undefined) { H[i][j] -= w; H[j][i] -= w; }
  }
  const M = H.map((r, i) => [...r, ...free.map((_, j) => Number(i === j))]);
  for (let c = 0; c < n; c++) { const d = M[c][c]; for (let k = 0; k < 2 * n; k++) M[c][k] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = M[r][c]; if (f) for (let k = 0; k < 2 * n; k++) M[r][k] -= f * M[c][k]; } }
  const V = M.map(r => r.slice(n)), order = free.map((_, i) => i).sort((a, b) => x[a] - x[b]);
  // How far apart it and the next bots up and down are is known better than where the whole scale lies.
  const apart = (i: number, j: number | undefined) => j === undefined ? Infinity : V[i][i] + V[j][j] - 2 * V[i][j];
  return { M: V, of: new Map(free.map((id, i) => {
    const k = order.indexOf(i), near = Math.min(apart(i, order[k - 1]), apart(i, order[k + 1]));
    return [id, { elo: Math.round(x[i]), margin: Math.round(1.96 * Math.sqrt(V[i][i])), near: Math.round(1.96 * Math.sqrt(near)), games: games.filter(g => g.a === id || g.b === id).length }];
  })) };
}

/** The pair whose next games say most per second about everybody still wanted, among pairs either can win (15 to 85%). */
function nextPair({ of, M }: Fit, goal: number, only: string[], rng: () => number): [string, string] | undefined {
  const ids = BOTS.map(b => b.id), wanted = ids.map((id, i) => i).filter(i => (!only.length || only.includes(ids[i])) && of.get(ids[i])!.margin > goal);
  if (!wanted.length) return undefined;
  const elo = (id: string) => of.get(id)?.elo ?? engineElo.get(id)!.elo, cost = (id: string) => { const m = byId.get(id)!.mind; return isEngine(byId.get(id)!) ? 1 + 0.012 * (m.ms ?? 1000) : 0.1; };
  let best: [string, string] | undefined, most = 0;
  players.forEach((p, a) => players.forEach((q, b) => {
    if (b <= a || a >= ids.length) return;
    const e = 1 / (1 + 10 ** ((elo(q.id) - elo(p.id)) / 400));
    if (e < 0.15 || e > 0.85) return;
    const n = 4, w = n * e * (1 - e) * PER_ELO ** 2, d = ids.map((_, i) => M[i][a] - (b < ids.length ? M[i][b] : 0)), s = d[a] - (b < ids.length ? d[b] : 0);
    const gain = wanted.reduce((t, i) => t + d[i] ** 2, 0) * w / (1 + w * s) / (0.5 + cost(p.id) + cost(q.id)) * (0.6 + 0.8 * rng());
    if (gain > most) { most = gain; best = [p.id, q.id]; }
  }));
  return best;
}

// ---- games ----
/** An engine build in a process of its own, answering in the order it's asked. Each side of a game has one: it remembers the game it's in. */
class Host {
  private waiting: ((r: EngineReply) => void)[] = [];
  private child;
  constructor(id: string) {
    this.child = spawn(process.execPath, [at('engines-src/host.cjs'), id], { stdio: ['pipe', 'pipe', 'inherit'] });
    createInterface({ input: this.child.stdout! }).on('line', l => this.waiting.shift()?.(JSON.parse(l)));
    this.child.on('exit', () => this.waiting.splice(0).forEach(f => f({ error: 'the engine stopped' })));
    this.waiting.push(r => { if (r.error) throw new Error(`${id}: ${r.error}`); });
  }
  ask(msg: object): Promise<EngineReply> { return new Promise(r => { this.waiting.push(r); this.child.stdin!.write(JSON.stringify(msg) + '\n'); }); }
  close() { this.child.stdin!.end(); this.child.kill(); }
}
const hosts = new Map<string, Host>();
const hostOf = (id: string, side: number) => { const k = `${id}/${side}`; let h = hosts.get(k); if (!h) hosts.set(k, h = new Host(id)); return h; };
const teams = new Map(players.map(b => [b.id, b.teams.map(t => importTeam(t.paste))]));

async function play(bots: [Bot, Bot], seed: number, factory: SetFactory): Promise<{ r: number; turns: number }> {
  const rng = makeRng(seed), own = bots.map(b => { const t = teams.get(b.id)!; return t[Math.floor(rng() * t.length)]; });
  const battle: PSBattle = new Battle({ formatid: F, seed: [seed & 65535, (seed >>> 16) & 65535, 77, 131] });
  battle.setPlayer('p1', { name: 'You', team: own[0].map((s: PokemonSet) => ({ ...s, name: '' })) });
  battle.setPlayer('p2', { name: 'Opponent', team: own[1].map((s: PokemonSet) => ({ ...s, name: '' })) });
  for (let n = 0; !battle.ended && battle.turn <= 60 && n < 300; n++) {
    const choices = ['', ''];
    for (const side of [0, 1] as const) {
      if (!battle.sides[side].requestState) continue;
      const bot = bots[side], at = (seed * 31 + n * 2 + side) >>> 0;
      let reply: EngineReply | undefined;
      if (isEngine(bot)) reply = await hostOf(bot.mind.engine, side).ask({ op: 'best', ...engineView(battle, side), ms: bot.mind.ms ?? 1000, top: 400, seed: at % 0x7fffffff || 1 });
      const s: Situation = { format: F, battle, side, log: sideLog(battle, side), sheets: 'closed', own: battle.sides[side].team, seed: at }, d = think(bot, s, factory, reply);
      if (d.fallback) console.error(`${bot.id}: ${d.fallback}`);
      choices[side] = d.choice;
    }
    choices.forEach((c, i) => { if (c && !battle.choose(`p${i + 1}`, c)) throw new Error(`${bots[i].id} can't play ${c}: ${battle.sides[i].choice.error}`); });
  }
  const left = battle.sides.map((s: any) => s.pokemon.reduce((t: number, p: any) => t + p.hp / p.maxhp, 0));
  return { r: battle.ended ? battle.winner === 'You' ? 1 : battle.winner ? 0 : 0.5 : left[0] > left[1] ? 1 : 0, turns: battle.turn };
}

function report(games: Row[], f = fit(games).of) {
  console.log(`${games.length} games\n${'bot'.padEnd(12)} aimed  elo   ±   ± to the next  games`);
  for (const [id, r] of [...f].sort((a, b) => a[1].elo - b[1].elo)) console.log(`${id.padEnd(12)} ${String(AIMED[id]).padStart(5)} ${String(r.elo).padStart(5)} ${String(r.margin).padStart(4)} ${String(r.near).padStart(6)}         ${String(r.games).padStart(6)}`);
  return f;
}
function save(f: Fit['of']) {
  mkdirSync(path.dirname(OUT), { recursive: true });
  const out: BotRating[] = [...[...f].filter(([, r]) => r.games).map(([id, { elo, margin, games }]) => ({ id, elo, margin, games })), ...[...engineElo].map(([id, e]) => ({ id, elo: e.elo, margin: e.pm, games: 0, estimate: true }))].sort((a, b) => a.elo - b.elo);
  writeFileSync(OUT, `[\n${out.map(r => ' ' + JSON.stringify(r)).join(',\n')}\n]\n`);
}

if (process.argv.includes('--fit')) save(report(rows()));
else {
  const factory = new SetFactory(F, await loadUsage(F)), end = Date.now() + Number(arg('minutes', '30')) * 60000, goal = Number(arg('margin', '60')), only = arg('only', '').split(',').filter(Boolean);
  const rng = makeRng(Number(arg('seed', '1')) * 7919 + (Date.now() % 1e6));
  mkdirSync(path.dirname(FILE), { recursive: true });
  while (Date.now() < end) {
    const pair = nextPair(fit(rows()), goal, only, rng);
    if (!pair) break;
    const [me, foe] = pair, n = pair.some(id => isEngine(byId.get(id)!)) ? 2 : 10;
    for (let g = 0; g < n; g++) {
      const [a, b] = g % 2 ? [foe, me] : [me, foe], x = await play([byId.get(a)!, byId.get(b)!], Math.floor(rng() * 2 ** 31), factory);
      appendFileSync(FILE, JSON.stringify({ a, b, pa: prints.get(a)!, pb: prints.get(b)!, ...x } as Row) + '\n');
    }
  }
  save(report(rows()));
  for (const h of hosts.values()) h.close();
}
