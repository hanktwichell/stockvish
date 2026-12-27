import test from 'node:test';
import assert from 'node:assert/strict';
import { allPicks, canon, compact, expand, canonical, openings, bestOpenings } from '../src/guide-picks.mjs';

const pack = () => { let x = 7; const rnd = n => (x = (x * 48271) % 2147483647) % n; const first = {}; for (const o of ['a', 'b']) first[o] = Object.fromEntries(allPicks().map(p => [canon(p), [rnd(4), 3]])); return { team: 't', first, confirm: { a: { '0-1-2-3': [16, 16], auto: [8, 16] } } }; };
test('a pack survives the compact form', () => { const p = pack(); assert.equal(canonical(expand(JSON.parse(JSON.stringify(compact(p))))), canonical(p)); });
test('openings: fresh games decide, and confirmed openings come before untested ones', () => {
	const O = openings(pack()), b = bestOpenings(O.a, 4);
	assert.equal(b.length, 1); assert.equal(b[0].pick, '0-1-2-3'); assert.ok(b[0].win > 80 && b[0].margin < 10);
	assert.equal(bestOpenings(O.b, 4).length, 90);
});
