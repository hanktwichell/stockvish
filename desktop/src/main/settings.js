// The app's settings, one JSON file in the user-data folder.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const DEFAULTS = {
  native: true,
  /** Engine threads; 0 = one less than the computer has. */
  threads: 0,
  /** Seconds of search at each of the app's depths (its own values). */
  think: { fast: 1.5, normal: 4, deep: 10 },
  library: '',
  /** Keep a copy of every game loaded on the board in the library's Replays folder. */
  archive: true,
  watch: false,
  watchFolder: '',
  autoUpdate: true,
  onTop: false,
  window: null,
  recent: [],
};

const num = (v, lo, hi, def) => (Number.isFinite(Number(v)) && v !== '' && v !== null ? Math.min(hi, Math.max(lo, Number(v))) : def);

/** Any object to valid settings: unknown keys dropped, bad values replaced by the defaults. */
export function clean(s = {}, defaults = DEFAULTS) {
  const bool = k => (typeof s[k] === 'boolean' ? s[k] : defaults[k]);
  const str = k => (typeof s[k] === 'string' && s[k] ? s[k] : defaults[k]);
  const think = Object.fromEntries(Object.entries(DEFAULTS.think).map(([k, d]) => [k, num(s.think?.[k], 0.2, 600, d)]));
  return {
    native: bool('native'), threads: Math.round(num(s.threads, 0, 256, 0)), think,
    library: str('library'), archive: bool('archive'), watch: bool('watch'), watchFolder: str('watchFolder'),
    autoUpdate: bool('autoUpdate'), onTop: bool('onTop'),
    window: s.window && typeof s.window === 'object' ? s.window : null,
    recent: Array.isArray(s.recent) ? s.recent.filter(x => typeof x === 'string').slice(0, 12) : [],
  };
}

export class Settings {
  constructor(file, defaults) {
    this.file = file;
    this.defaults = { ...DEFAULTS, ...defaults };
    let saved = {};
    try { saved = JSON.parse(readFileSync(file, 'utf8')); } catch { /* first run, or a damaged file */ }
    this.value = clean(saved, this.defaults);
  }
  set(change) {
    this.value = clean({ ...this.value, ...change }, this.defaults);
    mkdirSync(path.dirname(this.file), { recursive: true });
    writeFileSync(`${this.file}.tmp`, JSON.stringify(this.value, null, 2));
    renameSync(`${this.file}.tmp`, this.file);
    return this.value;
  }
}
