'use strict';
// clock.js: did this machine stand still between two moments? Asks the record of clock.py, which runs beside the match and knows no score.
// A game during which the machine stood still is VOID by this record alone, whoever won, and is played again from the state before it. No game is void for any other reason.
const fs = require('fs'); const LIMIT = exports.LIMIT = 1000;   // ms between two looks that should be 200 ms apart
/** The gaps over LIMIT that touch the time from t0 to t1. Waits until clock.py has looked once after t1; fails if it doesn't run or started later than t0. */
exports.stood = async (file, t0, t1) => {
  for (let i = 0; ; i++) {
    let now = null; try { now = JSON.parse(fs.readFileSync(file + '.now', 'utf8')); } catch {}
    if (now && now.start <= t0 && now.last > t1) break;
    if (i >= 50) throw new Error(`clock.py doesn't watch: ${JSON.stringify(now)}, asked from ${t0} to ${t1}`);
    await new Promise(r => setTimeout(r, 100));
  }
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)).filter(x => x.gap > LIMIT && Math.min(x.from, x.to) <= t1 && Math.max(x.from, x.to) >= t0);
};
