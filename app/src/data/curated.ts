/**
 * Tournament teams from the monorepo's teambuilder/ (the Teams project): its tested Reg M-D teams
 * (teams/*.txt, ranked in docs/TEAMS.md) and the top cuts of recent events (meta/events/*.json).
 * Read-only; when teambuilder/ isn't next to the app, there are simply none.
 */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadLists } from './usage.ts';
import type { Lists } from './lists.ts';
import { rateResults, type Results, type Standing } from './results.ts';

export interface CuratedTeam { id: string; name: string; blurb: string; rank: number | null; species: string[]; paste: string }
export interface EventTeam {
  place: number | null; player: string; record: string; pokemon: string[]; megaForms: string[];
  /** Their exact list (with usual stat points), where the event published it (scripts/fetch-lists.ts). */
  paste?: string;
}
export interface EventTop { name: string; date: string; kind: string; players: number | null; source: string; teams: EventTeam[] }
/** Real teams with their whole lists to test against (scripts/build-meta.ts): the field forecast for the next major, or the top cuts of a past regulation's majors. */
export interface Field { regulation: string; /** The major it is a forecast for, with its first day and when the forecast was made. */ forecast?: string; date?: string; made?: string; teams: FieldTeam[];
  /** The forecast can count the Victory Road teams otherwise (docs/META.md): how `teams` does, and each way's own teams, as places in `teams` followed by `more`. */
  setting?: FieldSetting; more?: FieldTeam[]; views?: (FieldSetting & { order: number[] })[] }
export interface FieldTeam { event: string; date: string; place: number | null; species: string[]; paste: string }
export interface FieldSetting { teams: string; weight: number }
export interface Curated { regulation: string; teams: CuratedTeam[]; events: EventTop[]; results?: Results | null; field?: Field | null }

export const TEAMBUILDER_DIR = process.env.VGC_TEAMBUILDER_DIR ||
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../teambuilder');

const EVENTS = 12; // most recent events per regulation
const TOP = 8; // placings per event

/** "gen9championsvgc2026regmd" → "M-D"; "gen9vgc2025regi" → "I". */
export function regulationOf(formatId: string): string {
  const m = /reg([a-z]+?)(bo3)?$/.exec(formatId);
  if (!m) return '';
  const r = m[1].toUpperCase();
  return r.length === 2 && r[0] === 'M' ? `M-${r[1]}` : r;
}

function speciesOf(paste: string): string[] {
  return paste.split(/\n\s*\n/).map(b => b.trim().split('\n')[0] || '')
    .map(l => l.replace(/\s*@.*$/, '').replace(/\s*\([MF]\)\s*$/, '').replace(/^.*\((.+)\)$/, '$1').trim())
    .filter(Boolean);
}

function readTeams(regulation: string): CuratedTeam[] {
  const dir = path.join(TEAMBUILDER_DIR, 'teams');
  const doc = path.join(TEAMBUILDER_DIR, 'docs/TEAMS.md');
  if (!existsSync(dir) || !existsSync(doc)) return [];
  const md = readFileSync(doc, 'utf8');
  if (/Reg(?:ulation)? (M-[A-Z])/.exec(md)?.[1] !== regulation) return [];
  const out: CuratedTeam[] = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.txt')).sort()) {
    const text = readFileSync(path.join(dir, f), 'utf8');
    const comments = text.split('\n').filter(l => l.startsWith('#')).map(l => l.replace(/^#+\s*/, '').trim());
    const paste = text.split('\n').filter(l => !l.startsWith('#')).join('\n').trim();
    const name = comments[0] || f.replace(/\.txt$/, '');
    out.push({ id: f.replace(/\.txt$/, ''), name, blurb: comments.slice(1).join(' '), rank: null, species: speciesOf(paste), paste });
  }
  // Ranking table rows: "| 1 | **Mega Floette Goodstuff** (`floette-goodstuff`) | …". The file id
  // is exact; rows without one go to the file whose name shares the most of their words.
  const words = (n: string) => new Set(n.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  for (const m of md.matchAll(/^\|\s*(\d+)\s*\|\s*\*\*(.+?)\*\*(?:\s*\(`([\w-]+)`\))?/gm)) {
    const byId = m[3] && out.find(t => t.id === m[3]);
    if (byId) { byId.rank = Number(m[1]); continue; }
    const row = words(m[2]);
    let best: CuratedTeam | null = null, bestScore = 0.6;
    for (const t of out) {
      const w = words(t.name);
      const score = [...row].filter(x => w.has(x)).length / row.size;
      if (score > bestScore && t.rank === null) { best = t; bestScore = score; }
    }
    if (best) best.rank = Number(m[1]);
  }
  return out.sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99) || a.name.localeCompare(b.name));
}

/** Each Pokémon as its Mega forme if it Mega Evolved (no two of a team are the same Pokémon). */
const withMegas = (pokemon: string[], megaForms: string[]): string[] => {
  const base = (s: string) => s.replace(/-Mega.*$/, '').split('-')[0];
  return pokemon.map(n => megaForms.find(f => base(f) === base(n)) || n);
};

/** "M-D" → "M-C" */
const regulationBefore = (r: string): string | null => (/^M-[B-Z]$/.test(r) ? `M-${String.fromCharCode(r.charCodeAt(2) - 1)}` : null);

function readEvents(regulation: string, lists: Lists | null = null): { events: EventTop[]; results: Results | null } {
  const dir = path.join(TEAMBUILDER_DIR, 'meta/events');
  if (!existsSync(dir)) return { events: [], results: null };
  const events: EventTop[] = [], standings: Standing[] = [];
  for (const f of readdirSync(dir).filter(f => f.endsWith('.json'))) {
    let e: any;
    try { e = JSON.parse(readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
    if (e.regulation !== regulation || !Array.isArray(e.teams)) continue;
    // Only the online events list every player; the others' top cuts all did well, which says nothing about the six.
    if (e.kind === 'online') for (const t of e.teams) {
      const [wins, losses] = String(t.record || '').split('-').map(Number);
      if (Array.isArray(t.pokemon) && t.pokemon.length === 6 && wins + losses > 0) standings.push({ event: f, species: withMegas(t.pokemon, t.megaForms || []), wins, losses });
    }
    const teams: EventTeam[] = e.teams.filter((t: any) => t.place && Array.isArray(t.pokemon) && t.pokemon.length >= 4)
      .sort((a: any, b: any) => a.place - b.place).slice(0, TOP)
      .map((t: any) => ({ ...(lists?.top[f.slice(0, -5)]?.[t.place] ? { paste: lists.top[f.slice(0, -5)][t.place] } : {}), place: t.place, player: String(t.player || ''), record: String(t.record || ''), pokemon: t.pokemon, megaForms: t.megaForms || [] }));
    if (teams.length) events.push({ name: String(e.name).replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}]/gu, '').replace(/\s+/g, ' ').trim(), date: String(e.date), kind: String(e.kind || ''), players: e.players ?? null, source: String(e.source || ''), teams });
  }
  const before = regulationBefore(regulation);
  return { events: events.sort((a, b) => b.date.localeCompare(a.date) || (b.players ?? 0) - (a.players ?? 0)).slice(0, EVENTS), results: rateResults(standings, before ? readEvents(before).results : null) };
}

export async function loadCurated(formatId: string): Promise<Curated | null> {
  const regulation = regulationOf(formatId);
  if (!regulation) return null;
  const teams = readTeams(regulation), { events, results } = readEvents(regulation, loadLists(formatId));
  const f = path.join(path.dirname(fileURLToPath(import.meta.url)), 'field', `${formatId}.json`), field: Field | null = existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : null;
  return teams.length || events.length || results || field ? { regulation, teams, events, results, field } : null;
}
