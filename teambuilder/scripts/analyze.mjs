#!/usr/bin/env node
// Matchup report of teams vs the meta threat library.
//   node scripts/analyze.mjs teams/*.txt [--threats meta/threats.txt]
import path from 'node:path';
import { loadSets, formatReport } from '../src/analysis.mjs';

const args = process.argv.slice(2);
const ti = args.indexOf('--threats');
const threatsFile = ti >= 0 ? args.splice(ti, 2)[1] : path.resolve(import.meta.dirname, '../meta/threats.txt');
const threats = loadSets(threatsFile);
for (const file of args) {
	const { text } = formatReport(path.basename(file, '.txt'), loadSets(file), threats);
	console.log(text + '\n');
}
