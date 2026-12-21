// Watches a folder (Downloads, usually) for battle replays saved from Showdown.
import { readdirSync, readFileSync, statSync, watch } from 'node:fs';
import path from 'node:path';
import { classify, describeLog } from './documents.js';

const EXT = /\.(html?|log|json)$/i;
const MAX = 20e6;

/** Calls onReplay({file, title, tier}) for each replay that appears after the start. Returns a stop function. */
export function watchReplays(folder, onReplay, { settle = 500 } = {}) {
  const list = () => { try { return readdirSync(folder).filter(f => EXT.test(f)); } catch { return []; } };
  const stamp = f => { try { const s = statSync(path.join(folder, f)); return s.isFile() ? `${s.size}:${s.mtimeMs}` : ''; } catch { return ''; } };
  const known = new Map(list().map(f => [f, stamp(f)]));
  let timer, watcher, stopped = false;
  const check = () => {
    let waiting = false;
    for (const f of list()) {
      const now = stamp(f);
      if (!now || known.get(f) === now) continue;
      // Still being written when it differs from the last look: look again.
      if (pending.get(f) !== now) { pending.set(f, now); waiting = true; continue; }
      pending.delete(f);
      known.set(f, now);
      if (Number(now.split(':')[0]) > MAX) continue;
      try {
        const file = path.join(folder, f);
        const doc = classify(readFileSync(file, 'utf8'));
        if (doc?.kind === 'replay' && doc.source.includes('\n')) onReplay({ file, ...describeLog(doc.source) });
      } catch { /* unreadable: not ours */ }
    }
    if (waiting) later();
  };
  const pending = new Map();
  const later = () => { clearTimeout(timer); if (!stopped) timer = setTimeout(check, settle); };
  try {
    watcher = watch(folder, later);
    watcher.on('error', () => {});
  } catch { /* no such folder */ }
  return () => { stopped = true; clearTimeout(timer); watcher?.close(); };
}
