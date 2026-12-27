import { Dex, dexFor, toID } from '../ps.ts';

export interface FormatInfo {
  id: string;
  name: string;
  mod: string;
  /** Pokémon Champions formats: stat points instead of EVs, Mega Evolution, no Tera. */
  champions: boolean;
  tera: boolean;
  mega: boolean;
  pickedTeamSize: number;
  /** Max restricted legendaries per team (null = no limit / none allowed by banlist). */
  restrictedLimit: number | null;
  /** Usage-stats ids to try, most specific first. */
  statsIds: string[];
}

let cache: FormatInfo[] | null = null;

/** All doubles VGC regulations Showdown knows about, newest first. Bo3 variants are folded in. */
export function listVgcFormats(): FormatInfo[] {
  if (cache) return cache;
  const out: FormatInfo[] = [];
  for (const f of Dex.formats.all()) {
    if (!f.exists || f.gameType !== 'doubles') continue;
    if (!/\bVGC\b/.test(f.name) || /Bo3|\(Bo3\)/i.test(f.name)) continue;
    if (/random|draft|custom|cup|almost|hackmons|stab|godly|mix/i.test(f.name)) continue;
    if (f.team) continue;
    let rt: any;
    try { rt = Dex.formats.getRuleTable(f); } catch { continue; }
    const champions = (f.mod || '').startsWith('champions');
    const dex = Dex.mod(f.mod || 'gen9');
    const gen = dex.gen;
    if (gen !== 9) continue; // Dynamax / Z-move eras are not modelled
    if (Number(/(20\d\d)/.exec(f.name)?.[1] || 0) < 2024) continue; // no recent usage data
    out.push({
      id: f.id,
      name: f.name,
      mod: f.mod,
      champions,
      tera: gen === 9 && !champions && !rt.has('terastalclause'),
      mega: champions || (gen >= 6 && gen <= 7),
      pickedTeamSize: rt.pickedTeamSize || 4,
      restrictedLimit: rt.has('limitonerestricted') ? 1 : rt.has('limittworestricted') ? 2 : null,
      statsIds: [f.id, f.id + 'bo3'],
    });
  }
  // Newest regulations first: sort by year then by name.
  const year = (n: string) => Number(/(20\d\d)/.exec(n)?.[1] || 0);
  out.sort((a, b) => year(b.name) - year(a.name) || (b.champions ? 1 : 0) - (a.champions ? 1 : 0) || b.name.localeCompare(a.name));
  cache = out;
  return out;
}

export function getFormat(id: string): FormatInfo {
  const fid = toID(id);
  const f = listVgcFormats().find(x => x.id === fid);
  if (!f) throw new Error(`Unknown VGC format: ${id}`);
  return f;
}

export function formatDex(id: string) {
  return dexFor(id);
}

/** Is this species a restricted legendary (counts toward "Limit One/Two Restricted")? */
export function isRestricted(dex: any, species: string): boolean {
  const sp = dex.species.get(species);
  return !!sp.exists && (sp.tags || []).includes('Restricted Legendary');
}

/** "gen9championsvgc2026regmd" → "M-D"; "gen9vgc2025regi" → "I". */
export function regulationOf(formatId: string): string {
  const m = /reg([a-z]+?)(bo3)?$/.exec(formatId);
  if (!m) return '';
  const r = m[1].toUpperCase();
  return r.length === 2 && r[0] === 'M' ? `M-${r[1]}` : r;
}
