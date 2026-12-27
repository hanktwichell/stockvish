#!/usr/bin/env node
// Turns the lines of `scripts/guide-picks.mjs --compact`, as helper sessions send them, back into those of --pack, checked by hash.
//   node scripts/guide-unpack.mjs < lines > guides/results/TEAM.jsonl
import crypto from 'node:crypto';
import fs from 'node:fs';
import { expand, canonical } from '../src/guide-picks.mjs';
for (const l of fs.readFileSync(0, 'utf8').split('\n').filter(x => x.startsWith('{'))) {
	const c = JSON.parse(l), d = expand(c);
	if (crypto.createHash('sha256').update(canonical(d)).digest('hex').slice(0, 12) !== c.sha) { console.error('BAD SHA', c.team); process.exitCode = 1; } else console.log(JSON.stringify(d));
}
