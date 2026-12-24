// Our own accounts must not meet on the ladder. Showdown pairs any two players in the queue whose connections come from different
// addresses, and ours can: on Dec 23, 2026, Stockvishy and Stockvish Bot met 10 times in 13 minutes. Two of ours may search at the
// same time only while their ratings are too far apart for Showdown to pair them: it allows a gap of 100, plus 1 for every 0.3 s the
// longer of the two has waited, up to 300, then 1 for every 3 s (matchmakingOK in its server/ladders.ts). Otherwise they take turns.
// Each account that is searching has a file FILE.on-NAME ({since, rating}, touched every second); FILE.want-NAME: waiting for its turn.
const fs = require('fs'), path = require('path');
const MARGIN = 40;   // rating points to spare: a result Showdown has counted and we haven't seen yet
/** The widest rating gap Showdown pairs once the longer search has waited `ms`. */
const range = ms => { let r = 100 + ms / 300; if (r > 300) r = 300 + (r - 300) / 10; return Math.min(r, 600); };
class Turns {
  constructor(file, name, {stale = 45000, fresh = 4000, ahead = 15000} = {}) {
    Object.assign(this, {file, name, stale, fresh, ahead, dir: path.dirname(file), base: path.basename(file), since: 0, rating: null});
    this.on = `${file}.on-${name}`; this.want = `${file}.want-${name}`; this.known = `${file}.rating-${name}`;
    try { this.rating = +fs.readFileSync(this.known, 'utf8') || null; } catch {}
  }
  rated(r) { if (!(r > 0)) return; this.rating = r; try { fs.writeFileSync(this.known, String(r)); } catch {} }
  files(kind, maxAge) {
    const pre = `${this.base}.${kind}-`, out = [];
    let l = []; try { l = fs.readdirSync(this.dir); } catch {}
    for (const f of l) { if (!f.startsWith(pre) || f === pre + this.name) continue; try { const p = path.join(this.dir, f); if (Date.now() - fs.statSync(p).mtimeMs < maxAge) out.push(p); } catch {} }
    return out;
  }
  /** Our other accounts that are searching now. A file that can't be read counts as one we know nothing about. */
  others() { return this.files('on', this.stale).map(p => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return {since: 0, rating: null}; } }); }
  /** Whether another account is waiting for its turn. */
  wanted() { return this.files('want', this.fresh).length > 0; }
  /** Whether Showdown can't pair us with x for the next `ahead` ms. */
  apart(x, mine, ahead) { return !!(x.rating && mine.rating) && Math.abs(x.rating - mine.rating) > range(Date.now() - Math.min(x.since, mine.since) + ahead) + MARGIN; }
  // `ahead`: how long a search should be able to run. An account far above the field needs a long one, or it reaches nobody.
  /** Tries to start searching: true when we may. Call again about every second while waiting. */
  take() {
    const lock = `${this.file}.lock`;
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 5000) fs.unlinkSync(lock); } catch {}
    try { fs.writeFileSync(lock, this.name, {flag: 'wx'}); } catch { return false; }   // one at a time decides
    try {
      const mine = {since: Date.now(), rating: this.rating}, near = this.others().filter(x => !this.apart(x, mine, this.ahead));
      if (near.length || (this.last && Date.now() - this.last < 3 * this.fresh && this.wanted())) { fs.writeFileSync(this.want, ''); return false; }   // or we searched last: the one waiting goes first
      this.mine = mine; fs.writeFileSync(this.on, JSON.stringify(mine)); try { fs.unlinkSync(this.want); } catch {}
      return true;
    } finally { try { fs.unlinkSync(lock); } catch {} }
  }
  /** While searching, every second: false when we have to stop, because one that started before us could now be paired with us. */
  keep() {
    if (!this.mine) return true;
    const t = new Date(); try { fs.utimesSync(this.on, t, t); } catch { try { fs.writeFileSync(this.on, JSON.stringify(this.mine)); } catch {} }
    return !this.others().some(x => x.since <= this.mine.since && !this.apart(x, this.mine, 5000));
  }
  /** Our search may still be open on the server while we are away (the account is online from another process): the others keep off for `ms` more. */
  hold(ms) { const t = new Date(Date.now() + Math.max(0, ms - this.stale)); if (this.mine) try { fs.utimesSync(this.on, t, t); } catch {} }
  drop() { if (this.mine) { this.last = Date.now(); this.mine = null; } for (const f of [this.on, this.want]) try { fs.unlinkSync(f); } catch {} }
}
module.exports = {Turns, range};
