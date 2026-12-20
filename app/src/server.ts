/**
 * Local web app: serves the UI from ./web and a small JSON API around the engine.
 * Long-running work (team search, previews, move search) runs as jobs the UI polls.
 */
import http from 'node:http';
import { networkInterfaces } from 'node:os';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { exec } from 'node:child_process';
import { listVgcFormats, getFormat } from './data/formats.ts';
import { loadUsage } from './data/usage.ts';
import { SetFactory, importTeam, exportTeam, validateTeam } from './data/sets.ts';
import { findTeams } from './engine/teamfinder.ts';
import { analysePreview } from './engine/preview.ts';
import { boardReport } from './engine/report.ts';
import { parseReplay, loadReplaySource } from './data/replay.ts';
import { inferReplaySets } from './engine/replay-board.ts';
import { reviewGame } from './engine/review.ts';
import { reviewPlayer } from './engine/profile.ts';
import { bestMove } from './engine/search.ts';
import { getPool } from './engine/pool.ts';
import { toID, type PokemonSet } from './ps.ts';
import type { Board } from './engine/types.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'web');
const PORT = Number(process.env.PORT || 3000);
/** 127.0.0.1 by default (this computer only). HOST=0.0.0.0 lets a phone on the same Wi-Fi use it. */
const HOST = process.env.HOST || '127.0.0.1';

interface Job { id: string; kind: string; status: 'queued' | 'running' | 'done' | 'error'; progress: number; message: string; result?: unknown; error?: string; created: number }
const jobs = new Map<string, Job>();
let queue: Promise<void> = Promise.resolve();
let jobCounter = 0;

function startJob(kind: string, fn: (progress: (msg: string, frac: number) => void) => Promise<unknown>): Job {
  const job: Job = { id: `${Date.now().toString(36)}-${++jobCounter}`, kind, status: 'queued', progress: 0, message: 'Waiting…', created: Date.now() };
  jobs.set(job.id, job);
  // One job at a time: they all share the simulation workers.
  queue = queue.then(async () => {
    job.status = 'running';
    job.message = 'Starting…';
    try {
      job.result = await fn((msg, frac) => { job.message = msg; job.progress = frac; });
      job.status = 'done';
      job.progress = 1;
    } catch (e) {
      job.status = 'error';
      job.error = (e as Error).message;
      if (process.env.VGC_DEBUG) console.error(e);
    }
  });
  // Forget old jobs.
  for (const [id, j] of jobs) if (Date.now() - j.created > 3600e3) jobs.delete(id);
  return job;
}

const MIME: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };

function send(res: http.ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req: http.IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const text = Buffer.concat(chunks).toString('utf8');
  return text ? JSON.parse(text) : {};
}

/** Parsed replays by source text, so loading and reviewing the same game doesn't fetch it twice. */
const replays = new Map<string, Promise<{ replay: ReturnType<typeof parseReplay>; formatId: string; factory: SetFactory }>>();
function loadReplay(source: string) {
  const key = source.trim();
  if (!replays.has(key)) {
    const p = (async () => {
      const src = await loadReplaySource(key);
      const replay = parseReplay(src.log, src);
      let format;
      try { format = getFormat(replay.formatId); } catch {
        try { format = getFormat(replay.formatId.replace(/bo3$/, '')); } catch {
          throw new Error(`Stockvish doesn't support ${replay.formatName || replay.formatId || 'this format'} (only VGC regulations from 2024 on).`);
        }
      }
      if (!replay.turns.length) throw new Error('That log has no turns yet.');
      replay.formatId = format.id;
      return { replay, formatId: format.id, factory: await factoryFor(format.id) };
    })();
    p.catch(() => replays.delete(key));
    replays.set(key, p);
    if (replays.size > 20) replays.delete(replays.keys().next().value!);
  }
  return replays.get(key)!;
}

const replayLists = new Map<string, { at: number; list: unknown[] }>();
const factories = new Map<string, SetFactory>();
async function factoryFor(formatId: string): Promise<SetFactory> {
  const id = getFormat(formatId).id;
  let f = factories.get(id);
  if (!f) {
    f = new SetFactory(id, await loadUsage(id));
    factories.set(id, f);
  }
  return f;
}

function setSummary(s: PokemonSet, dex: any) {
  const sp = dex.species.get(s.species);
  const item = s.item ? dex.items.get(s.item) : null;
  const megaForme = item?.megaStone ? (item.megaStone[sp.name] || Object.values(item.megaStone)[0]) : null;
  return {
    species: sp.name, item: s.item, ability: s.ability, moves: s.moves, teraType: s.teraType, nature: s.nature, evs: s.evs,
    types: sp.types, megaForme, canMega: !!megaForme, spriteId: sp.spriteid,
  };
}

async function parseTeamFor(formatId: string, paste: string) {
  const f = await factoryFor(formatId);
  const team = importTeam(paste).map(s => ({ ...s, name: s.name || s.species }));
  const problems = validateTeam(formatId, team);
  return { team, summaries: team.map(s => setSummary(s, f.dex)), problems };
}

async function api(req: http.IncomingMessage, res: http.ServerResponse, url: URL) {
  const p = url.pathname;
  if (req.method === 'GET' && p === '/api/formats') {
    return send(res, 200, listVgcFormats().map(f => ({ id: f.id, name: f.name, tera: f.tera, mega: f.mega, champions: f.champions })));
  }
  if (req.method === 'GET' && p === '/api/species') {
    const formatId = url.searchParams.get('format') || listVgcFormats()[0].id;
    const f = await factoryFor(formatId);
    const usage = f.usage;
    const popular = (usage?.entries || []).map(e => ({ name: e.species, usage: Math.round(e.usage * 1000) / 10 })).slice(0, 200);
    const all: string[] = [];
    for (const sp of f.dex.species.all()) {
      if (!sp.exists || sp.isNonstandard && sp.isNonstandard !== 'Past' || sp.battleOnly) continue;
      if (f.isLegalSpecies(sp.name)) all.push(sp.name);
    }
    return send(res, 200, {
      popular, all,
      source: usage ? { month: usage.month, rating: usage.rating, battles: usage.battles, borrowedFrom: usage.borrowedFrom } : null,
    });
  }
  if (req.method === 'POST' && p === '/api/parse-team') {
    const body = await readBody(req);
    return send(res, 200, await parseTeamFor(body.format, body.paste || ''));
  }
  if (req.method === 'POST' && p === '/api/likely-sets') {
    // Closed team sheets: most likely sets for a list of species (with any revealed info).
    const body = await readBody(req);
    const f = await factoryFor(body.format);
    const used = new Set<string>();
    const sets = (body.species as string[]).map((name, i) => {
      const set = f.likelySet(name, body.known?.[i] || {}, used);
      if (set.item) used.add(toID(set.item));
      return set;
    });
    return send(res, 200, { team: sets, summaries: sets.map(s => setSummary(s, f.dex)), paste: exportTeam(sets) });
  }
  if (req.method === 'POST' && p === '/api/jobs/teams') {
    const body = await readBody(req);
    const job = startJob('teams', prog => findTeams(body.format, { quality: body.quality, include: body.include, exclude: body.exclude }, prog));
    return send(res, 200, { id: job.id });
  }
  if (req.method === 'POST' && p === '/api/jobs/preview') {
    const body = await readBody(req);
    const f = await factoryFor(body.format);
    const mine: PokemonSet[] = body.myTeam;
    let theirs: PokemonSet[] = body.oppTeam;
    if (body.sheets === 'closed') {
      const used = new Set<string>();
      theirs = theirs.map(s => {
        const set = f.likelySet(s.species, {}, used);
        if (set.item) used.add(toID(set.item));
        return set;
      });
    }
    const job = startJob('preview', prog => analysePreview(body.format, mine, theirs, body.quality, prog));
    return send(res, 200, { id: job.id });
  }
  if (req.method === 'POST' && p === '/api/jobs/move') {
    const body = await readBody(req);
    const board: Board = body.board;
    const job = startJob('move', prog => bestMove(board, body.quality, prog));
    return send(res, 200, { id: job.id });
  }
  if (req.method === 'GET' && p === '/api/replays') {
    // Highest-rated public replays for a regulation, from Showdown's replay search (cached 10 minutes).
    const format = getFormat(url.searchParams.get('format') || '').id;
    const hit = replayLists.get(format);
    if (hit && Date.now() - hit.at < 600_000) return send(res, 200, hit.list);
    const r = await fetch(`https://replay.pokemonshowdown.com/search.json?format=${format}&sort=rating`);
    if (!r.ok) throw new Error(`Showdown replay search failed (HTTP ${r.status}).`);
    const list = ((await r.json()) as any[]).filter(x => !x.password && !x.private).slice(0, 30)
      .map(x => ({ id: x.id, players: x.players, rating: x.rating || null, uploadtime: x.uploadtime }));
    replayLists.set(format, { at: Date.now(), list });
    return send(res, 200, list);
  }
  if (req.method === 'POST' && p === '/api/import-replay') {
    const body = await readBody(req);
    const { replay, formatId, factory } = await loadReplay(String(body.source || ''));
    const pastes = inferReplaySets(replay, factory).map(exportTeam);
    return send(res, 200, { ...replay, formatId, pastes, inferred: [!replay.sets[0], !replay.sets[1]] });
  }
  if (req.method === 'POST' && p === '/api/jobs/review') {
    const body = await readBody(req);
    const { replay, factory } = await loadReplay(String(body.source || ''));
    const side = body.side === 1 ? 1 : 0;
    const job = startJob('review', prog => reviewGame(replay, side, factory, body.quality || 'fast', prog));
    return send(res, 200, { id: job.id });
  }
  if (req.method === 'POST' && p === '/api/jobs/player-review') {
    // Review a player's most recent public games in a regulation and sum up their habits.
    const body = await readBody(req);
    const player = String(body.player || '').trim();
    const user = player.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!user) throw new Error('Type a Showdown username.');
    const format = getFormat(String(body.format || '')).id;
    const count = Math.min(20, Math.max(1, Number(body.count) || 5));
    const job = startJob('player-review', async prog => {
      prog('Finding their games', 0);
      const r = await fetch(`https://replay.pokemonshowdown.com/search.json?user=${encodeURIComponent(user)}&format=${format}`);
      if (!r.ok) throw new Error(`Showdown replay search failed (HTTP ${r.status}).`);
      const found = ((await r.json()) as any[]).filter(x => !x.password && !x.private).slice(0, count);
      if (!found.length) throw new Error(`No public ${getFormat(format).name} replays found for ${player}.`);
      return reviewPlayer(player, found.map(x => ({ id: x.id, load: () => loadReplay(x.id) })), body.quality || 'fast', prog);
    });
    return send(res, 200, { id: job.id });
  }
  if (req.method === 'POST' && p === '/api/report') {
    // Fast (tens of ms): damage for every active matchup and the speed order. Not queued as a job.
    const body = await readBody(req);
    const board: Board = body.board;
    return send(res, 200, boardReport(board, await factoryFor(board.formatId), { crit: !!body.crit }));
  }
  const m = /^\/api\/jobs\/([\w-]+)$/.exec(p);
  if (req.method === 'GET' && m) {
    const job = jobs.get(m[1]);
    if (!job) return send(res, 404, { error: 'No such job' });
    return send(res, 200, job);
  }
  send(res, 404, { error: 'Not found' });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    const rel = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
    const file = path.join(WEB, path.normalize(rel));
    if (!file.startsWith(WEB)) { res.writeHead(403); return res.end(); }
    const data = await readFile(file);
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  } catch (e: any) {
    if (e?.code === 'ENOENT') { res.writeHead(404); return res.end('Not found'); }
    send(res, 500, { error: e?.message || String(e) });
  }
});

server.listen(PORT, HOST, () => {
  const url = `http://localhost:${PORT}`;
  console.log(`\n  Stockvish is running at ${url}\n  (${getPool().size} simulation threads; press Ctrl+C to stop)\n`);
  if (HOST !== '127.0.0.1' && HOST !== 'localhost') {
    const lan = Object.values(networkInterfaces()).flat().filter(a => a && a.family === 'IPv4' && !a.internal).map(a => `http://${a!.address}:${PORT}`);
    if (lan.length) console.log(`  On your phone (same Wi-Fi): ${lan.join('  ')}\n  Anyone on this network can use it while it runs.\n`);
  }
  if (!process.env.NO_OPEN) {
    const cmd = process.platform === 'darwin' ? `open ${url}` : process.platform === 'win32' ? `start "" ${url}` : `xdg-open ${url}`;
    exec(cmd, () => { /* browser may not be available; ignore */ });
  }
  // Warm the newest regulation's usage stats in the background.
  loadUsage(listVgcFormats()[0].id).catch(() => {});
});
