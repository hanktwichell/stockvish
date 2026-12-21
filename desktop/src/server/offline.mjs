// Loaded into the app's server before it starts (node --import): lets the unmodified server work without a network.
//
// The server reads Smogon's directory listings (kept for a day) to choose a usage-stats file, so with no network it
// fails even when the file itself is cached. Here every fetch goes to the network as usual; when that fails, a listing
// is answered with the stats files already on disk. Replays are kept after the first download, for the same reason.
// HANDOFF.md proposes a fix in app/ for expired listings; the first run without a network still needs this file.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const CACHE = process.env.VGC_CACHE_DIR;
const SEED = process.env.STOCKVISH_USAGE_SEED;
const usageDir = path.join(CACHE, 'usage');
const replayDir = path.join(CACHE, 'replays');
const marker = path.join(CACHE, 'listings-made-offline');
mkdirSync(usageDir, { recursive: true });
mkdirSync(replayDir, { recursive: true });

// Listings the server cached while offline would hide newer stats for a day: drop them at the next start.
if (existsSync(marker)) {
  rmSync(path.join(CACHE, 'listings-v2'), { recursive: true, force: true });
  rmSync(marker, { force: true });
}
// First run: the stats that ship with the app, under the names the server caches them by.
if (SEED && existsSync(SEED)) {
  for (const f of readdirSync(SEED)) {
    const d = JSON.parse(readFileSync(path.join(SEED, f), 'utf8'));
    if (!d) continue;
    const to = path.join(usageDir, `${d.statsId}-${d.month}-${d.rating}.json`);
    if (!existsSync(to)) copyFileSync(path.join(SEED, f), to);
  }
}

/** Smogon's directory page for a month, listing only the files we already have. */
function offlineListing(month) {
  const files = readdirSync(usageDir).filter(f => f.includes(`-${month}-`));
  if (!files.length) return new Response('', { status: 404 });
  appendFileSync(marker, `${month}\n`);
  return new Response(files.map(f => {
    const name = f.replace(`-${month}-`, '-');
    return `<a href="${name}">${name}</a> 01-Jan-2026 00:00 ${statSync(path.join(usageDir, f)).size}`;
  }).join('\n'));
}

const realFetch = globalThis.fetch;
let offlineUntil = 0;
globalThis.fetch = async (input, init) => {
  const url = String(input?.url || input);
  const replay = /^https:\/\/replay\.pokemonshowdown\.com\/([a-z0-9-]+)\.json$/.exec(url)?.[1];
  if (replay) {
    const file = path.join(replayDir, `${replay}.json`);
    if (existsSync(file)) return new Response(readFileSync(file));
    const res = await realFetch(input, init);
    if (!res.ok) return res;
    const text = await res.text();
    if (text.includes('"log"')) writeFileSync(file, text);
    return new Response(text);
  }
  const listing = /^https:\/\/www\.smogon\.com\/stats\/(\d{4}-\d\d)\/chaos\/$/.exec(url)?.[1];
  if (!listing) return realFetch(input, init);
  if (Date.now() >= offlineUntil) {
    try {
      const res = await realFetch(input, { ...init, signal: AbortSignal.timeout(8000) });
      if (res.ok || res.status === 404) return res;
    } catch { /* offline: below */ }
    offlineUntil = Date.now() + 60_000;
  }
  return offlineListing(listing);
};
