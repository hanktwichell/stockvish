/** Tells other programs that an account came up for review, or that a case was closed. Signed, and tried again when it fails. */
import { createHmac } from 'node:crypto';
import type { Db } from './db.ts';
import type { Service } from './service.ts';

export const sign = (secret: string, at: number, body: string) => `t=${at},v1=${createHmac('sha256', secret).update(`${at}.${body}`).digest('hex')}`;
/** After 1 minute, 5, 25, 2 hours, 10 hours. */
const WAITS = [1, 5, 25, 125, 625].map(m => m * 60_000);

export class Webhooks {
  private readonly db: Db; private timer: NodeJS.Timeout; private busy = false;
  constructor(db: Db, service: Service) {
    this.db = db;
    service.on('case', (id: string) => this.send('account.to_review', id));
    service.on('closed', (id: string) => this.send('case.closed', id));
    this.timer = setInterval(() => void this.pump(), 2000);
  }
  stop() { clearInterval(this.timer); }
  /** Little on purpose: whoever is told can look the rest up with a key that may read. */
  send(type: string, account: string, only?: number) {
    const a = this.db.get('SELECT * FROM accounts WHERE id=?', account), at = new Date().toISOString();
    const body = JSON.stringify({ type, at, account, ...(a ? { score: Math.round(a.corrected * 100) / 100, one_in: Math.round(a.one_in), matches: a.matches, status: a.status } : {}),
      note: 'A reason for a person to look, not a finding. Honest players score this high too. Do not act on it automatically.' });
    for (const w of this.db.all('SELECT id FROM webhooks')) if (!only || w.id === only) this.db.run('INSERT INTO deliveries (webhook,body,next) VALUES (?,?,?)', w.id, body, Date.now());
  }
  async pump() {
    if (this.busy) return;
    this.busy = true;
    try {
      for (const d of this.db.all('SELECT d.*, w.url, w.secret FROM deliveries d JOIN webhooks w ON w.id=d.webhook WHERE d.next<=? ORDER BY d.id LIMIT 20', Date.now())) {
        const at = Math.floor(Date.now() / 1000);
        let said: string, ok = false;
        try {
          const r = await fetch(d.url, { method: 'POST', body: d.body, redirect: 'manual', signal: AbortSignal.timeout(10_000), headers: { 'content-type': 'application/json', 'user-agent': 'stockvish-fairplay', 'stockvish-signature': sign(d.secret, at, d.body) } });
          ok = r.ok; said = ok ? 'delivered' : `the other side answered ${r.status}`; void r.body?.cancel();
        } catch (e: any) { said = `could not reach it: ${e.cause?.code || e.message}`; }
        this.db.run('UPDATE webhooks SET last=? WHERE id=?', `${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC: ${said}`.slice(0, 200), d.webhook);
        if (ok || d.tries >= WAITS.length) this.db.run('DELETE FROM deliveries WHERE id=?', d.id); else this.db.run('UPDATE deliveries SET tries=tries+1, next=? WHERE id=?', Date.now() + WAITS[d.tries], d.id);
      }
    } finally { this.busy = false; }
  }
}
