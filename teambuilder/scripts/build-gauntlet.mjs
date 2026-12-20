#!/usr/bin/env node
// Writes meta/gauntlet/<id>.txt from meta/gauntlet.mjs, pulling sets from
// meta/threats.txt and meta/sets-extra.txt, and validates every team.
import fs from 'node:fs';
import path from 'node:path';
import { GAUNTLET } from '../meta/gauntlet.mjs';
import { loadSets } from '../src/analysis.mjs';
import { exportSet, validateTeam } from '../src/team.mjs';
import { toID } from '../src/dex.mjs';

const META = path.resolve(import.meta.dirname, '../meta');
const LIB = [...loadSets(path.join(META, 'sets-extra.txt')), ...loadSets(path.join(META, 'threats.txt'))];
const find = name => {
	const set = LIB.find(s => toID(s.name || s.species) === toID(name)) || LIB.find(s => toID(s.species) === toID(name));
	if (!set) throw new Error(`set ${name} not found`);
	return set;
};
fs.mkdirSync(path.join(META, 'gauntlet'), { recursive: true });
let bad = 0;
for (const g of GAUNTLET) {
	const sets = g.members.map(find);
	const problems = validateTeam(sets);
	if (problems.length) { bad++; console.log(`${g.id}: INVALID\n  ${problems.join('\n  ')}`); continue; }
	const head = [`# ${g.name}`, g.realWR != null ? `# Real tournament win rate: ${g.realWR}%${g.lists ? ` (${g.lists} lists)` : ''}${g.games ? ` (${g.games} games)` : ''} — Pikalytics, 2026-12-17` : '# Tournament winner (no WR sample)', ''];
	fs.writeFileSync(path.join(META, 'gauntlet', `${g.id}.txt`), head.join('\n') + '\n' + sets.map(s => exportSet({ ...s, name: undefined })).join('\n\n') + '\n');
	console.log(`${g.id}: ok`);
}
if (bad) process.exit(1);
