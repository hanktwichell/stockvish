/** Who may see the dashboard: named people with a password, let in by an admin's one-time link. No default password. */
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { line } from './log.ts';
import type { Db } from './db.ts';

export interface User { id: number; name: string; role: 'admin' | 'reviewer' }
const DAY = 86_400_000, SESSION = 7 * DAY, INVITE = 3 * DAY;
export const hash = (s: string) => createHash('sha256').update(s).digest('hex');
export const token = (n = 24) => randomBytes(n).toString('base64url');
const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const lock = (password: string) => { const salt = randomBytes(16); return `${salt.toString('base64')}:${scryptSync(password.normalize('NFKC'), salt, 32, COST).toString('base64')}`; };
const fits = (password: string, stored: string) => { const [salt, key] = stored.split(':').map(x => Buffer.from(x, 'base64')); return timingSafeEqual(scryptSync(password.normalize('NFKC'), salt, 32, COST), key); };
const DUMMY = lock(token());

export class Auth {
  private readonly db: Db;
  private readonly misses = new Map<string, number[]>();
  /** All wrong passwords of the last minute: checking one costs a tenth of a second, so guessing can't be allowed to fill the machine. */
  private wrong: number[] = [];
  /** Only while nobody has an account: the terminal shows it, so only whoever runs the service can be the first admin. */
  setup = '';
  constructor(db: Db) { this.db = db; if (!db.get('SELECT 1 FROM users')) this.setup = token(); }

  private password(p: unknown): string { const s = String(p ?? ''); if (s.length < 10) throw new Error('The password needs at least 10 characters.'); if (s.length > 200) throw new Error('That password is too long.'); return s; }
  private name(n: unknown): string { const s = line(n, 40); if (s.length < 2) throw new Error('Type your name: decisions are recorded under it.'); if (this.db.get('SELECT 1 FROM users WHERE name=?', s)) throw new Error('Someone here already has that name.'); return s; }
  private add(name: string, password: string, role: string): User { return { id: Number(this.db.run('INSERT INTO users (name,pass,role,created) VALUES (?,?,?,?)', name, lock(password), role, Date.now()).lastInsertRowid), name, role: role as User['role'] }; }

  first(t: string, name: unknown, password: unknown): User {
    if (!this.setup || hash(String(t)) !== hash(this.setup)) throw new Error('This set-up link is no longer valid. The terminal shows the current one.');
    const u = this.add(this.name(name), this.password(password), 'admin');
    this.setup = ''; this.db.audit(u.name, 'Set up the service'); return u;
  }
  /** A one-time link: for a new person, or (`user`) for a new password. */
  invite(role: string, label: string, by: string, user: number | null = null): string {
    const t = token();
    this.db.run('INSERT INTO invites VALUES (?,?,?,?,?)', hash(t), role === 'admin' ? 'admin' : 'reviewer', user, line(label, 60), Date.now() + INVITE);
    this.db.audit(by, user ? `Made a new-password link for ${label}` : `Invited ${line(label, 60)} (${role})`); return t;
  }
  invited(t: string) { return this.db.get('SELECT i.role, i.label, u.name FROM invites i LEFT JOIN users u ON u.id=i.user WHERE i.hash=? AND i.expires>?', hash(String(t)), Date.now()); }
  accept(t: string, name: unknown, password: unknown): User {
    const i = this.db.get('SELECT * FROM invites WHERE hash=? AND expires>?', hash(String(t)), Date.now());
    if (!i) throw new Error('This link was used already or is too old. Ask your admin for a new one.');
    const pass = this.password(password);
    let u: User;
    if (i.user) { u = this.db.get('SELECT id,name,role FROM users WHERE id=?', i.user) as unknown as User; this.db.run('UPDATE users SET pass=? WHERE id=?', lock(pass), i.user); this.db.run('DELETE FROM sessions WHERE user=?', i.user); this.db.audit(u.name, 'Set a new password'); }
    else { u = this.add(this.name(name), pass, i.role); this.db.audit(u.name, 'Joined'); }
    this.db.run('DELETE FROM invites WHERE hash=?', i.hash); return u;
  }
  login(name: unknown, password: unknown): User {
    const key = String(name ?? '').toLowerCase().slice(0, 60), now = Date.now(), recent = (this.misses.get(key) || []).filter(t => t > now - 5 * 60_000);
    if (recent.length >= 8) throw new Error('Too many tries. Wait five minutes.');
    this.wrong = this.wrong.filter(t => t > now - 60_000);
    if (this.wrong.length >= 60) throw new Error('Too many wrong passwords just now. Wait a minute.');
    const u = this.db.get('SELECT * FROM users WHERE name=?', line(name, 40)), ok = fits(String(password ?? '').slice(0, 200), u?.pass || DUMMY) && !!u?.pass;
    if (!u || !ok) { if (this.misses.size > 10_000) this.misses.clear(); this.misses.set(key, [...recent, now]); this.wrong.push(now); throw new Error('That name and password don’t match.'); }
    this.misses.delete(key); return { id: u.id, name: u.name, role: u.role };
  }
  session(u: User): string { const t = token(); this.db.run('INSERT INTO sessions VALUES (?,?,?)', hash(t), u.id, Date.now() + SESSION); return t; }
  user(t: string | undefined): User | null { return t ? (this.db.get('SELECT u.id,u.name,u.role FROM sessions s JOIN users u ON u.id=s.user WHERE s.hash=? AND s.expires>?', hash(t), Date.now()) as unknown as User) ?? null : null; }
  logout(t: string | undefined) { if (t) this.db.run('DELETE FROM sessions WHERE hash=?', hash(t)); }

  key(name: string, scope: string, by: string): string {
    const t = `sfp_${token()}`;
    const may = scope === 'read' || scope === 'delete' ? scope : 'send';
    this.db.run('INSERT INTO keys (name,hash,scope,created) VALUES (?,?,?,?)', line(name, 60) || 'Key', hash(t), may, Date.now());
    this.db.audit(by, `Made an API key: ${line(name, 60)} (${{ send: 'send only', read: 'send and read', delete: 'send, read and delete players' }[may]})`); return t;
  }
  byKey(header: string | undefined) {
    const t = /^Bearer (sfp_[\w-]{20,60})$/.exec(header || '')?.[1], k = t && this.db.get('SELECT * FROM keys WHERE hash=?', hash(t));
    if (k && Date.now() - (k.used ?? 0) > 60_000) this.db.run('UPDATE keys SET used=? WHERE id=?', Date.now(), k.id);
    return k || null;
  }
}
