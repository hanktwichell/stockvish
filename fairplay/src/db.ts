/** Everything the service keeps, in one SQLite file only this user can read. */
import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

export type Row = Record<string, any>;
const SCHEMA = `
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE COLLATE NOCASE, pass TEXT NOT NULL, role TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (hash TEXT PRIMARY KEY, user INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS invites (hash TEXT PRIMARY KEY, role TEXT NOT NULL, user INTEGER REFERENCES users(id) ON DELETE CASCADE, label TEXT NOT NULL, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS keys (id INTEGER PRIMARY KEY, name TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, scope TEXT NOT NULL, created INTEGER NOT NULL, used INTEGER);
CREATE TABLE IF NOT EXISTS webhooks (id INTEGER PRIMARY KEY, url TEXT NOT NULL, secret TEXT NOT NULL, created INTEGER NOT NULL, last TEXT);
CREATE TABLE IF NOT EXISTS deliveries (id INTEGER PRIMARY KEY, webhook INTEGER NOT NULL REFERENCES webhooks(id) ON DELETE CASCADE, body TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS batches (id INTEGER PRIMARY KEY, name TEXT NOT NULL, by TEXT NOT NULL, created INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS links (id INTEGER PRIMARY KEY, batch INTEGER NOT NULL REFERENCES batches(id) ON DELETE CASCADE, replay TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'waiting', tries INTEGER NOT NULL DEFAULT 0, next INTEGER NOT NULL DEFAULT 0, why TEXT, UNIQUE (batch, replay));
CREATE TABLE IF NOT EXISTS matches (id INTEGER PRIMARY KEY, key TEXT NOT NULL, batch INTEGER REFERENCES batches(id) ON DELETE SET NULL, event TEXT NOT NULL DEFAULT '', format TEXT NOT NULL, played INTEGER NOT NULL,
  state TEXT NOT NULL, why TEXT, due INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, checked INTEGER, turn INTEGER, version TEXT);
CREATE INDEX IF NOT EXISTS matches_key ON matches(key); CREATE INDEX IF NOT EXISTS matches_state ON matches(state, due);
CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, match INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE, mark TEXT NOT NULL UNIQUE, log TEXT NOT NULL, format TEXT NOT NULL, played INTEGER NOT NULL,
  p1 TEXT NOT NULL, p2 TEXT NOT NULL, winner TEXT, turns INTEGER NOT NULL, source TEXT NOT NULL, link TEXT, added INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS games_match ON games(match);
CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT NOT NULL, label TEXT NOT NULL DEFAULT '', matches INTEGER NOT NULL DEFAULT 0, decisions INTEGER NOT NULL DEFAULT 0, z REAL, corrected REAL, one_in REAL, caught REAL, followed REAL,
  status TEXT NOT NULL DEFAULT '', status_at INTEGER, decided REAL, updated INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS results (match INTEGER NOT NULL REFERENCES matches(id) ON DELETE CASCADE, account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, opponent TEXT NOT NULL, decisions INTEGER NOT NULL, excess REAL NOT NULL, variance REAL NOT NULL,
  open INTEGER NOT NULL, given_up REAL, picks REAL, skipped TEXT NOT NULL, turns TEXT NOT NULL, PRIMARY KEY (match, account));
CREATE INDEX IF NOT EXISTS results_account ON results(account);
CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, account TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, by TEXT NOT NULL, at INTEGER NOT NULL, kind TEXT NOT NULL, text TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at INTEGER NOT NULL, by TEXT NOT NULL, what TEXT NOT NULL, account TEXT);
`;

export class Db {
  readonly sql: DatabaseSync;
  constructor(dir: string) {
    process.umask(0o077);
    if (dir !== ':memory:') mkdirSync(dir, { recursive: true, mode: 0o700 });
    this.sql = new DatabaseSync(dir === ':memory:' ? dir : path.join(dir, 'fairplay.db'));
    // secure_delete: what is deleted is overwritten, not only forgotten.
    this.sql.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA secure_delete=ON; PRAGMA busy_timeout=5000;');
    this.sql.exec(SCHEMA);
  }
  all(q: string, ...p: any[]): Row[] { return this.sql.prepare(q).all(...p) as Row[]; }
  get(q: string, ...p: any[]): Row | undefined { return this.sql.prepare(q).get(...p) as Row | undefined; }
  run(q: string, ...p: any[]) { return this.sql.prepare(q).run(...p); }
  /** All of it or none of it. */
  tx<T>(f: () => T): T { this.sql.exec('BEGIN IMMEDIATE'); try { const r = f(); this.sql.exec('COMMIT'); return r; } catch (e) { this.sql.exec('ROLLBACK'); throw e; } }
  setting(key: string, fallback: string): string { return this.get('SELECT value FROM settings WHERE key=?', key)?.value ?? fallback; }
  set(key: string, value: string) { this.run('INSERT INTO settings VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, value); }
  audit(by: string, what: string, account: string | null = null) { this.run('INSERT INTO audit (at,by,what,account) VALUES (?,?,?,?)', Date.now(), by, what, account); }
}
