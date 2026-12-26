/** One match of the demo, checked with the real detector and engine: takes half a minute. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Checker } from '../src/checkers.ts';
import { demoData } from '../src/demo.ts';

const cache = mkdtempSync(path.join(tmpdir(), 'fairplay-test-')), c = new Checker(cache);
try {
  const hello = await c.ask('hello'); assert.ok(hello.study.people.count > 100); assert.deepEqual(hello.formats.length, 2, 'only what was measured');
  const [m] = demoData().matches.toSorted((a: any, b: any) => a.report.people[0].decisions - b.report.people[0].decisions), [g] = m.games;
  const r = await c.ask('read', g); assert.equal(r.why, ''); assert.equal(r.best, 3);
  assert.match((await c.ask('read', { ...g, log: g.log.replace(/^\|showteam.*$/gm, '') })).why, /closed team sheets/);
  assert.match((await c.ask('read', { log: g.log.replace(/Reg M-D/g, 'Reg M-B'), format: 'gen9championsvgc2026regmbbo3' })).why, /never measured/);
  assert.match((await c.ask('read', { log: g.log, format: 'gen9ou' })).why, /never measured/);
  assert.equal((await c.ask('view', { ...g, turn: 1 })).sides[0].mons.filter((x: any) => x.slot !== null).length, 2); await assert.rejects(c.ask('view', { ...g, turn: 999 }), /not in the battle/);
  let told = 0; const t0 = Date.now(), report = await c.ask('check', { games: m.games }, () => { told++; });
  assert.equal(report.people.length, 2); assert.ok(told > 5);
  for (const p of report.people) { const was = m.report.people.find((x: any) => x.name === p.name); assert.ok(Math.abs(p.decisions - was.decisions) <= 3, 'about the turns it judged before'); assert.ok(Number.isFinite(p.excess) && p.variance > 0); assert.equal(p.turns.length, p.decisions); }
  console.log(`The real check of ${m.games.length} games took ${Math.round((Date.now() - t0) / 1000)} s.`);
} finally { c.stop(); rmSync(cache, { recursive: true, force: true }); }
