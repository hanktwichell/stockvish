/** Usage stats with no network: saved stats still load, however old the saved listings are. */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(os.tmpdir(), 'vgc-offline-'));
process.env.VGC_CACHE_DIR = dir;
let calls = 0;
globalThis.fetch = (async () => { calls++; throw new Error('no network'); }) as typeof fetch;
console.warn = () => {};
const { loadUsage } = await import('../src/data/usage.ts');
const { getFormat } = await import('../src/data/formats.ts');
try {
  const id = 'gen9championsvgc2026regmc';
  await assert.rejects(loadUsage(id), /Could not download/, 'nothing saved: the error says why');

  // Two months back, so last month's listing is missing, as in the first days of a month.
  const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - 2);
  const month = d.toISOString().slice(0, 7), statsId = getFormat(id).statsIds[0];
  mkdirSync(path.join(dir, 'listings-v2'), { recursive: true });
  mkdirSync(path.join(dir, 'usage'), { recursive: true });
  const listing = path.join(dir, 'listings-v2', `${month}.json`);
  writeFileSync(listing, JSON.stringify([[`${statsId}-1760.json`, 2e6]]));
  const old = Date.now() / 1000 - 5 * 86400;
  utimesSync(listing, old, old);
  writeFileSync(path.join(dir, 'usage', `${statsId}-${month}-1760.json`), JSON.stringify({ formatId: id, statsId, month, rating: 1760, battles: 1, entries: [] }));

  const u = await loadUsage(id);
  assert.equal(u?.month, month, 'saved stats load with a listing days old');
  assert.equal(calls, 3, 'one round of retries, not one per month');
  console.log('Offline test passed.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
