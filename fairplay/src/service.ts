/**
 * What the product does, without the web: takes battles in, puts the games of a match together, checks matches in a
 * queue, adds up each account's score, opens cases, forgets old data.
 */
import { randomInt } from 'node:crypto';
import { EventEmitter } from 'node:events';
import { Checker } from './checkers.ts';
import { cleanLog, line, mark, rename, replayIds, toId } from './log.ts';
import { LEAST_TURNS, type Look } from './looks.ts';
import type { Db, Row } from './db.ts';

/** An account comes up for review at this score, corrected for repeated looks. */
export const REVIEW_AT = 2.33;
const HOUR = 3_600_000, DAY = 24 * HOUR;
/** Games of the same two people with the same teams within this time are one match. */
const SAME_MATCH = 3 * HOUR;
/** How long a best of three may wait for its next game. */
const NEXT_GAME = HOUR;
/** What stands in for a player who was removed. */
const ALIAS = 'Removed player ';
const CLIENT = { 'user-agent': 'stockvish-fairplay' };

export const STATUSES = { new: 'To review', reviewing: 'Being reviewed', none: 'Closed: no concern', passed: 'Closed: passed on' } as const;
export type Status = keyof typeof STATUSES;
/**
 * Only what the present detector found counts (or the demo's ready answers): another version measures on another scale,
 * so its numbers can't be added to these. Older results wait here until their match is checked again.
 */
export const COUNTS = `m.version IN (?,'demo')`;
export const OPEN = `('new','reviewing')`;

export interface BattleIn { log: string; id?: string; format?: string; match?: string; last?: boolean; event?: string; link?: string; source: string; batch?: number }

export class Service extends EventEmitter {
  readonly db: Db;
  readonly checkers: Checker[];
  study: any = null; version = ''; formats: string[] = []; trouble = '';
  /** What each checker is doing now. */
  readonly doing = new Map<number, { match: number; msg: string; frac: number; since: number }>();
  private timers: NodeJS.Timeout[] = [];
  private readonly busy = new Set<number>();
  private fetching = false;
  private stopped = false;

  constructor(db: Db, checkers: Checker[]) { super(); this.db = db; this.checkers = checkers; }

  async start() {
    this.db.run("UPDATE matches SET state='waiting' WHERE state='checking'");
    try { await this.hello(); } catch (e: any) { this.trouble = e.message; }
    this.timers.push(setInterval(() => this.pump(), 1000), setInterval(() => void this.fetchNext(), 1100), setInterval(() => this.forget(), HOUR));
    this.forget(); this.pump();
  }
  private async hello() {
    const h = await this.checkers[0].ask('hello');
    this.study = h.study; this.version = h.version; this.formats = h.formats; this.trouble = '';
    // A newer detector: check again what still has its log, so that everyone is measured the same way.
    const old = this.db.run("UPDATE matches SET state='waiting', due=0, tries=0 WHERE state='done' AND version NOT IN (?,'demo')", this.version).changes;
    if (old) this.db.run('UPDATE accounts SET z=NULL, corrected=NULL, one_in=NULL, matches=0, decisions=0 WHERE id IN (SELECT r.account FROM results r JOIN matches m ON m.id=r.match WHERE m.version NOT IN (?,\'demo\'))', this.version);
    if (old) this.db.audit('system', `The detector changed to ${this.version}: checking ${old} matches again`);
  }
  stop() { this.stopped = true; this.timers.forEach(clearInterval); this.checkers.forEach(c => c.stop()); }

  /* ---------- taking battles in ---------- */

  /** Store one battle. Says what became of it; throws when it isn't a battle. */
  async add(b: BattleIn): Promise<{ game: string; match: number; state: 'queued' | 'known' | 'not checked'; why?: string }> {
    const log = cleanLog(b.log), stamp = mark(log), format = line(b.format, 80);
    const known = this.db.get('SELECT id, match FROM games WHERE mark=? OR id=?', stamp, line(b.id, 120) || stamp);
    if (known) return { game: known.id, match: known.match, state: 'known' };
    const r = await this.checkers[0].ask('read', { log, format });
    const [p1, p2] = r.players.map((n: string) => line(n, 40)), ids = [toId(p1), toId(p2)];
    if (!ids[0] || !ids[1] || ids[0] === ids[1]) throw new Error('the battle needs two players with different names');
    const now = Date.now(), played = r.playedAt && r.playedAt < now + DAY && r.playedAt > Date.UTC(2020) ? r.playedAt : now, id = line(b.id, 120) || stamp;
    return this.db.tx(() => {
      const again = this.db.get('SELECT id, match FROM games WHERE mark=? OR id=?', stamp, id);
      if (again) return { game: again.id, match: again.match, state: 'known' as const };
      // The sender's own word on which games belong together, if it has one, else the same people and teams at about the same time.
      const key = b.match ? `${ids.slice().sort().join()} @ ${line(b.match, 120)}` : r.key;
      const mates = this.db.all('SELECT m.*, (SELECT COUNT(*) FROM games g WHERE g.match=m.id) AS n FROM matches m WHERE m.key=? AND ABS(m.played-?)<? ORDER BY m.played DESC', key, played, SAME_MATCH).filter(m => b.match || m.n < r.best || r.best === 1 && m.n < 3);
      const why = r.why as string, match = mates[0]?.id ?? Number(this.db.run('INSERT INTO matches (key,batch,event,format,played,state,why,due) VALUES (?,?,?,?,?,?,?,?)', key, b.batch ?? null, line(b.event, 100), r.format, played, 'waiting', null, 0).lastInsertRowid);
      this.db.run('INSERT INTO games (id,match,mark,log,format,played,p1,p2,winner,turns,source,link,added) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)', id, match, stamp, log, format || r.formatId, played, p1, p2, r.winner && line(r.winner, 40), r.turns, line(b.source, 40), b.link || null, now);
      if (why) { if (!mates.length) this.db.run("UPDATE matches SET state='not checked', why=? WHERE id=?", why, match); return { game: id, match, state: 'not checked' as const, why }; }
      const wins = this.db.all('SELECT winner FROM games WHERE match=? AND winner IS NOT NULL', match).map(g => toId(g.winner)), over = b.last || r.best === 1 || wins.some(w => wins.filter(x => x === w).length >= 2);
      // An import waits until all its links are in (closeBatch).
      this.db.run("UPDATE matches SET state='waiting', why=NULL, tries=0, due=? WHERE id=?", b.batch ? Number.MAX_SAFE_INTEGER : over ? now : now + NEXT_GAME, match);
      return { game: id, match, state: 'queued' as const };
    });
  }

  /** An organiser's import: any text with replay links in it, and saved replays or logs. */
  async import(o: { name: string; text: string; files: { name: string; text: string }[]; by: string }) {
    const links = replayIds(o.text), now = Date.now(), problems: { file: string; why: string }[] = [];
    // A battle log pasted into the box counts as a file.
    const files = /^\|(player|gametype|t:|init|j|teamsize)\|/m.test(o.text) && !links.length ? [{ name: 'pasted log', text: o.text }, ...o.files] : [...o.files];
    // A text file or a spreadsheet of links is a list, not a battle.
    for (const f of [...files]) if (!/^\|player\|/m.test(f.text)) { const more = replayIds(f.text); if (more.length) { links.push(...more.filter(x => !links.includes(x))); files.splice(files.indexOf(f), 1); } }
    if (!links.length && !files.length) throw new Error('No replay links or battle logs in there. Links look like replay.pokemonshowdown.com/gen9…-1234567890.');
    if (links.length > 5000) throw new Error('That is more than 5,000 replays. Split them into several imports.');
    const batch = Number(this.db.run('INSERT INTO batches (name,by,created) VALUES (?,?,?)', line(o.name, 100) || 'Import', o.by, now).lastInsertRowid);
    const name = line(o.name, 100);
    this.db.tx(() => { for (const l of links) this.db.run('INSERT OR IGNORE INTO links (batch,replay) VALUES (?,?)', batch, l); });
    let added = 0;
    for (const f of files) {
      try { const r = await this.add({ log: f.text, source: 'uploaded file', event: name, batch }); if (r.state !== 'known') added++; else problems.push({ file: line(f.name, 120), why: 'already here' }); }
      catch (e: any) { problems.push({ file: line(f.name, 120), why: e.message }); }
    }
    this.closeBatch(batch);
    return { batch, links: links.length, files: added, problems };
  }
  /** Everything has arrived: its matches can be checked. */
  private closeBatch(batch: number) {
    if (this.db.get("SELECT 1 FROM links WHERE batch=? AND state='waiting'", batch)) return;
    this.db.run("UPDATE matches SET due=? WHERE batch=? AND state='waiting'", Date.now(), batch);
    // Games of an import can also have joined matches that were here before.
    this.db.run("UPDATE matches SET due=? WHERE state='waiting' AND due=? AND (batch IS NULL OR batch NOT IN (SELECT batch FROM links WHERE state='waiting'))", Date.now(), Number.MAX_SAFE_INTEGER);
  }

  /** One replay a second, so that nobody's import is a burden on the public site. */
  private async fetchNext() {
    if (this.fetching || this.stopped) return;
    const l = this.db.get("SELECT l.*, b.name FROM links l JOIN batches b ON b.id=l.batch WHERE l.state='waiting' AND l.next<=? ORDER BY l.next, l.id LIMIT 1", Date.now());
    if (!l) return;
    this.fetching = true;
    const end = (state: string, why: string | null = null) => this.db.run('UPDATE links SET state=?, why=? WHERE id=?', state, why, l.id);
    try {
      if (this.db.get('SELECT 1 FROM games WHERE id=?', l.replay)) end('known', 'already here');
      else {
        const url = `https://replay.pokemonshowdown.com/${l.replay}`, res = await fetch(`${url}.json`, { headers: CLIENT, signal: AbortSignal.timeout(30_000), redirect: 'error' });
        if (res.status === 404) end('failed', 'no such replay (deleted, or the link is incomplete)');
        else {
          if (!res.ok) throw new Error(`the replay site answered ${res.status}`);
          if (Number(res.headers.get('content-length')) > 5e6) throw new Error('the replay is too big');
          const d: any = await res.json();
          try { const r = await this.add({ log: String(d.log || ''), id: l.replay, format: String(d.formatid || ''), link: url, source: 'Showdown replay', event: l.name, batch: l.batch }); end(r.state === 'known' ? 'known' : 'done', r.why ?? null); } catch (e: any) { if (e.crashed) throw e; end('failed', e.message); }
        }
      }
    } catch (e: any) {
      if (l.tries >= 4) end('failed', line(e.message)); else this.db.run('UPDATE links SET tries=tries+1, next=?, why=? WHERE id=?', Date.now() + 15_000 * 4 ** l.tries, line(e.message), l.id);
    } finally { this.fetching = false; if (!this.stopped) this.closeBatch(l.batch); }
  }

  /* ---------- checking ---------- */

  private pump() {
    if (this.stopped) return;
    if (!this.version) { if (!this.busy.has(0)) { this.busy.add(0); this.hello().catch(e => { this.trouble = e.message; }).finally(() => setTimeout(() => this.busy.delete(0), 10_000)); } return; }
    for (const [i, c] of this.checkers.entries()) {
      if (this.busy.has(i)) continue;
      const m = this.db.get("SELECT * FROM matches WHERE state='waiting' AND due<=? ORDER BY due, id LIMIT 1", Date.now());
      if (!m) return;
      this.db.run("UPDATE matches SET state='checking', tries=tries+1 WHERE id=?", m.id);
      this.busy.add(i);
      void this.check(i, c, m).finally(() => { this.busy.delete(i); this.doing.delete(i); this.pump(); });
    }
  }

  private async check(i: number, c: Checker, m: Row) {
    const games = this.db.all('SELECT * FROM games WHERE match=? ORDER BY played, id', m.id), at = { match: m.id as number, msg: 'Starting', frac: 0, since: Date.now() };
    this.doing.set(i, at);
    try {
      const report = await c.ask('check', { games: games.map(g => ({ id: g.id, log: g.log, format: g.format })) }, p => Object.assign(at, p));
      if (this.stopped) return;
      const now = this.db.get('SELECT state FROM matches WHERE id=?', m.id);
      // Deleted meanwhile, or another game came in and it waits again: this answer is out of date.
      if (now?.state !== 'checking') return;
      if (!report.people.length) { this.db.run("UPDATE matches SET state='not checked', why=? WHERE id=?", report.left[0]?.why || 'no turn could be judged', m.id); return; }
      this.keep(m, report, this.version);
    } catch (e: any) {
      if (this.stopped) return;
      const over = m.tries + 1 >= 5;
      this.db.run('UPDATE matches SET state=?, why=?, due=? WHERE id=? AND state=?', over ? 'failed' : 'waiting', line(e.message), Date.now() + 15_000 * 4 ** m.tries, m.id, 'checking');
    }
    // However it ended: these may have been the last matches an import still owed its players.
    const end = this.db.get('SELECT state FROM matches WHERE id=?', m.id)?.state;
    if (end && end !== 'waiting' && end !== 'checking') for (const id of new Set(games.flatMap(g => [toId(g.p1), toId(g.p2)]))) if (this.db.get('SELECT 1 FROM accounts WHERE id=?', id)) await this.score(id).catch(() => {});
  }

  /** Store a check's answer in place of any older one. */
  private keep(m: Row, report: any, version: string) {
    this.db.tx(() => {
      // The order in which matches were first checked is the order of the looks, so a second check keeps its place.
      const turn = m.turn ?? Number(this.db.get('SELECT COALESCE(MAX(turn),0)+1 AS n FROM matches')!.n);
      this.db.run('DELETE FROM results WHERE match=?', m.id);
      for (const p of report.people) {
        const id = toId(p.name), other = p.games[0].opponent;
        if (String(m.key).startsWith('removed ') && p.name.startsWith(ALIAS)) continue;
        this.db.run('INSERT INTO accounts (id,name,updated) VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name', id, line(p.name, 40), Date.now());
        this.db.run('INSERT INTO results VALUES (?,?,?,?,?,?,?,?,?,?,?)', m.id, id, line(other, 40), p.decisions, p.excess, p.variance, p.open, p.givenUp, p.picks, JSON.stringify(p.skipped), JSON.stringify(p.turns));
      }
      this.db.run("UPDATE matches SET state='done', why=?, checked=?, turn=?, version=? WHERE id=?", report.left.length ? report.left.map((x: any) => x.why).join('; ').slice(0, 300) : null, Date.now(), turn, version, m.id);
    });
  }

  /** Put in battles with the answers a check gave before (the demo's). */
  async seed(d: { event: string; matches: { games: { id: string; log: string; format: string }[]; report: { people: any[] } }[]; labels?: Record<string, string> }) {
    this.stopped = true;
    for (const x of d.matches) {
      let match = 0;
      for (const g of x.games) match = (await this.add({ ...g, match: x.games[0].id, event: d.event, source: 'demo' })).match;
      this.keep({ ...this.db.get('SELECT * FROM matches WHERE id=?', match)! }, { ...x.report, left: [] }, 'demo');
    }
    for (const [id, l] of Object.entries(d.labels || {})) this.db.run('UPDATE accounts SET label=? WHERE id=?', l, id);
    for (const a of this.db.all('SELECT id FROM accounts')) await this.score(a.id);
    this.stopped = false;
  }

  /** The account's running totals after each look. An import's matches are looked at together. */
  looks(account: string): Look[] {
    const out: Look[] = [], sum = { decisions: 0, excess: 0, variance: 0 };
    let last: number | null | undefined;
    for (const r of this.db.all(`SELECT r.decisions, r.excess, r.variance, m.batch FROM results r JOIN matches m ON m.id=r.match WHERE r.account=? AND ${COUNTS} ORDER BY m.turn`, account, this.version)) {
      sum.decisions += r.decisions; sum.excess += r.excess; sum.variance += r.variance;
      if (last !== undefined && last !== null && last === r.batch) out[out.length - 1] = { ...sum }; else out.push({ ...sum });
      last = r.batch;
    }
    return out;
  }

  /** Add up an account's matches, and open a case if it comes out unusual enough. */
  async score(id: string) {
    const more = this.db.get("SELECT 1 FROM results r JOIN matches m ON m.id=r.match WHERE r.account=? LIMIT 1", id);
    if (!more) { this.dropEmpty(id); return; }
    // The rest of the same import is still to come: one look at all of it, not one after each match.
    const last = this.db.get('SELECT m.batch FROM results r JOIN matches m ON m.id=r.match WHERE r.account=? ORDER BY m.turn DESC LIMIT 1', id);
    if (last?.batch) {
      const { name } = this.db.get('SELECT name FROM accounts WHERE id=?', id)!;
      if (this.db.get("SELECT 1 FROM matches m JOIN games g ON g.match=m.id WHERE m.batch=? AND m.state IN ('waiting','checking') AND (g.p1=? COLLATE NOCASE OR g.p2=? COLLATE NOCASE)", last.batch, name, name)) { this.totals(id); return; }
    }
    const looks = this.looks(id), s = await this.checkers[0].ask('account', { looks, seed: id }), a = this.db.get('SELECT * FROM accounts WHERE id=?', id);
    if (!a) return;
    this.totals(id);
    this.db.run('UPDATE accounts SET z=?, corrected=?, one_in=?, caught=?, followed=?, updated=? WHERE id=?', s.z, s.corrected, s.oneIn, s.caught, s.followed, Date.now(), id);
    if (s.corrected === null || s.corrected < REVIEW_AT) return;
    if (!a.status) this.open(id, 'system', 'The score passed the line for a review');
    // Decided once: only clearly more evidence than there was then brings it back.
    else if ((a.status === 'none' || a.status === 'passed') && s.corrected >= (a.decided ?? 0) + 0.5) this.open(id, 'system', 'The score is now well above where it was when this was closed');
  }
  private totals(id: string) {
    const t = this.db.get(`SELECT COUNT(*) AS n, COALESCE(SUM(r.decisions),0) AS d FROM results r JOIN matches m ON m.id=r.match WHERE r.account=? AND ${COUNTS}`, id, this.version)!;
    this.db.run('UPDATE accounts SET matches=?, decisions=? WHERE id=?', t.n, t.d, id);
  }
  private open(id: string, by: string, why: string) {
    this.db.run("UPDATE accounts SET status='new', status_at=? WHERE id=?", Date.now(), id);
    this.db.run("INSERT INTO notes (account,by,at,kind,text) VALUES (?,?,?,'status',?)", id, by, Date.now(), `To review. ${why}.`);
    this.db.audit(by, 'Case opened', id);
    this.emit('case', id);
  }

  /* ---------- cases ---------- */

  setStatus(id: string, status: Status, by: string, text: string) {
    const a = this.db.get('SELECT * FROM accounts WHERE id=?', id);
    if (!a) throw new Error('No such account.');
    const said = line(text, 5000);
    if ((status === 'none' || status === 'passed') && said.length < 10) throw new Error('Say in a sentence why, so that the decision can be explained later.');
    this.db.tx(() => {
      this.db.run('UPDATE accounts SET status=?, status_at=?, decided=? WHERE id=?', status, Date.now(), status === 'none' || status === 'passed' ? a.corrected : null, id);
      this.db.run("INSERT INTO notes (account,by,at,kind,text) VALUES (?,?,?,'status',?)", id, by, Date.now(), STATUSES[status] + (said ? `. ${said}` : ''));
      this.db.audit(by, STATUSES[status], id);
    });
    if (status === 'none' || status === 'passed') this.emit('closed', id);
  }

  /** How many honest players would score this high among everyone checked: the number that keeps a flag in proportion. */
  crowd() {
    const n = Number(this.db.get('SELECT COUNT(*) AS n FROM accounts WHERE corrected IS NOT NULL')!.n), high = Number(this.db.get('SELECT COUNT(*) AS n FROM accounts WHERE corrected>=?', REVIEW_AT)!.n);
    const people = this.study?.people, line = people ? Math.max(0.0099, (people.highest.filter((x: number) => x >= REVIEW_AT).length + 1) / (people.count + 1)) : 0;
    // Do people here play like the ones it was measured on? The middle score says so once there are enough.
    const zs = this.db.all('SELECT z FROM accounts WHERE corrected IS NOT NULL ORDER BY z').map(r => r.z as number), middle = zs.length >= 30 ? (zs[zs.length >> 1] + zs[(zs.length - 1) >> 1]) / 2 : null;
    return { checked: n, high, expected: n * line, middle: middle !== null && Math.abs(middle) > Math.max(0.3, 3 * 1.25 / Math.sqrt(n)) ? middle : null };
  }

  /* ---------- forgetting ---------- */

  private dropEmpty(id: string) {
    // Nothing left to show, no decision to keep: the name goes too.
    this.db.run("DELETE FROM accounts WHERE id=? AND NOT EXISTS (SELECT 1 FROM results WHERE account=?) AND status=''", id, id);
    this.db.run('UPDATE accounts SET matches=0, decisions=0 WHERE id=? AND NOT EXISTS (SELECT 1 FROM results WHERE account=?)', id, id);
  }
  /** Drop what is older than the organiser's limit, except matches of an open case. */
  forget(now = Date.now()) {
    const days = Number(this.db.setting('keep_days', '90')), before = now - days * DAY;
    // Counted from when a battle came here, so that importing an old event works.
    const old = this.db.all(`SELECT m.id FROM matches m WHERE (SELECT MAX(added) FROM games g WHERE g.match=m.id)<? AND m.state<>'checking'
      AND NOT EXISTS (SELECT 1 FROM results r JOIN accounts a ON a.id=r.account WHERE r.match=m.id AND a.status IN ${OPEN})`, before).map(r => r.id as number);
    const touched = new Set<string>();
    this.db.tx(() => {
      for (const id of old) { for (const r of this.db.all('SELECT account FROM results WHERE match=?', id)) touched.add(r.account); this.db.run('DELETE FROM matches WHERE id=?', id); }
      this.db.run("DELETE FROM accounts WHERE status IN ('none','passed') AND status_at<? AND NOT EXISTS (SELECT 1 FROM results WHERE account=accounts.id)", before);
      // Registered names of people who never played a battle here.
      this.db.run("DELETE FROM accounts WHERE status='' AND updated<? AND NOT EXISTS (SELECT 1 FROM results WHERE account=accounts.id)", before);
      this.db.run('DELETE FROM batches WHERE created<? AND NOT EXISTS (SELECT 1 FROM matches WHERE batch=batches.id)', before);
      this.db.run('DELETE FROM audit WHERE at<?', now - Math.max(days, 365) * DAY);
      this.db.run('DELETE FROM sessions WHERE expires<?', now); this.db.run('DELETE FROM invites WHERE expires<?', now);
      if (old.length) this.db.audit('system', `Deleted ${old.length} matches older than ${days} days`);
    });
    for (const id of touched) void this.score(id).catch(() => {});
    return old.length;
  }

  /** Remove a player: results, case and notes go, and their name leaves the battles that others played against them. */
  remove(id: string, by: string) {
    const a = this.db.get('SELECT * FROM accounts WHERE id=?', id), games = this.db.all('SELECT * FROM games').filter(g => toId(g.p1) === id || toId(g.p2) === id);
    if (!a && !games.length) throw new Error('No such account.');
    const alias = `${ALIAS}${randomInt(1000, 1_000_000)}`;
    this.db.tx(() => {
      this.db.run('DELETE FROM accounts WHERE id=?', id);
      for (const g of games) {
        const log = rename(g.log, id, alias), swap = (n: string | null) => n !== null && toId(n) === id ? alias : n;
        // The link and the replay's number lead back to the name.
        this.db.run('UPDATE games SET id=?, log=?, mark=?, p1=?, p2=?, winner=?, link=NULL WHERE id=?', `removed-${mark(log)}`, log, mark(log), swap(g.p1), swap(g.p2), swap(g.winner), g.id);
        for (const r of this.db.all('SELECT * FROM results WHERE match=?', g.match)) {
          const turns = JSON.parse(r.turns).map((t: any) => ({ ...t, opponent: swap(t.opponent), gameId: t.gameId === g.id ? `removed-${mark(log)}` : t.gameId }));
          this.db.run('UPDATE results SET opponent=?, turns=? WHERE match=? AND account=?', swap(r.opponent), JSON.stringify(turns), r.match, r.account);
        }
        // A check that is running still knows the name: its answer is thrown away.
        this.db.run("UPDATE matches SET key=?, state=CASE state WHEN 'checking' THEN 'waiting' ELSE state END WHERE id=?", `removed ${g.match}`, g.match);
        this.db.run('DELETE FROM links WHERE replay=?', g.id);
      }
      this.db.run('UPDATE audit SET account=NULL WHERE account=?', id);
      this.db.run("DELETE FROM deliveries WHERE json_extract(body,'$.account')=?", id);
      this.db.audit(by, 'A player\'s data was deleted');
    });
    this.db.sql.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  }
}
export { LEAST_TURNS };
