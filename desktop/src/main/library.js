// Saved teams and opponent notes as files.
//
// app/ keeps them in the page's localStorage ('vgc.savedTeams', 'vgc.oppNotes'). Here the files are the truth: they fill
// localStorage when the page loads, each change the page makes is written out at once, and a change made to the files by
// anything else (an editor, Dropbox, a file dropped in the folder) goes back to the page.
//   <library>/Teams/<name>.txt                Showdown export under a Teambuilder backup header; may hold several teams
//   <library>/Notes/<regulation>/<six>.md     notes and logged games against one team
//   <library>/Replays/*.log                   battle logs
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, statSync, unlinkSync, watch, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describeLog, fileName, formatNote, formatTeam, parseNote, parseTeams } from './documents.js';

const read = f => { try { return readFileSync(f, 'utf8'); } catch { return null; } };
const mtime = f => { try { return Math.round(statSync(f).mtimeMs); } catch { return 0; } };
function write(file, text) {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(`${file}.tmp`, text);
  renameSync(`${file}.tmp`, file);
}
const files = (dir, ext) => {
  try { return readdirSync(dir, { recursive: true }).map(String).filter(f => f.toLowerCase().endsWith(ext) && !path.basename(f).startsWith('.')).sort().map(f => path.join(dir, f)); } catch { return []; }
};

export class Library {
  /** options: {trash(file): moves to the system's bin, format(): the regulation for teams that don't name one, onChange()} */
  constructor(root, { trash = async f => unlinkSync(f), format = () => '', onChange = () => {} } = {}) {
    Object.assign(this, { root, trash, format, onChange });
    for (const d of ['Teams', 'Notes', 'Replays']) mkdirSync(path.join(root, d), { recursive: true });
    this.scan();
    this.watchers = [];
    for (const d of ['Teams', 'Notes']) {
      try {
        const w = watch(path.join(root, d), { recursive: true }, () => this.changedOutside());
        w.on('error', () => { /* folder gone (an unplugged drive): the next start reads it again */ });
        this.watchers.push(w);
      } catch { /* a file system without change events */ }
    }
    // macOS can miss changes made just after it starts watching.
    this.changedOutside();
  }

  scan() {
    this.teams = new Map(); // name -> {name, format, paste, at, file}
    for (const file of files(path.join(this.root, 'Teams'), '.txt')) {
      const parsed = parseTeams(read(file) || '');
      parsed.forEach((t, i) => {
        const base = path.basename(file, path.extname(file));
        const name = t.name || (parsed.length > 1 ? `${base} ${i + 1}` : base);
        if (!this.teams.has(name)) this.teams.set(name, { name, paste: t.paste, format: t.format || this.format(), at: mtime(file), file });
      });
    }
    this.notes = new Map(); // key -> {text, games, at, file}
    for (const file of files(path.join(this.root, 'Notes'), '.md')) {
      const n = parseNote(read(file) || '');
      if (n && !this.notes.has(n.key)) this.notes.set(n.key, { ...n.note, at: mtime(file), file });
    }
  }

  /** The values the page's localStorage should hold. */
  storage() {
    const teams = [...this.teams.values()].map(({ file, ...t }) => t);
    const notes = Object.fromEntries([...this.notes].map(([k, { file, ...n }]) => [k, n]));
    return { 'vgc.savedTeams': JSON.stringify(teams), 'vgc.oppNotes': JSON.stringify(notes) };
  }
  /** The same without times, to tell whether anything really changed. */
  fingerprint() { return JSON.stringify(this.storage()).replace(/\\"at\\":\d+/g, ''); }

  changedOutside() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      const before = this.fingerprint();
      this.scan();
      if (this.fingerprint() !== before) this.onChange();
    }, 300);
  }

  freeFile(dir, name, ext, own) {
    for (let i = 1; ; i++) {
      const f = path.join(dir, `${name}${i > 1 ? ` (${i})` : ''}${ext}`);
      if (f === own || !existsSync(f)) return f;
    }
  }

  /** The page stored a new value under `key`: write what differs. */
  async pageStored(key, value) {
    let v;
    try { v = JSON.parse(value); } catch { return; }
    if (key === 'vgc.savedTeams' && Array.isArray(v)) await this.storeTeams(v);
    if (key === 'vgc.oppNotes' && v && typeof v === 'object') await this.storeNotes(v);
  }

  async storeTeams(list) {
    const names = new Set(list.map(t => t.name));
    for (const t of list) {
      const old = this.teams.get(t.name);
      if (!t.name || !t.paste || (old && old.paste === t.paste && old.format === t.format)) continue;
      const file = old?.file || this.freeFile(path.join(this.root, 'Teams'), fileName(t.name), '.txt');
      this.teams.set(t.name, { name: t.name, format: t.format || '', paste: t.paste, at: t.at || Date.now(), file });
      this.writeTeamFile(file);
    }
    for (const [name, t] of [...this.teams]) {
      if (names.has(name)) continue;
      this.teams.delete(name);
      if ([...this.teams.values()].some(x => x.file === t.file)) this.writeTeamFile(t.file);
      else await this.discard(t.file);
    }
  }
  writeTeamFile(file) { write(file, [...this.teams.values()].filter(t => t.file === file).map(formatTeam).join('\n\n')); }

  async storeNotes(all) {
    for (const [key, n] of Object.entries(all)) {
      const old = this.notes.get(key);
      const same = old && old.text.trim() === (n.text || '').trim() && JSON.stringify(old.games || []) === JSON.stringify(n.games || []);
      if (same) continue;
      const dir = path.join(this.root, 'Notes', fileName(key.slice(0, key.indexOf(':'))));
      const file = old?.file || this.freeFile(dir, fileName(key.slice(key.indexOf(':') + 1).split(',').join(', ')), '.md');
      this.notes.set(key, { text: n.text || '', games: n.games || [], at: n.at || Date.now(), file });
      write(file, formatNote(key, n));
    }
    for (const [key, n] of [...this.notes]) {
      if (key in all) continue;
      this.notes.delete(key);
      await this.discard(n.file);
    }
  }

  async discard(file) { try { await this.trash(file); } catch { /* already gone */ } }

  /** Adds teams (from a file with several); an existing name gets a number. Returns the names. */
  async addTeams(teams) {
    const list = [...this.teams.values()].map(({ file, ...t }) => t);
    const names = [];
    for (const [i, t] of teams.entries()) {
      const base = t.name || `Imported team ${i + 1}`;
      const twin = list.find(x => x.name === base);
      if (twin?.paste === t.paste) { names.push(base); continue; }
      let name = base;
      for (let k = 2; list.some(x => x.name === name); k++) name = `${base} (${k})`;
      list.push({ name, paste: t.paste, format: t.format || this.format(), at: Date.now() });
      names.push(name);
    }
    await this.storeTeams(list);
    return names;
  }

  /** Keeps a battle log in Replays/; the same game twice is one file. */
  archive(log) {
    const { baseName } = describeLog(log);
    const dir = path.join(this.root, 'Replays');
    const text = log.trim() + '\n';
    for (let i = 1; ; i++) {
      const f = path.join(dir, `${baseName}${i > 1 ? ` (${i})` : ''}.log`);
      const there = read(f);
      if (there === text) return f;
      if (there === null) { write(f, text); return f; }
    }
  }

  close() { clearTimeout(this.timer); for (const w of this.watchers) w.close(); }
}
