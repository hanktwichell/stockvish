/** The web side: the dashboard for signed-in people, the API for programs with a key. Every route says who may use it. */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Auth, token, type User } from './auth.ts';
import { exportData, exportPage } from './export.ts';
import { line, toId } from './log.ts';
import { COUNTS, OPEN, STATUSES, type Service, type Status } from './service.ts';
import type { Db, Row } from './db.ts';
import type { Webhooks } from './webhooks.ts';

const HERE = path.dirname(fileURLToPath(import.meta.url)), WEB = path.join(HERE, '../web'), BRAND = path.join(HERE, '../../app/web');
/** The only files there are: no path from outside ever reaches the disk. */
const FILES: Record<string, [string, string]> = {
  '/': [path.join(WEB, 'index.html'), 'text/html; charset=utf-8'], '/app.js': [path.join(WEB, 'app.js'), 'text/javascript; charset=utf-8'], '/words.js': [path.join(WEB, 'words.js'), 'text/javascript; charset=utf-8'], '/style.css': [path.join(WEB, 'style.css'), 'text/css; charset=utf-8'],
  '/brand/brand.css': [path.join(BRAND, 'brand.css'), 'text/css; charset=utf-8'], '/brand/fonts/besley.woff2': [path.join(BRAND, 'fonts/besley.woff2'), 'font/woff2'], '/brand/fonts/source-sans-3.woff2': [path.join(BRAND, 'fonts/source-sans-3.woff2'), 'font/woff2'],
  '/brand/logo.png': [path.join(BRAND, 'img/dracovish.png'), 'image/png'], '/brand/icon.png': [path.join(BRAND, 'img/icon-32.png'), 'image/png'],
};
const HEADERS = {
  'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY', 'cross-origin-opener-policy': 'same-origin', 'x-robots-tag': 'noindex, nofollow',
};
class Refuse extends Error { readonly status: number; constructor(status: number, m: string) { super(m); this.status = status; } }

const accountRow = (a: Row) => ({ id: a.id, name: a.name, label: a.label, matches: a.matches, decisions: a.decisions, z: a.z, corrected: a.corrected, one_in: a.one_in, caught: a.caught, followed: a.followed, status: a.status, status_at: a.status_at });
const PAGE = 50;

export function makeServer(o: { db: Db; service: Service; auth: Auth; hooks: Webhooks; demo?: string }) {
  const { db, service, auth, hooks } = o;
  let demo = o.demo || '';

  async function body(req: http.IncomingMessage, max: number): Promise<any> {
    if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Refuse(415, 'Send JSON (content-type: application/json).');
    const chunks: Buffer[] = []; let size = 0;
    for await (const c of req) { size += c.length; if (size > max) throw new Refuse(413, 'That is too much at once.'); chunks.push(c as Buffer); }
    let v: any; try { v = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { throw new Refuse(400, 'That is not valid JSON.'); }
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Refuse(400, 'Send a JSON object.');
    return v;
  }
  const cookie = (req: http.IncomingMessage) => /(?:^|;\s*)fairplay=([\w-]+)/.exec(req.headers.cookie || '')?.[1];
  const need = (u: User | null): User => { if (!u) throw new Refuse(401, 'Sign in first.'); return u; };
  const admin = (u: User | null): User => { if (need(u).role !== 'admin') throw new Refuse(403, 'Only an admin can do this.'); return u!; };

  function matchesOf(id: string) {
    return db.all(`SELECT m.id, m.event, m.format, m.played, m.checked, m.version, m.why, r.opponent, r.decisions, r.excess, r.variance, r.open, r.given_up, r.picks, r.skipped, r.turns FROM results r JOIN matches m ON m.id=r.match WHERE r.account=? AND ${COUNTS} ORDER BY m.played DESC, m.id DESC`, id, service.version)
      .map(m => ({ ...m, skipped: JSON.parse(m.skipped), turns: JSON.parse(m.turns), games: db.all('SELECT id, link, source, turns, winner FROM games WHERE match=? ORDER BY played, id', m.id) }));
  }
  const queue = () => ({
    ...Object.fromEntries(['waiting', 'checking', 'done', 'not checked', 'failed'].map(s => [s.replace(' ', '_'), Number(db.get('SELECT COUNT(*) AS n FROM matches WHERE state=?', s)!.n)])),
    links: Number(db.get("SELECT COUNT(*) AS n FROM links WHERE state='waiting'")!.n), trouble: service.trouble, ready: !!service.version,
    doing: [...service.doing.values()].map(d => ({ msg: d.msg, frac: d.frac })),
  });

  /** The dashboard's own calls. */
  async function dashboard(method: string, p: string, url: URL, req: http.IncomingMessage, res: http.ServerResponse): Promise<unknown> {
    const u = auth.user(cookie(req)), enter = (who: User) => {
      const secure = req.headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
      res.setHeader('set-cookie', `fairplay=${auth.session(who)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${secure}`); return { user: { name: who.name, role: who.role } };
    };
    let b: any = {};
    if (method !== 'GET') {
      // SameSite cookies and JSON only already keep other sites out; this is the third lock.
      const origin = req.headers.origin;
      if (origin && new URL(origin).host !== req.headers.host) throw new Refuse(403, 'This request came from another site.');
      b = await body(req, u && p === '/api/import' ? 64e6 : 1e5);
    }
    const is = (m: string, q: string) => method === m && p === q;
    if (is('GET', '/api/state')) return { user: u && { name: u.name, role: u.role }, setup: !!auth.setup, demo: !!o.demo };
    if (is('POST', '/api/setup')) return enter(auth.first(b.token, b.name, b.password));
    if (is('POST', '/api/login')) return enter(auth.login(b.name, b.password));
    if (is('POST', '/api/invited')) { const i = auth.invited(b.token); if (!i) throw new Refuse(404, 'This link was used already or is too old. Ask your admin for a new one.'); return { name: i.name, role: i.role }; }
    if (is('POST', '/api/accept')) return enter(auth.accept(b.token, b.name, b.password));
    if (is('POST', '/api/demo') && demo && b.token === demo) { demo = ''; return enter(db.get("SELECT id,name,role FROM users WHERE name='Demo'") as unknown as User); }
    if (is('POST', '/api/logout')) { auth.logout(cookie(req)); res.setHeader('set-cookie', 'fairplay=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); return {}; }

    const me = need(u);
    if (is('GET', '/api/overview')) return { crowd: service.crowd(), queue: queue(), study: service.study, formats: service.formats, to_review: Number(db.get(`SELECT COUNT(*) AS n FROM accounts WHERE status IN ${OPEN}`)!.n), keep_days: Number(db.setting('keep_days', '90')) };
    if (is('GET', '/api/accounts')) {
      const view = url.searchParams.get('view'), q = `%${line(url.searchParams.get('q'), 40).replace(/[%_\\]/g, '\\$&')}%`, page = Math.max(0, Math.min(1e5, Number(url.searchParams.get('page')) || 0));
      const where = `${view === 'closed' ? "status IN ('none','passed')" : view === 'all' ? '1' : `status IN ${OPEN}`} AND (name LIKE ? ESCAPE '\\' OR label LIKE ? ESCAPE '\\')`;
      return { total: Number(db.get(`SELECT COUNT(*) AS n FROM accounts WHERE ${where}`, q, q)!.n), size: PAGE, list: db.all(`SELECT * FROM accounts WHERE ${where} ORDER BY corrected DESC NULLS LAST, decisions DESC, id LIMIT ${PAGE} OFFSET ${Math.floor(page) * PAGE}`, q, q).map(accountRow) };
    }
    const acc = /^\/api\/accounts\/([a-z0-9]{1,40})(?:\/(status|notes|label|export))?$/.exec(p);
    if (acc) {
      const [, id, what] = acc, a = db.get('SELECT * FROM accounts WHERE id=?', id);
      if (!a) throw new Refuse(404, 'No such account. It may have been deleted.');
      if (method === 'GET' && !what) return { account: accountRow(a), matches: matchesOf(id), notes: db.all('SELECT by, at, kind, text FROM notes WHERE account=? ORDER BY at DESC, id DESC', id), looks: service.looks(id).length, study: service.study, crowd: service.crowd(),
        waiting: Number(db.get("SELECT COUNT(DISTINCT m.id) AS n FROM matches m JOIN games g ON g.match=m.id WHERE m.state IN ('waiting','checking') AND (g.p1=? COLLATE NOCASE OR g.p2=? COLLATE NOCASE)", a.name, a.name)!.n) };
      if (method === 'POST' && what === 'status') { if (!Object.hasOwn(STATUSES, b.status)) throw new Refuse(400, 'No such status.'); service.setStatus(id, b.status as Status, me.name, String(b.text || '')); return {}; }
      if (method === 'POST' && what === 'notes') { const text = String(b.text || '').trim().slice(0, 5000); if (!text) throw new Refuse(400, 'The note is empty.'); db.run("INSERT INTO notes (account,by,at,kind,text) VALUES (?,?,?,'note',?)", id, me.name, Date.now(), text); return {}; }
      if (method === 'POST' && what === 'label') { db.run('UPDATE accounts SET label=? WHERE id=?', line(b.label, 60), id); db.audit(me.name, 'Changed the registered name', id); return {}; }
      if (method === 'GET' && what === 'export') {
        const json = url.searchParams.get('as') === 'json', d = exportData(db, service, id);
        db.audit(me.name, `Exported the record (${json ? 'JSON' : 'page'})`, id);
        res.writeHead(200, { ...HEADERS, 'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'", 'cache-control': 'no-store', 'content-type': json ? 'application/json; charset=utf-8' : 'text/html; charset=utf-8', 'content-disposition': `attachment; filename="fair-play-record-${id}.${json ? 'json' : 'html'}"` });
        res.end(json ? JSON.stringify(d, null, 1) : exportPage(d)); return undefined;
      }
      if (method === 'DELETE' && !what) { admin(me); service.remove(id, me.name); return {}; }
    }
    if (is('GET', '/api/turn')) {
      const g = db.get('SELECT * FROM games WHERE id=?', url.searchParams.get('game'));
      if (!g) throw new Refuse(404, 'That battle is no longer here.');
      return service.checkers[0].ask('view', { log: g.log, format: g.format, turn: Math.floor(Number(url.searchParams.get('turn'))) || 1 });
    }
    if (is('POST', '/api/import')) {
      const files = (Array.isArray(b.files) ? b.files : []).slice(0, 2000).map((f: any) => ({ name: String(f?.name || ''), text: String(f?.text || '') }));
      const r = await service.import({ name: String(b.name || ''), text: String(b.text || ''), files, by: me.name });
      let named = 0;
      // "Registered name, Showdown name", one a line: people sign up under one and play under the other.
      for (const l of String(b.players || '').split(/\r?\n/).slice(0, 5000)) {
        const [real, sd] = l.split(/[,;\t]/).map(x => line(x.replace(/^\s*"|"\s*$/g, ''), 60));
        if (real && toId(sd)) { db.run('INSERT INTO accounts (id,name,label,updated) VALUES (?,?,?,?) ON CONFLICT(id) DO UPDATE SET label=excluded.label', toId(sd), line(sd, 40), real, Date.now()); named++; }
      }
      db.audit(me.name, `Imported ${r.links} links and ${r.files} files`); return { ...r, named };
    }
    if (is('GET', '/api/matches')) {
      const state = url.searchParams.get('state') || 'not checked';
      return { queue: queue(), batches: db.all(`SELECT b.id, b.name, b.by, b.created, (SELECT COUNT(*) FROM links WHERE batch=b.id) AS links, (SELECT COUNT(*) FROM links WHERE batch=b.id AND state='waiting') AS fetching,
          (SELECT COUNT(*) FROM matches WHERE batch=b.id) AS matches, (SELECT COUNT(*) FROM matches WHERE batch=b.id AND state='done') AS done, (SELECT COUNT(*) FROM matches WHERE batch=b.id AND state IN ('not checked','failed')) AS missed FROM batches b ORDER BY b.id DESC LIMIT 30`)
        .map(x => ({ ...x, bad: db.all("SELECT replay, why FROM links WHERE batch=? AND state='failed' LIMIT 50", x.id) })),
        list: db.all(`SELECT m.id, m.event, m.format, m.played, m.state, m.why, (SELECT GROUP_CONCAT(DISTINCT p1 || ' v ' || p2) FROM games WHERE match=m.id) AS who, (SELECT COUNT(*) FROM games WHERE match=m.id) AS games FROM matches m WHERE m.state IN (${state === 'waiting' ? "'waiting','checking'" : "'not checked','failed'"}) ORDER BY m.id DESC LIMIT 100`) };
    }
    const again = /^\/api\/matches\/(\d+)\/again$/.exec(p);
    if (method === 'POST' && again) { db.run("UPDATE matches SET state='waiting', tries=0, due=0 WHERE id=? AND state='failed'", Number(again[1])); return {}; }

    /* ---- admins ---- */
    if (p.startsWith('/api/admin')) {
      admin(me);
      if (is('GET', '/api/admin')) return { keep_days: Number(db.setting('keep_days', '90')), users: db.all('SELECT id,name,role,created FROM users ORDER BY id'), keys: db.all('SELECT id,name,scope,created,used FROM keys ORDER BY id'), webhooks: db.all('SELECT id,url,last,created FROM webhooks ORDER BY id'), audit: db.all('SELECT at,by,what,account FROM audit ORDER BY id DESC LIMIT 200'), version: service.version, me: me.id };
      if (is('POST', '/api/admin/settings')) { const d = Math.floor(Number(b.keep_days)); if (!(d >= 1 && d <= 3650)) throw new Refuse(400, 'Keep data for 1 to 3,650 days.'); db.set('keep_days', String(d)); db.audit(me.name, `Set data to be kept for ${d} days`); return { deleted: service.forget() }; }
      if (is('POST', '/api/admin/invite')) return { token: auth.invite(b.role, String(b.label || 'a reviewer'), me.name) };
      if (is('POST', '/api/admin/keys')) return { key: auth.key(String(b.name || ''), b.scope, me.name) };
      if (is('POST', '/api/admin/webhooks')) {
        let to: URL; try { to = new URL(String(b.url)); } catch { throw new Refuse(400, 'That is not a web address.'); }
        if (!/^https?:$/.test(to.protocol) || to.href.length > 500) throw new Refuse(400, 'The address must start with https:// (or http:// on your own network).');
        const secret = `whsec_${token()}`; db.run('INSERT INTO webhooks (url,secret,created) VALUES (?,?,?)', to.href, secret, Date.now()); db.audit(me.name, `Added a webhook to ${to.host}`); return { secret };
      }
      const one = /^\/api\/admin\/(users|keys|webhooks)\/(\d+)(\/test|\/password)?$/.exec(p);
      if (one) {
        const [, kind, n, act] = one, id = Number(n), row = db.get(`SELECT * FROM ${kind} WHERE id=?`, id);
        if (!row) throw new Refuse(404, 'It is gone already.');
        if (method === 'POST' && kind === 'webhooks' && act === '/test') { hooks.send('test', 'exampleplayer', id); await hooks.pump(); return { said: db.get('SELECT last FROM webhooks WHERE id=?', id)?.last }; }
        if (method === 'POST' && kind === 'users' && act === '/password') return { token: auth.invite(row.role, row.name, me.name, id) };
        if (method === 'DELETE' && !act) {
          if (kind === 'users' && id === me.id) throw new Refuse(400, 'You can’t remove yourself. Ask another admin.');
          db.run(`DELETE FROM ${kind} WHERE id=?`, id); db.audit(me.name, `Removed ${{ users: `the account of ${row.name}`, keys: `the API key ${row.name}`, webhooks: 'a webhook' }[kind as 'users']}`); return {};
        }
      }
    }
    throw new Refuse(404, 'There is nothing here.');
  }

  /** The API for programs: docs/API.md. */
  async function v1(method: string, p: string, req: http.IncomingMessage): Promise<[number, unknown]> {
    const k = auth.byKey(req.headers.authorization);
    if (!k) throw new Refuse(401, 'Send a valid key: "Authorization: Bearer sfp_…". An admin makes one under Settings.');
    if (method === 'GET' && p === '/api/v1/status') return [200, { ready: !!service.version, detector: service.version, formats: service.formats, queue: (({ waiting, checking }: any) => ({ waiting, checking }))(queue()) }];
    if (method === 'POST' && p === '/api/v1/battles') {
      const b = await body(req, 2.5e6);
      if (typeof b.log !== 'string') throw new Refuse(400, '"log" is missing: the battle log as text.');
      const r = await service.add({ log: b.log, id: b.id && `${k.name}: ${line(b.id, 80)}`, format: line(b.format, 80), match: b.match && `${k.id}: ${line(b.match, 100)}`, last: b.last === true, event: line(b.event, 100), source: `sent by ${k.name}` });
      return [r.state === 'known' ? 200 : 202, r];
    }
    const acc = /^\/api\/v1\/accounts\/([^/]{1,60})$/.exec(p);
    if (acc) {
      if (k.scope === 'send') throw new Refuse(403, 'This key may only send battles.');
      if (method === 'DELETE' && k.scope !== 'delete') throw new Refuse(403, 'This key may not delete players.');
      const id = toId(decodeURIComponent(acc[1])), a = db.get('SELECT * FROM accounts WHERE id=?', id);
      if (method === 'DELETE') { try { service.remove(id, `API key ${k.name}`); } catch { throw new Refuse(404, 'No such account.'); } return [200, {}]; }
      if (method === 'GET') {
        if (!a) throw new Refuse(404, 'Not checked: no battle of this account has been judged. That is not the same as nothing unusual.');
        return [200, { account: a.id, name: a.name, matches: a.matches, turns_judged: a.decisions, score: a.z, corrected_score: a.corrected, one_in: a.one_in, enough_turns: a.corrected !== null, status: a.status || 'no case', note: 'A reason for a person to look, not a finding. Do not act on it automatically or show it in public.' }];
      }
    }
    throw new Refuse(404, 'There is nothing here. See docs/API.md.');
  }

  const server = http.createServer(async (req, res) => {
    const send = (status: number, v: unknown) => { if (!res.headersSent) { res.writeHead(status, { ...HEADERS, 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); } };
    try {
      const url = new URL(req.url || '/', 'http://local'), method = req.method || 'GET', p = url.pathname;
      if (p.startsWith('/api/v1/')) { const [status, v] = await v1(method, p, req); return send(status, v); }
      if (p.startsWith('/api/')) { const v = await dashboard(method, p, url, req, res); if (v !== undefined) send(200, v); return; }
      const f = method === 'GET' && Object.hasOwn(FILES, p) ? FILES[p] : null;
      if (!f) { res.writeHead(404, HEADERS); return void res.end('Not found'); }
      const data = await readFile(f[0]); res.writeHead(200, { ...HEADERS, 'content-type': f[1], 'cache-control': 'no-cache' }); res.end(data);
    } catch (e: any) {
      // The rest are messages meant for people; anything unexpected is logged here and stays vague outside.
      const known = e instanceof Refuse || (e?.constructor === Error && !(e as any).code);
      if (!known) console.error(e);
      if (e?.status === 413) res.setHeader('connection', 'close');
      send(e instanceof Refuse ? e.status : e?.crashed ? 503 : known ? 400 : 500, { error: known ? e.message : 'Something went wrong here. The terminal has the details.' });
    }
  });
  server.requestTimeout = 120_000; server.headersTimeout = 20_000;
  return server;
}
