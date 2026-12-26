/** The product around the detector, with a stand-in for the checker: grouping, scoring, cases, deletion, access, webhooks. */
import assert from 'node:assert/strict';
import http from 'node:http';
import { createHmac } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { Auth } from '../src/auth.ts';
import { Db } from '../src/db.ts';
import { cleanLog, rename, replayIds, toId, unwrap } from '../src/log.ts';
import { matchKey } from '../src/match.ts';
import { makeServer } from '../src/server.ts';
import { Service } from '../src/service.ts';
import { Webhooks } from '../src/webhooks.ts';

const DAY = 86_400_000, T0 = Math.floor(Date.now() / 1000) - 7200;
const log = (p1: string, p2: string, o: { n?: number; winner?: string; chat?: string } = {}) => [`|j|☆${p1}`, `|player|p1|${p1}|avatar1|1700`, `|player|p2|${p2}|avatar2|1650`, `|t:|${T0 + (o.n ?? 0) * 600}`, '|tier|[Gen 9 Champions] VGC 2026 Reg M-D (Bo3)',
  '|poke|p1|Garchomp, L50|', '|poke|p2|Heatran, L50|', '|showteam|p1|x', '|showteam|p2|y', '|start', '|turn|1', `|c|☆${p1}|${o.chat ?? 'my address is 5 Main St'}`, `|move|p1a: ${o.n ?? 0}|Protect|p1a: ${o.n ?? 0}`, `|-message|${p2} forfeited.`, `|win|${o.winner ?? p1}`].join('\n');

/* Logs from outside */
const clean = cleanLog(log('Ann', 'Ben'));
assert.ok(!/Main St|avatar|1700|forfeited|\|j\|/.test(clean), 'chat, avatars, ratings and messages are gone'); assert.match(clean, /\|player\|p1\|Ann\|\|/);
assert.throws(() => cleanLog('hello'), /not a Showdown/); assert.throws(() => cleanLog('|player|p1|a\n' + '|turn|1\n'.repeat(400)), /more than/); assert.throws(() => cleanLog('x'.repeat(3e6)), /too big/); assert.throws(() => cleanLog(`|player|p1|a\n|move|${'x'.repeat(5000)}`), /too long/);
assert.match(cleanLog(`<html><script type="text/plain" class="battle-log-data">${log('Ann', 'Ben')}</script>`), /\|win\|Ann/); assert.equal(unwrap('|a'), '|a');
assert.equal(rename('|player|p1|Ann||\n|move|p1a: Ann|x\n|win|Ann', 'ann', 'Z'), '|player|p1|Z||\n|move|p1a: Ann|x\n|win|Z');
assert.deepEqual(replayIds('Round 1,"https://replay.pokemonshowdown.com/gen9championsvgc2026regmdbo3-123-abcpw?p2",x\nreplay.pokemonshowdown.com/smogtours-gen9ou-5 https://evil.example/gen9-1 replay.pokemonshowdown.com/../../etc'), ['gen9championsvgc2026regmdbo3-123-abcpw', 'smogtours-gen9ou-5']);
assert.equal(toId('Ann! <b>'), 'annb');

/* A checker that finds what the test tells it to */
const evidence = new Map<string, number>(); let checks = 0, version = 'v1', hold = false;
const fake: any = {
  async ask(op: string, m: any) {
    if (op === 'hello') return { version, formats: ['M-D'], study: { least: 50, made: 'now', people: { phi: 1.7, tau: 0.035, count: 249, highest: [2.87, 2.71, 2.68, 2.66, 2.49, 2.42, 2.1] }, groups: [], power: [{ name: 'x', by: [[1, 34], [3, 92]] }, { name: 'half', by: [[3, 17], [12, 65]] }] } };
    const names = (l: string) => [...l.matchAll(/^\|player\|p\d\|([^|]*)/gm)].map(x => x[1]);
    if (op === 'read') { const p = names(m.log); return { format: 'Reg M-D (Bo3)', formatId: 'mdbo3', players: p, winner: /\|win\|(.*)/.exec(m.log)?.[1], playedAt: Number(/\|t:\|(\d+)/.exec(m.log)![1]) * 1000, turns: 1, best: 3, key: matchKey(p, [['a'], ['b']]), why: m.log.includes('showteam') ? '' : 'closed team sheets' }; }
    if (op === 'check') { checks++; while (hold) await new Promise(r => setTimeout(r, 20)); const p = names(m.games[0].log); return { left: [], people: p.map((name, s) => ({ name, games: m.games.map((g: any) => ({ id: g.id, side: s, opponent: p[1 - s], decisions: 12 })), decisions: 12, excess: evidence.get(toId(name)) ?? 0, variance: 3.7, open: 10, givenUp: 8, picks: 20, skipped: {}, turns: [{ gameId: m.games[0].id, side: s, opponent: p[1 - s], turn: 1, played: ['<img src=x>'], engine: ['B'], cost: 1, human: 5, bits: 1 }] })) }; }
    if (op === 'account') { const l = m.looks.at(-1), z = l.excess / Math.sqrt(1.7 * l.variance + (0.035 * l.decisions) ** 2); return { z, corrected: z, oneIn: z >= 2.33 ? 36 : 3, caught: 2, followed: 30 }; }
    if (op === 'view') return { turn: m.turn };
  }, stop() {},
};
const db = new Db(':memory:'), service = new Service(db, [fake]), auth = new Auth(db), hooks = new Webhooks(db, service);
await service.start();
const until = async (what: () => boolean, why: string) => { for (let i = 0; i < 120; i++) { if (what()) return; await new Promise(r => setTimeout(r, 50)); } assert.fail(`waited too long: ${why}`); };
const state = (id: number) => db.get('SELECT state FROM matches WHERE id=?', id)?.state;

/* The games of a match find each other, and the check waits until the match is over */
const g1 = await service.add({ log: log('Ann', 'Ben', { n: 0 }), source: 't' });
await new Promise(r => setTimeout(r, 1300)); assert.equal(state(g1.match), 'waiting', 'game 1 of a best of three waits'); assert.equal(checks, 0);
const g2 = await service.add({ log: log('Ben', 'Ann', { n: 1, winner: 'Ann' }).replace('poke|p1', 'poke|p1'), source: 't' });
assert.equal(typeof g2.match, 'number');
assert.equal((await service.add({ log: log('Ann', 'Ben', { n: 0, chat: 'other chat' }), source: 't' })).state, 'known', 'the same battle twice is one battle');
const a1 = await service.add({ log: log('Cat', 'Dan', { n: 0 }), source: 't', match: 'm1' }), a2 = await service.add({ log: log('Cat', 'Dan', { n: 1 }), source: 't', match: 'm1' });
assert.equal(a1.match, a2.match); await until(() => state(a1.match) === 'done', 'two wins end a match');
const later = await service.add({ log: log('Cat', 'Dan', { n: 60 }), source: 't', match: 'm2', last: true }); assert.notEqual(later.match, a1.match);
const shut = await service.add({ log: log('Eve', 'Fox').replace(/\|showteam.*\n/g, ''), source: 't' }); assert.equal(shut.state, 'not checked'); assert.equal(db.get("SELECT 1 FROM accounts WHERE id='eve'"), undefined, 'not checked is not clean: there is no account');
await assert.rejects(service.add({ log: log('Ann', 'ann'), source: 't' }), /different names/);

/* The web side */
const server = makeServer({ db, service, auth, hooks }); await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const call = async (path: string, o: { body?: any; cookie?: string; method?: string; headers?: Record<string, string> } = {}) => { const r = await fetch(base + path, { method: o.method || (o.body ? 'POST' : 'GET'), body: o.body && JSON.stringify(o.body), headers: { ...(o.body ? { 'content-type': 'application/json' } : {}), ...(o.cookie ? { cookie: o.cookie } : {}), ...o.headers } }), t = await r.text(); let v: any = t; try { v = JSON.parse(t); } catch { /* a page */ } return { status: r.status, v, cookie: r.headers.get('set-cookie')?.split(';')[0] || '', headers: r.headers }; };
for (const p of ['/api/overview', '/api/accounts', '/api/accounts/cat', '/api/accounts/cat/export', '/api/turn?game=x&turn=1', '/api/matches', '/api/admin']) assert.equal((await call(p)).status, 401, `${p} needs a sign-in`);
assert.equal((await call('/api/v1/status')).status, 401);
for (const p of ['/../package.json', '/%2e%2e/src/db.ts', '/data/fairplay.db', '/constructor']) assert.equal((await call(p)).status, 404);
assert.match((await call('/')).headers.get('content-security-policy')!, /script-src 'self'/);
assert.equal((await call('/api/setup', { body: { token: 'guess', name: 'Mallory', password: 'long enough password' } })).status, 400);
assert.equal((await call('/api/setup', { body: { token: auth.setup, name: 'Ada', password: 'short' } })).status, 400);
const admin = await call('/api/setup', { body: { token: auth.setup, name: 'Ada', password: 'long enough password' } }); assert.equal(admin.status, 200); assert.match(admin.headers.get('set-cookie')!, /HttpOnly; SameSite=Strict/);
assert.equal((await call('/api/setup', { body: { token: '', name: 'Eve', password: 'long enough password' } })).status, 400, 'set-up works once');
const inv = await call('/api/admin/invite', { cookie: admin.cookie, body: { label: 'Rae', role: 'reviewer' } });
const rae = await call('/api/accept', { body: { token: inv.v.token, name: 'Rae', password: 'another password' } }); assert.equal(rae.v.user.role, 'reviewer');
assert.equal((await call('/api/accept', { body: { token: inv.v.token, name: 'Eve', password: 'another password' } })).status, 400, 'an invitation works once');
assert.equal((await call('/api/admin', { cookie: rae.cookie })).status, 403); assert.equal((await call('/api/accounts/cat', { cookie: rae.cookie, method: 'DELETE', body: {} })).status, 403);
assert.equal((await call('/api/accounts/cat/notes', { cookie: rae.cookie, body: { text: 'x' }, headers: { origin: 'https://evil.example' } })).status, 403);
for (let i = 0; i < 8; i++) assert.equal((await call('/api/login', { body: { name: 'Rae', password: `wrong ${i}` } })).status, 400);
assert.match((await call('/api/login', { body: { name: 'Rae', password: 'another password' } })).v.error, /Too many/);

/* The API, and a webhook that is told about a case */
const got: { body: string; sig: string }[] = []; let fail = true;
const ear = http.createServer(async (q, r) => { let b = ''; for await (const c of q) b += c; if (fail) { fail = false; r.writeHead(500); return void r.end(); } got.push({ body: b, sig: String(q.headers['stockvish-signature']) }); r.end(); }); await new Promise<void>(r => ear.listen(0, '127.0.0.1', r));
const { secret } = (await call('/api/admin/webhooks', { cookie: admin.cookie, body: { url: `http://127.0.0.1:${(ear.address() as AddressInfo).port}/x` } })).v;
assert.equal((await call('/api/admin/webhooks', { cookie: admin.cookie, body: { url: 'file:///etc/passwd' } })).status, 400);
const send = (await call('/api/admin/keys', { cookie: admin.cookie, body: { name: 'server', scope: 'send' } })).v.key, read = (await call('/api/admin/keys', { cookie: admin.cookie, body: { name: 'app', scope: 'read' } })).v.key;
const key = (k: string) => ({ authorization: `Bearer ${k}` });
const del = (await call('/api/admin/keys', { cookie: admin.cookie, body: { name: 'closer', scope: 'delete' } })).v.key;
evidence.set('gus', 9);
const sent = await call('/api/v1/battles', { headers: key(send), body: { id: '1', log: log('Gus', 'Hal'), last: true } }); assert.equal(sent.status, 202); assert.equal(sent.v.state, 'queued');
assert.equal((await call('/api/v1/battles', { headers: key(send), body: { log: 5 } })).status, 400);
await until(() => db.get("SELECT status FROM accounts WHERE id='gus'")?.status === 'new', 'a high score opens a case');
assert.equal(db.get("SELECT status FROM accounts WHERE id='hal'")!.status, '');
assert.equal((await call('/api/v1/accounts/gus', { headers: key(send) })).status, 403); assert.equal((await call('/api/v1/accounts/Gus', { headers: key(read) })).v.status, 'new'); assert.match((await call('/api/v1/accounts/nobody', { headers: key(read) })).v.error, /Not checked/);
await until(() => Number(db.get('SELECT COUNT(*) AS n FROM deliveries WHERE tries=1')!.n) === 1, 'the first delivery fails'); db.run('UPDATE deliveries SET next=0'); await hooks.pump();
assert.equal(got.length, 1); const [, t, v1] = /^t=(\d+),v1=(\w+)$/.exec(got[0].sig)!; assert.equal(v1, createHmac('sha256', secret).update(`${t}.${got[0].body}`).digest('hex')); assert.ok(!/cheat|caught/i.test(got[0].body));

for (const [k, want] of [[send, 403], [read, 403], [del, 200]] as const) assert.equal((await call('/api/v1/accounts/hal2', { headers: key(k), method: 'DELETE' })).status, want === 200 ? 404 : want, 'only a key made for it deletes');

/* Cases */
const status = (s: string, text = '') => call('/api/accounts/gus/status', { cookie: rae.cookie, body: { status: s, text } });
assert.equal((await status('banned')).status, 400); assert.match((await status('none')).v.error, /why/); assert.equal((await status('none', 'Explained each choice well on a call.')).status, 200);
await call('/api/accounts/gus/notes', { cookie: rae.cookie, body: { text: 'SECRET working note' } });
const page = await call('/api/accounts/gus/export', { cookie: rae.cookie }), whole = await call('/api/accounts/gus/export?as=json', { cookie: rae.cookie });
assert.match(page.v, /Explained each choice/); assert.ok(!/SECRET|Rae/.test(page.v + JSON.stringify(whole.v)), 'working notes and reviewers\' names stay inside'); assert.ok(!page.v.includes('<img')); assert.match(whole.v.matches[0].games[0].log, /\|win\|/);
assert.ok(!/cheater|caught/i.test(page.v));
evidence.set('gus', 0.5); const more = await service.add({ log: log('Gus', 'Ivy', { n: 2 }), source: 't', last: true }); await until(() => state(more.match) === 'done', 'checked'); await new Promise(r => setTimeout(r, 50));
assert.equal(db.get("SELECT status FROM accounts WHERE id='gus'")!.status, 'none', 'a closed case stays closed without much more evidence');
evidence.set('gus', 12); const lots = await service.add({ log: log('Gus', 'Jo', { n: 3 }), source: 't', last: true }); await until(() => db.get("SELECT status FROM accounts WHERE id='gus'")!.status === 'new', 'clearly more evidence opens it again'); void lots;

/* A new detector measures on another scale: old and new numbers are never added up */
version = 'v2'; hold = true; await (service as any).hello();
const gus = () => db.get("SELECT * FROM accounts WHERE id='gus'")!;
assert.equal(gus().corrected, null); assert.equal(gus().matches, 0); assert.equal(service.looks('gus').length, 0, 'old results wait for their new check'); assert.equal(gus().status, 'new', 'the case stays');
assert.equal((await call('/api/accounts/gus', { cookie: rae.cookie })).v.matches.length, 0);
for (const k of ['gus']) evidence.set(k, 3); hold = false; await until(() => !db.get("SELECT 1 FROM matches WHERE version='v1'"), 'all are checked again'); await until(() => gus().matches === 3, 'and count again');
assert.ok(Math.abs(service.looks('gus').at(-1)!.excess - 9) < 1e-9, 'only new numbers');

/* Forgetting */
assert.equal(service.forget(Date.now() + 91 * DAY) > 0, true); assert.ok(db.get("SELECT 1 FROM accounts WHERE id='gus'"), 'an open case stays'); assert.equal(db.get("SELECT 1 FROM matches WHERE id=?", a1.match), undefined, 'the rest goes'); await until(() => !db.get("SELECT 1 FROM accounts WHERE id='cat'"), 'accounts without matches go too');
const back = await call('/api/login', { body: { name: 'Ada', password: 'long enough password' } });
assert.equal((await call('/api/accounts/gus', { cookie: back.cookie, method: 'DELETE', body: {} })).status, 200);
const all = JSON.stringify(['accounts', 'results', 'games', 'matches', 'notes', 'audit', 'links'].map(x => db.all(`SELECT * FROM ${x}`))); assert.ok(!/gus/i.test(all), 'nothing keeps the name'); assert.match(all, /Removed player/); assert.ok(db.get("SELECT 1 FROM results WHERE account='hal'"), 'the opponent keeps their result');
db.run("UPDATE matches SET state='waiting', due=0"); await until(() => !db.get("SELECT 1 FROM matches WHERE state<>'done' AND state<>'not checked'"), 'checked again'); assert.ok(!db.get("SELECT 1 FROM accounts WHERE id LIKE 'removed%'"), 'a removed player gets no new account');
/* The demo's link opens it as often as needed, and only the demo's */
db.run("INSERT INTO users (name,pass,role,created) VALUES ('Demo','','admin',0)");
const demo = makeServer({ db, service, auth, hooks, demo: 'link' }); await new Promise<void>(r => demo.listen(0, '127.0.0.1', r));
const open = async (to: string, token: string) => (await fetch(`${to}/api/demo`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token }) })).status, there = `http://127.0.0.1:${(demo.address() as AddressInfo).port}`;
assert.deepEqual([await open(there, 'link'), await open(there, 'link'), await open(there, 'guess'), await open(there, ''), await open(base, 'link'), await open(base, '')], [200, 200, 401, 401, 401, 401]);
assert.equal((await call('/api/login', { body: { name: 'Demo', password: '' } })).status, 400, 'no password fits the demo account'); demo.close(); demo.closeAllConnections();

service.stop(); hooks.stop(); server.close(); server.closeAllConnections(); ear.close(); ear.closeAllConnections();
console.log('Logs, matches, cases, access, API, webhooks, export and deletion passed.');
