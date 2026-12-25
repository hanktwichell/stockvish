/**
 * Smogon usage statistics ("chaos" JSON) for a VGC format: downloaded once, cached on disk, and
 * reduced to the parts the engine uses (sets, teammates, usage share).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { listVgcFormats, getFormat } from './formats.ts';
import { withLists, type Lists, type ListedSet } from './lists.ts';
import type { TunedSets, TunedSpreads } from './tuned-sets.ts';
import type { TeamsFile } from './teams.ts';

const STATS_URL = 'https://www.smogon.com/stats/';
export const CACHE_DIR = process.env.VGC_CACHE_DIR || path.join(process.cwd(), 'cache');
const RATINGS = [1760, 1630, 1500, 0];
const MONTHS_BACK = 30;

export type Dist = [string, number][];
export interface UsageEntry {
  species: string;
  usage: number;
  abilities: Dist;
  items: Dist;
  spreads: Dist;
  moves: Dist;
  teras: Dist;
  teammates: Dist;
  /** From tournament lists (lists.ts): how often each nature, and whole sets with the share of teams that ran them. */
  natures?: Dist;
  sets?: (ListedSet & { share: number })[];
}
export interface UsageData {
  formatId: string;
  statsId: string;
  month: string;
  rating: number;
  battles: number;
  /** Set when this format has no stats of its own and borrowed another regulation's. */
  borrowedFrom?: string;
  /** Set when this regulation's tournament lists corrected the borrowed stats. */
  lists?: { events: number; teams: number; latest: string };
  /** How much each Pokémon gains with its other sets (tuned-sets.ts). */
  tuned?: TunedSets['pokemon'];
  /** Stat points that win more than the usual ones (tuned-sets.ts). */
  spreads?: TunedSpreads['pokemon'];
  /** Whole teams people played, to guess a closed team's sets (teams.ts). */
  teams?: TeamsFile;
  entries: UsageEntry[];
}

function cachePath(...parts: string[]) {
  const p = path.join(CACHE_DIR, ...parts);
  mkdirSync(path.dirname(p), { recursive: true });
  return p;
}

async function fetchText(url: string): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(url);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (e) {
      if (attempt === 2) throw new Error(`Could not download ${url}: ${(e as Error).message}`);
      await new Promise(r => setTimeout(r, 500 * (attempt + 1)));
    }
  }
  return null;
}

function recentMonths(): string[] {
  const out: string[] = [];
  const d = new Date();
  d.setUTCDate(1);
  for (let i = 0; i < MONTHS_BACK; i++) {
    d.setUTCMonth(d.getUTCMonth() - 1);
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

/** After a listing can't be fetched, don't try the network for the next ones (each try takes seconds). */
let offlineUntil = 0;
let offlineError: Error | null = null;

/**
 * File names and sizes in a month's chaos directory (cached for a day). With no network, an old
 * saved listing is used, and a month that was never saved is skipped.
 */
async function monthListing(month: string): Promise<Map<string, number> | null> {
  const p = cachePath('listings-v2', `${month}.json`);
  if (existsSync(p) && Date.now() - statSync(p).mtimeMs < 24 * 3600e3) {
    return new Map(JSON.parse(readFileSync(p, 'utf8')));
  }
  const saved = () => existsSync(p) ? new Map<string, number>(JSON.parse(readFileSync(p, 'utf8'))) : null;
  if (Date.now() < offlineUntil) return saved();
  let html: string | null;
  try {
    html = await fetchText(`${STATS_URL}${month}/chaos/`);
    offlineError = null;
  } catch (e) {
    offlineUntil = Date.now() + 60_000;
    offlineError = e as Error;
    console.warn(`${offlineError.message}. Using the usage stats saved on this computer.`);
    return saved();
  }
  if (html === null) return null;
  const files = [...html.matchAll(/href="([^"]+\.json)">[^<]*<\/a>\s+\S+\s+\S+\s+(\d+)/g)].map(m => [m[1], Number(m[2])] as [string, number]);
  writeFileSync(p, JSON.stringify(files));
  return new Map(files);
}

function normalise(obj: Record<string, number> | undefined, total: number, limit = 40): Dist {
  if (!obj || !total) return [];
  return Object.entries(obj)
    .filter(([, v]) => v / total >= 0.002)
    .map(([k, v]) => [k, v / total] as [string, number])
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);
}

function compact(raw: any, formatId: string, statsId: string, month: string, rating: number): UsageData {
  const entries: UsageEntry[] = [];
  for (const [species, d] of Object.entries<any>(raw.data)) {
    const total = Object.values<number>(d.Abilities || {}).reduce((a, b) => a + b, 0) ||
      Object.values<number>(d.Items || {}).reduce((a, b) => a + b, 0);
    if (!total) continue;
    entries.push({
      species,
      usage: d.usage,
      abilities: normalise(d.Abilities, total),
      items: normalise(d.Items, total),
      spreads: normalise(d.Spreads, total, 30),
      moves: normalise(d.Moves, total, 40).filter(([m]) => m !== ''),
      teras: normalise(d['Tera Types'], total).filter(([t]) => t !== 'nothing'),
      teammates: normalise(d.Teammates, total, 40),
    });
  }
  entries.sort((a, b) => b.usage - a.usage);
  return { formatId, statsId, month, rating, battles: raw.info?.['number of battles'] || 0, entries };
}

/**
 * Pick the stats file: among the six most recent months that have this format, the one with the
 * most data; within it, the highest rating cutoff that still has a reasonable sample.
 */
async function findStats(statsIds: string[]): Promise<{ statsId: string; month: string; rating: number } | null> {
  const candidates: { statsId: string; month: string; sizes: Map<number, number> }[] = [];
  for (const month of recentMonths()) {
    if (candidates.length >= 6) break;
    const files = await monthListing(month);
    if (!files) continue;
    for (const statsId of statsIds) {
      const sizes = new Map<number, number>();
      for (const rating of RATINGS) {
        const size = files.get(`${statsId}-${rating}.json`);
        if (size) sizes.set(rating, size);
      }
      if (sizes.size) { candidates.push({ statsId, month, sizes }); break; }
    }
  }
  if (!candidates.length) return null;
  const total = (c: typeof candidates[0]) => Math.max(...c.sizes.values());
  const best = candidates.reduce((a, b) => (total(b) > total(a) * 1.5 ? b : a));
  const biggest = total(best);
  const rating = RATINGS.find(r => (best.sizes.get(r) || 0) >= Math.min(1.5e6, biggest * 0.5)) ?? RATINGS.find(r => best.sizes.has(r))!;
  return { statsId: best.statsId, month: best.month, rating };
}

const memo = new Map<string, Promise<UsageData | null>>();

const readData = (dir: string, formatId: string) => {
  const p = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '.', dir, `${formatId}.json`);
  return existsSync(p) ? JSON.parse(readFileSync(p, 'utf8')) : null;
};
/** The regulation's tournament lists (scripts/fetch-lists.ts), if any were collected. */
export const loadLists = (formatId: string): Lists | null => readData('lists', formatId);

/**
 * Usage data for a format. One without stats yet borrows the closest regulation's, corrected by its own tournament
 * lists where there are some (`lists`: false for the borrowed stats alone).
 */
export function loadUsage(formatId: string, lists = true): Promise<UsageData | null> {
  const key = formatId + (lists ? '' : ' borrowed');
  let p = memo.get(key);
  if (!p) {
    p = loadUsageUncached(formatId).then(u => {
      if (!u || !lists) return u;
      const l = u.borrowedFrom ? loadLists(formatId) : null, tuned: TunedSets | null = readData('sets', formatId), teams: TeamsFile | null = readData('teams', formatId), spreads: TunedSpreads | null = readData('spreads', formatId);
      return { ...(l ? withLists(u, l) : u), ...(tuned ? { tuned: tuned.pokemon } : {}), ...(spreads ? { spreads: spreads.pokemon } : {}), ...(teams ? { teams } : {}) };
    });
    p.catch(() => memo.delete(key));
    memo.set(key, p);
  }
  return p;
}

async function loadUsageUncached(formatId: string): Promise<UsageData | null> {
  const format = getFormat(formatId);
  const own = await loadStatsFor(format.id, format.statsIds);
  if (own) return own;
  // Borrow from the nearest regulation in the same game (e.g. a brand-new reg uses the previous one).
  const siblings = listVgcFormats().filter(f => f.id !== format.id && f.mod === format.mod);
  for (const sib of siblings) {
    const data = await loadStatsFor(format.id, sib.statsIds);
    if (data) return { ...data, borrowedFrom: sib.name };
  }
  // Nothing saved and no network: say so, rather than "no stats for this regulation".
  if (offlineError) throw offlineError;
  return null;
}

async function loadStatsFor(formatId: string, statsIds: string[]): Promise<UsageData | null> {
  const found = await findStats(statsIds);
  if (!found) return null;
  const { statsId, month, rating } = found;
  const p = cachePath('usage', `${statsId}-${month}-${rating}.json`);
  if (existsSync(p)) return { ...JSON.parse(readFileSync(p, 'utf8')), formatId };
  const text = await fetchText(`${STATS_URL}${month}/chaos/${statsId}-${rating}.json`);
  if (!text) return null;
  const data = compact(JSON.parse(text), formatId, statsId, month, rating);
  writeFileSync(p, JSON.stringify(data));
  return data;
}
