/**
 * The app's JSON API, independent of transport: the local server (src/server.ts) calls it over
 * HTTP, and the static web build calls it inside a Web Worker. Long-running work (team search,
 * previews, move search, reviews) runs as jobs the UI polls.
 */
import { listVgcFormats, getFormat } from './data/formats.ts';
import { loadUsage } from './data/usage.ts';
import { loadCurated } from './data/curated.ts';
import { SetFactory, importTeam, exportTeam, validateTeam } from './data/sets.ts';
import { findTeams, testTeam } from './engine/teamfinder.ts';
import { speedTiers } from './engine/speed.ts';
import { turnOptions, playTurn } from './engine/play.ts';
import { analysePreview, matchupTable, tableForUi } from './engine/preview.ts';
import { quickPreview } from './engine/quick-preview.ts';
import { leadCoach } from './engine/lead-coach.ts';
import { guideFor } from './engine/guide.ts';
import { boardReport } from './engine/report.ts';
import { battleLines, loadReplaySource, logOf, MATCH_LINK, parseReplay } from './data/replay.ts';
import { findMatch, firstGame, gameHead, NOT_PUBLIC, splitSources } from './data/match.ts';
import { inferReplaySets, withOwnTeam } from './engine/replay-board.ts';
import { reviewGame, type RustReview } from './engine/review.ts';
import { focusOf, guidedReview, guidedWatch } from './engine/guided.ts';
import { closedGuesses, mergeAnswers, type RustEngine } from './engine/rust-search.ts';
import { reviewPlayer } from './engine/profile.ts';
import { checkFairPlay, fairStudy, measured } from './engine/fairplay.ts';
import { bestMove } from './engine/search.ts';
import { previewPosition, positionLog, priorFromPolicy } from './engine/position-log.ts';
import { PRIOR_WEIGHTS, type SearchOptions } from './engine/search.ts';
import { toID, type PokemonSet } from './ps.ts';
import type { Board } from './engine/types.ts';
import { engineView, playBattle, showdownLog, viewOf } from './play/game.ts';
import { BOTS, botOf, engineBots } from './play/cast.ts';
import { decide, question } from './play/brain.ts';
import type { Bot, BotRating, PlayRecord } from './play/types.ts';

export { loadUsage, listVgcFormats };

/**
 * Where reviews get the Engine project's simulator: the local server hands over a child process
 * (RustHost), the web build a nested Worker. Null when no engine build is around.
 */
let rustProvider: (() => Promise<RustEngine | null>) | null = null;
export function provideRust(fn: () => Promise<RustEngine | null>) { rustProvider = fn; }
/** Team preview: how many quick games for this thinking time, as a multiple of quick-preview.ts's rounds (2,350). */
const previewScale = (ms: any) => Math.max(0.5, (Number(ms) || 1800) / 1800);
/** lead-coach.ts: how many quick games, as a multiple of about 10,000. */
const COACH_SCALE: Record<string, number> = { fast: 1, normal: 2, deep: 4 };
const RUST_MS: Record<string, number> = { fast: 1500, normal: 4000, deep: 10000 };
/** The review's Rust engine when the request asks for it (body.engine === 'rust'), else undefined. */
async function rustFor(body: any, formatId: string): Promise<RustReview | undefined> {
  if (body.engine !== 'rust') return undefined;
  if (!getFormat(formatId).champions) throw new Error('Stockvish Dragonite covers Pokémon Champions regulations only. Pick the built-in search for this game.');
  const engine = await rustProvider?.();
  if (!engine) throw new Error("Stockvish Dragonite isn't built here. Pick the built-in search, or build it (cd engine/web && node build.js).");
  return { engine, ms: Number(body.ms) || RUST_MS[body.quality] || RUST_MS.fast };
}

interface Job { id: string; kind: string; status: 'queued' | 'running' | 'done' | 'error'; progress: number; message: string; result?: unknown; error?: string; created: number; /** Nobody is waiting for it any more. */ cancelled?: boolean }
const jobs = new Map<string, Job>();
let queue: Promise<void> = Promise.resolve();
let jobCounter = 0;

function startJob(kind: string, fn: (progress: (msg: string, frac: number) => void) => Promise<unknown>): Job {
  const job: Job = { id: `${Date.now().toString(36)}-${++jobCounter}`, kind, status: 'queued', progress: 0, message: 'Waiting…', created: Date.now() };
  jobs.set(job.id, job);
  // One job at a time: they all share the simulation workers.
  queue = queue.then(async () => {
    if (job.cancelled) return;
    job.status = 'running';
    job.message = 'Starting…';
    try {
      job.result = await fn((msg, frac) => { if (job.cancelled) throw new Error('Cancelled'); job.message = msg; job.progress = frac; });
      if (job.cancelled) return;
      job.status = 'done';
      job.progress = 1;
    } catch (e) {
      job.status = 'error';
      job.error = (e as Error).message;
      if (typeof process !== 'undefined' && process.env?.VGC_DEBUG) console.error(e);
    }
  });
  // Forget old jobs.
  for (const [id, j] of jobs) if (Date.now() - j.created > 3600e3) jobs.delete(id);
  return job;
}

/** Logs by source, so the games of a match that were looked at to find it aren't fetched again to load them. */
const logs = new Map<string, ReturnType<typeof loadReplaySource>>();
function loadLog(source: string) {
  const key = source.trim().replace(/^https?:\/\/replay\.pokemonshowdown\.com\//, '');
  let p = logs.get(key);
  if (!p) {
    logs.set(key, p = loadReplaySource(key));
    p.catch(() => logs.delete(key));
    if (logs.size > 20) logs.delete(logs.keys().next().value!);
  }
  return p;
}

/** Parsed replays by source text, so loading and reviewing the same game doesn't fetch it twice. */
const replays = new Map<string, Promise<{ replay: ReturnType<typeof parseReplay>; formatId: string; factory: SetFactory }>>();
function loadReplay(source: string) {
  const key = source.trim();
  if (!replays.has(key)) {
    const p = (async () => {
      const src = MATCH_LINK.test(key) ? await firstGame(key, loadLog) : await loadLog(key);
      if (!src) throw new Error(NOT_PUBLIC);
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

/** A replay as the page wants it. */
async function importReplay(source: string) {
  const { replay, formatId, factory } = await loadReplay(source);
  const log = logOf(replay), { match, no, of } = gameHead(log);
  // `log`: what the stat points are read from, without the chat. It stays with the page, for the games of a best-of-three.
  return { ...replay, formatId, source, pastes: inferReplaySets(replay, factory).map(exportTeam), inferred: [!replay.sets[0], !replay.sets[1]], log: battleLines(log), match: match && { id: match, no, of } };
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

/** What scripts/rate-bots.ts measured, if it has. */
async function botRatings(): Promise<BotRating[]> {
  try {
    // @ts-ignore: it may not be there
    const all = (await import('./data/play/ratings.json', { with: { type: 'json' } })).default as BotRating[] | { ratings: BotRating[] };
    return Array.isArray(all) ? all : all.ratings || [];
  } catch { return []; }
}
/** The engine builds that come with the site (web/engines/index.json), if there are any: beside the worker on the web, a file here. */
async function engineIndex(): Promise<{ id: string; name?: string; family?: string; elo?: number; margin?: number }[]> {
  try {
    const at = (globalThis as any).location?.href;
    const all = at ? await (await fetch(new URL('engines/index.json', at))).json() : JSON.parse((await import('node:fs')).readFileSync(new URL('../web/engines/index.json', import.meta.url), 'utf8'));
    return Array.isArray(all) ? all : all.engines || [];
  } catch { return []; }
}
const botName = (id: string) => { try { return botOf(id).name; } catch { return undefined; } };
/** A game's record as the page sent it, with what the battle can't do without checked. */
function playRecord(r: any): PlayRecord {
  if (!r || !Array.isArray(r.choices) || !Array.isArray(r.teams) || r.teams.length !== 2 || r.teams.some((t: any) => !Array.isArray(t) || !t.length || t.length > 6)) throw new Error('That isn’t a game.');
  if (!Array.isArray(r.seed) || r.seed.length !== 4 || !r.seed.every(Number.isFinite)) throw new Error('The game has no seed.');
  return { ...r, format: getFormat(String(r.format || '')).id, sheets: r.sheets === 'closed' ? 'closed' : 'open' };
}

function setSummary(s: PokemonSet, dex: any) {
  const sp = dex.species.get(s.species);
  const item = s.item ? dex.items.get(s.item) : null;
  const megaForme = item?.megaStone ? (item.megaStone[sp.name] || Object.values(item.megaStone)[0]) : null;
  return {
    species: sp.name, item: s.item, ability: s.ability, moves: s.moves, attacks: s.moves.filter(m => dex.moves.get(m).category !== 'Status'), teraType: s.teraType, nature: s.nature, evs: s.evs,
    types: sp.types, megaForme, canMega: !!megaForme, spriteId: sp.spriteid,
  };
}

async function parseTeamFor(formatId: string, paste: string) {
  const f = await factoryFor(formatId);
  const team = importTeam(paste).map(s => ({ ...s, name: s.name || s.species }));
  const problems = validateTeam(formatId, team);
  return { team, summaries: team.map(s => setSummary(s, f.dex)), problems };
}

/**
 * One API call. `query` carries GET parameters; `body` the parsed JSON of a POST. Returns the
 * response status and JSON body; anything thrown becomes a 500 with its message.
 */
export async function handleApi(method: string, p: string, query: URLSearchParams, body: any = {}): Promise<{ status: number; body: unknown }> {
  const send = (status: number, b: unknown) => ({ status, body: b });
  if (method === 'GET' && p === '/api/formats') {
    return send(200, listVgcFormats().map(f => ({ id: f.id, name: f.name, tera: f.tera, mega: f.mega, champions: f.champions })));
  }
  if (method === 'GET' && p === '/api/species') {
    const formatId = query.get('format') || listVgcFormats()[0].id;
    const f = await factoryFor(formatId);
    const usage = f.usage;
    const popular = (usage?.entries || []).map(e => ({ name: e.species, usage: Math.round(e.usage * 1000) / 10 })).slice(0, 200);
    const all: string[] = [];
    for (const sp of f.dex.species.all()) {
      if (!sp.exists || sp.isNonstandard && sp.isNonstandard !== 'Past' || sp.battleOnly) continue;
      if (f.isLegalSpecies(sp.name)) all.push(sp.name);
    }
    return send(200, {
      popular, all,
      source: usage ? { month: usage.month, rating: usage.rating, battles: usage.battles, borrowedFrom: usage.borrowedFrom, lists: usage.lists, teams: usage.teams && { lists: usage.teams.lists, ladder: usage.teams.ladder, latest: usage.teams.latest } } : null,
    });
  }
  if (method === 'GET' && p === '/api/curated') {
    // Tournament teams for the regulation (from teambuilder/), with each Mega's stone filled in so
    // "use as opponent" starts from the right item.
    const formatId = getFormat(query.get('format') || '').id;
    const c = await loadCurated(formatId);
    if (!c) return send(200, null);
    const dex = (await factoryFor(formatId)).dex;
    const events = c.events.map(e => ({
      ...e,
      teams: e.teams.map(t => ({
        ...t,
        items: t.pokemon.map(sp => {
          const forme = t.megaForms.find(f => dex.species.get(f).baseSpecies === dex.species.get(sp).baseSpecies);
          return forme ? dex.species.get(forme).requiredItem || '' : '';
        }),
      })),
    }));
    return send(200, { ...c, events });
  }
  if (method === 'POST' && p === '/api/parse-team') {
        return send(200, await parseTeamFor(body.format, body.paste || ''));
  }
  if (method === 'POST' && p === '/api/read-team') {
    // A team from the text the page read off a picture of the game's team screen (web/team-image.js).
    const { languageOf, readTeam } = await import('./data/team-image.ts');
    const f = await factoryFor(body.format);
    if (!f.champions) throw new Error('Team pictures come from Pokémon Champions. Choose one of its regulations at the top first.');
    const script = String(body.script || 'eng');
    if (body.names) return send(200, languageOf(script, (body.names as unknown[]).map(String)));
    const r = readTeam(f, script, body.moves || [], body.stats);
    return send(200, {
      lang: r.lang, notes: r.notes, paste: exportTeam(r.mons.map(m => m.set)),
      mons: r.mons.map(m => ({ species: m.set.species, unsure: m.unsure, exactPoints: m.exactPoints })),
    });
  }
  if (method === 'POST' && p === '/api/watch') {
    // A match on video: what the page read off a frame (web/battle-image.js), as the next board.
    // `steps`: the match over again from some point on, with the viewer's corrections. `menu`: what those can be.
    const { watch, watchAgain, watchMenu } = await import('./engine/watch.ts');
    const f = await factoryFor(body.format);
    if (!f.champions) throw new Error('Videos are read from Pokémon Champions battles. Choose one of its regulations at the top first.');
    return send(200, body.steps ? watchAgain(f, body) : body.menu ? watchMenu(f, body) : watch(f, body));
  }
  if (method === 'POST' && p === '/api/grade') {
    // Marks for plays, from the engine's ranking of the position: one that was made ('mine', its place there), or one
    // seen in a video ('did', by the Pokémon).
    const { gradePlay, markPlay, costOf, creditOf, RUST_LIMITS, TS_LIMITS } = await import('./engine/grades.ts');
    const limits = body.engine === 'rust' ? RUST_LIMITS : TS_LIMITS, plays = body.plays;
    if (body.did) return send(200, { mark: markPlay(plays, body.did, limits, !!body.opening) });
    const mine = plays[body.mine], { cost, decided } = costOf(plays[0].score, mine.score), grade = gradePlay(plays, mine, limits, !!body.opening);
    return send(200, { grade, cost, credit: creditOf(grade, decided, limits) });
  }
  if (method === 'POST' && p === '/api/likely-sets') {
    // Closed team sheets: most likely sets for a list of species (with any revealed info).
        const f = await factoryFor(body.format);
    const used = new Set<string>();
    const sets = (body.species as string[]).map((name, i) => {
      const set = f.likelySet(name, { ...body.known?.[i], team: body.species }, used);
      if (set.item) used.add(toID(set.item));
      return set;
    });
    return send(200, { team: sets, summaries: sets.map(s => setSummary(s, f.dex)), paste: exportTeam(sets) });
  }
  if (method === 'POST' && p === '/api/match-points') {
    // Best of three on open sheets: what the games so far (logs, or hits and orders told by hand or watched) say about the opponent's stat points, or both sides'.
    const { matchPoints } = await import('./engine/match-points.ts');
    return send(200, matchPoints(await factoryFor(body.format), body.mine || [], body.opp || [], body.games || [], !!body.both));
  }
  if (method === 'POST' && p === '/api/speed-tiers') {
    // Speed tiers: both teams and the metagame's most-used Pokémon (calcs only, quick).
    const format = getFormat(String(body.format || ''));
    const usage = await loadUsage(format.id);
    if (!usage) throw new Error(`No usage statistics are available for ${format.name}.`);
    return send(200, speedTiers(format.id, await factoryFor(format.id), usage, body.mine || [], body.opp || []));
  }
  if (method === 'POST' && p === '/api/jobs/test-team') {
    // Test the user's own team against the metagame.
    const team: PokemonSet[] = body.team || [];
    const job = startJob('test-team', prog => testTeam(body.format, team, body.quality, prog, body.against));
    return send(200, { id: job.id });
  }
  if (method === 'POST' && p === '/api/jobs/teams') {
        const job = startJob('teams', prog => findTeams(body.format, { quality: body.quality, include: body.include, keep: body.keep, exclude: body.exclude, target: body.target, against: body.against }, prog));
    return send(200, { id: job.id });
  }
  if (method === 'POST' && (p === '/api/jobs/preview' || p === '/api/engine-preview')) {
        const f = await factoryFor(body.format);
    const mine: PokemonSet[] = body.myTeam;
    let theirs: PokemonSet[] = body.oppTeam;
    if (body.sheets === 'closed') {
      const used = new Set<string>(), team = theirs.map(s => s.species);
      theirs = theirs.map(s => {
        const set = f.likelySet(s.species, { team }, used);
        if (set.item) used.add(toID(set.item));
        return set;
      });
    }
    if (p === '/api/engine-preview') {
      // Team preview for the Engine project's simulator, plus our matchup table (fast: calcs only).
      // `theirs` is the same preview from the opponent's chair (their likely sets on closed sheets), for their likely pick.
      const sheets = body.sheets === 'closed' ? 'closed' : 'open';
      return send(200, { ...previewPosition(body.format, mine, theirs, sheets, f), theirs: previewPosition(body.format, theirs, mine, sheets, f), table: tableForUi(matchupTable(body.format, mine, theirs)) });
    }
    const job = startJob('preview', prog => analysePreview(body.format, mine, theirs, body.quality, prog));
    return send(200, { id: job.id });
  }
  if (method === 'POST' && p === '/api/quick-preview') {
    // Your picks ranked by quick games. body.policy: how people bring their team (the Engine's `policy` answer from their chair).
    // body.seen: your logged games against them (opp-history.ts), which count too; body.last: your last pick, to judge beside the new ones. Null when those games can't play one of the teams.
    return send(200, await quickPreview(await factoryFor(body.format), body.myTeam, body.oppTeam, body.sheets === 'closed', body.policy, { scale: previewScale(body.ms), seen: body.seen, last: body.last }));
  }
  if (method === 'POST' && p === '/api/lead-coach') {
    // Why the preview recommends body.pick ({lead, back}), or what any other pick does: the same body as /api/quick-preview.
    return send(200, await leadCoach(await factoryFor(body.format), body.myTeam, body.oppTeam, body.sheets === 'closed', body.pick, body.policy, { scale: COACH_SCALE[body.quality], seen: body.seen }));
  }
  if (method === 'POST' && p === '/api/team-guide') {
    // How to play body.team, and whom to test its leads against. body.matchups: what those tests have found so far.
    return send(200, await guideFor(getFormat(body.format).id, await factoryFor(body.format), body.team, Array.isArray(body.matchups) ? body.matchups : []));
  }
  if (method === 'POST' && p === '/api/jobs/move') {
        const board: Board = body.board;
    // body.policy: the Engine's human-play model for both sides ({self, opp}: its `policy` answers),
    // used as a prior. Mapped to our labels here, from the same position the page sent the Engine.
    let prior: SearchOptions['prior'];
    if (body.policy?.self || body.policy?.opp) {
      const pos = positionLog(board, await factoryFor(board.formatId));
      prior = {
        self: body.policy.self ? priorFromPolicy(pos, 'self', body.policy.self) : undefined,
        opp: body.policy.opp ? priorFromPolicy(pos, 'opp', body.policy.opp) : undefined,
        oppWeight: PRIOR_WEIGHTS.opp, selfWeight: PRIOR_WEIGHTS.self,
      };
    }
    const job = startJob('move', prog => bestMove(board, body.quality, prog, { prior }));
    return send(200, { id: job.id });
  }
  if (method === 'GET' && p === '/api/replays') {
    // Highest-rated public replays for a regulation, from Showdown's replay search (cached 10 minutes).
    const format = getFormat(query.get('format') || '').id;
    const hit = replayLists.get(format);
    if (hit && Date.now() - hit.at < 600_000) return send(200, hit.list);
    const r = await fetch(`https://replay.pokemonshowdown.com/search.json?format=${format}&sort=rating`);
    if (!r.ok) throw new Error(`Showdown replay search failed (HTTP ${r.status}).`);
    const list = ((await r.json()) as any[]).filter(x => !x.password && !x.private).slice(0, 30)
      .map(x => ({ id: x.id, players: x.players, rating: x.rating || null, uploadtime: x.uploadtime }));
    replayLists.set(format, { at: Date.now(), list });
    return send(200, list);
  }
  // Several links are the games of a match: the first is the one to open.
  if (method === 'POST' && p === '/api/import-replay') return send(200, await importReplay(splitSources(String(body.source || ''))[0]));
  if (method === 'POST' && p === '/api/import-match') {
    // All the games of the best-of-three that a link, or several, belong to. Not a job: it waits on Showdown, not on the engines.
    const { games, ...match } = await findMatch(splitSources(String(body.source || '')), loadLog);
    return send(200, { ...match, games: await Promise.all(games.map(async g => {
      // One left before its first turn counts for the score, and there's nothing to load.
      try { return { ...await importReplay(g.source), no: g.no }; } catch (e) { return { no: g.no, id: g.id, winner: g.winner, players: g.players, error: (e as Error).message }; }
    })) });
  }
  if (method === 'POST' && p === '/api/jobs/review') {
        const { replay, factory } = await loadReplay(String(body.source || ''));
    const side = body.side === 1 ? 1 : 0;
    const rust = await rustFor(body, replay.formatId);
    const job = startJob('review', prog => reviewGame(withOwnTeam(replay, side, body.myTeam), side, factory, body.quality || 'fast', prog, Infinity, rust));
    return send(200, { id: job.id });
  }
  if (method === 'POST' && p === '/api/jobs/guided-review') {
    // The turns to play again before seeing the answer: the review's body, and its `key` as `turns`.
    const { replay, factory } = await loadReplay(String(body.source || ''));
    const rust = await rustFor(body, replay.formatId);
    const turns = (Array.isArray(body.turns) ? body.turns : []).map(Number).filter((t: number) => t >= 1 && t <= replay.turns.length).slice(0, 5);
    const side = body.side === 1 ? 1 : 0;
    const job = startJob('guided-review', prog => guidedReview(withOwnTeam(replay, side, body.myTeam), side, factory, body.quality || 'fast', turns, prog, rust));
    return send(200, { id: job.id });
  }
  // What to work on, from the turns of several games' guided reviews.
  if (method === 'POST' && p === '/api/focus') return send(200, focusOf(Array.isArray(body.stops) ? body.stops : []));
  if (method === 'POST' && p === '/api/jobs/guided-watch') {
    // The same for a match on video (the Watch tab): {format, turns: [{turn, board, did, opening}], marks, guessed}.
    const factory = await factoryFor(body.format), rust = await rustFor({ ...body, engine: 'rust' }, body.format);
    const job = startJob('guided-watch', prog => guidedWatch((Array.isArray(body.turns) ? body.turns : []).slice(0, 8), body.marks || [], !!body.guessed, factory, rust!, prog));
    return send(200, { id: job.id });
  }
  if (method === 'POST' && p === '/api/jobs/player-review') {
    // Review a player's most recent public games in a regulation and sum up their habits.
        const player = String(body.player || '').trim();
    const user = player.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!user) throw new Error('Type a Showdown username.');
    const format = getFormat(String(body.format || '')).id;
    const count = Math.min(20, Math.max(1, Number(body.count) || 5));
    const rust = await rustFor(body, format);
    const job = startJob('player-review', async prog => {
      prog('Finding their games', 0);
      const r = await fetch(`https://replay.pokemonshowdown.com/search.json?user=${encodeURIComponent(user)}&format=${format}`);
      if (!r.ok) throw new Error(`Showdown replay search failed (HTTP ${r.status}).`);
      const found = ((await r.json()) as any[]).filter(x => !x.password && !x.private).slice(0, count);
      if (!found.length) throw new Error(`No public ${getFormat(format).name} replays found for ${player}.`);
      return reviewPlayer(player, found.map(x => ({ id: x.id, load: () => loadReplay(x.id) })), body.quality || 'fast', prog, rust);
    });
    return send(200, { id: job.id });
  }
  // What the fair play check was measured on.
  if (method === 'GET' && p === '/api/fair-play') return send(200, fairStudy);
  if (method === 'POST' && p === '/api/jobs/fair-play') {
    // Do these games look like an engine's or a strong person's? body.sources: replay links or logs; or body.player, whose latest best-of-three games (open sheets) are looked up.
    const sources: string[] = (Array.isArray(body.sources) ? body.sources : []).map(String).slice(0, 60), player = String(body.player || '').trim();
    const format = getFormat(String(body.format || '')).id, count = Math.min(60, Math.max(1, Number(body.count) || 30));
    const user = player.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (!sources.length && !user) throw new Error('Paste replay links, or type a Showdown username.');
    if (!sources.length && !measured(format)) throw new Error(`The check was only measured on Champions Reg M-C and M-D, not on ${getFormat(format).name}. Pick one of those at the top.`);
    const job = startJob('fair-play', async prog => {
      // A match's own link stands for all its games.
      let list: string[] = [];
      for (const x of sources) list.push(...(MATCH_LINK.test(x) ? (await findMatch([x], loadLog)).games.map(g => g.source) : [x]));
      if (!list.length) {
        prog('Finding their games', 0);
        const found: any[] = [];
        for (let page = 1; page <= 4 && found.length < count; page++) {
          const r = await fetch(`https://replay.pokemonshowdown.com/search.json?user=${encodeURIComponent(user)}&format=${format}bo3&page=${page}`);
          if (!r.ok) throw new Error(`Showdown replay search failed (HTTP ${r.status}).`);
          const more: any[] = await r.json();
          found.push(...more.slice(0, 50).filter(x => !x.password && !x.private));
          if (more.length < 51) break;
        }
        list = found.slice(0, count).map(x => x.id);
        if (!list.length) throw new Error(`No public best-of-three ${getFormat(format).name} replays found for ${player}.`);
      }
      const { engine } = (await rustFor({ engine: 'rust' }, format))!;
      return checkFairPlay(engine, list.map((x, i) => ({ id: /^https?:|^[a-z0-9]+-\d+/.test(x) ? x.replace(/^.*\//, '') : `game ${i + 1}`, load: async () => { const l = await loadReplay(x); if (!getFormat(l.formatId).champions) throw new Error('Stockvish Dragonite covers Pokémon Champions regulations only'); return l; } })), user || undefined, prog);
    });
    return send(200, { id: job.id });
  }
  if (method === 'POST' && p === '/api/engine-position') {
    // The board as a Showdown log + request, for the Engine project's WebAssembly simulator.
    const board: Board = body.board;
    const f = await factoryFor(board.formatId);
    return send(200, { ...positionLog(board, f), guesses: closedGuesses(board, f) });
  }
  // The engine's answers for each guess at a closed team, as one.
  if (method === 'POST' && p === '/api/engine-merge') return send(200, mergeAnswers(body.answers || [], body.weights));
  if (method === 'POST' && p === '/api/turn-options') {
    // Every legal play for both sides (analysis board).
    const board: Board = body.board;
    return send(200, turnOptions(board, await factoryFor(board.formatId)));
  }
  if (method === 'POST' && p === '/api/play-turn') {
    // Play one turn with the chosen plays and return the board after it (analysis board).
    const board: Board = body.board;
    return send(200, playTurn(board, await factoryFor(board.formatId), String(body.mine || ''), String(body.opp || ''), Number(body.seed) || 1, Array.isArray(body.switches) ? body.switches : []));
  }
  if (method === 'POST' && p === '/api/report') {
    // Fast (tens of ms): damage for every active matchup and the speed order. Not queued as a job.
        const board: Board = body.board;
    return send(200, boardReport(board, await factoryFor(board.formatId), { crit: !!body.crit }));
  }
  // Playing against the bots (src/play/types.ts says what's what).
  if (method === 'GET' && p === '/api/play/cast') {
    const index = await engineIndex(), rated = new Map<string, BotRating>();
    // An engine nobody has measured here has its Elo from its own ladder.
    for (const e of index) if (typeof e.elo === 'number') rated.set(e.id, { id: e.id, elo: e.elo, margin: e.margin || 0, games: 0, estimate: true });
    for (const r of await botRatings()) rated.set(r.id, r);
    // A measured bot stands in the group it plays like, whatever it was meant to be.
    const level = (b: Bot, elo?: number): Bot['group'] => (b.group === 'engine' || elo === undefined ? b.group : elo < 900 ? 'beginner' : elo < 1250 ? 'intermediate' : elo < 1550 ? 'advanced' : 'expert');
    const bots = [...BOTS, ...engineBots(index)].map(b => ({ ...b, group: level(b, rated.get(b.id)?.elo), ...(rated.has(b.id) ? { rating: rated.get(b.id) } : {}) }));
    // Weakest first; those without a rating stay behind the one before them in the cast.
    let last = -Infinity;
    const order = new Map(bots.map(b => [b.id, last = b.rating?.elo ?? last]));
    return send(200, { bots: bots.sort((a, b) => order.get(a.id)! - order.get(b.id)! || 0) });
  }
  if (method === 'POST' && p.startsWith('/api/play/')) {
    const record: PlayRecord = playRecord(body.record), factory = await factoryFor(record.format);
    if (p === '/api/play/view') return send(200, viewOf(record, factory));
    if (p === '/api/play/log') return send(200, { log: showdownLog(record, botName(record.bot)) });
    // A hint: the question for the app's own engine from your chair, with nothing in it that you may not see.
    if (p === '/api/play/hint') return send(200, { op: 'best', ...engineView(playBattle(record), 0), ms: 1500, top: 3, seed: record.choices.length + 1 });
    if (p === '/api/play/ask') return send(200, await question(botOf(record.bot), record, factory));
    if (p === '/api/play/decide') return send(200, await decide(botOf(record.bot), record, factory, body.reply || undefined));
  }
  const m = /^\/api\/jobs\/([\w-]+)$/.exec(p);
  if (method === 'GET' && m) {
    const job = jobs.get(m[1]);
    if (!job) return send(404, { error: 'No such job' });
    return send(200, job);
  }
  // Nobody is waiting for it any more: it doesn't start, or stops at its next step, and the next job gets the workers.
  const c = /^\/api\/jobs\/([\w-]+)\/cancel$/.exec(p);
  if (method === 'POST' && c) {
    const job = jobs.get(c[1]);
    // Only a move search can stop midway: the others report their progress from inside the workers' answers.
    if (job && (job.status === 'queued' || (job.status === 'running' && job.kind === 'move'))) Object.assign(job, { cancelled: true, status: 'error', error: 'Cancelled' });
    return send(200, { ok: !!job });
  }
  return send(404, { error: 'Not found' });
}

