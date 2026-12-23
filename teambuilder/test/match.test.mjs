// The model of real matches (scripts/match_model.py, Python with numpy) and the teams built from it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import * as F from '../src/forge.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

test('match model: finds planted strengths, skill and matchups', t => {
	if (spawnSync('python3', ['-c', 'import numpy']).status !== 0) return t.skip('needs python3 with numpy');
	const r = spawnSync('python3', ['-B', path.join(ROOT, 'test/match_model_test.py')], { encoding: 'utf8' });
	assert.equal(r.status, 0, r.stderr);
});

test('match teams: every file is a legal team', () => {
	const dir = path.join(ROOT, 'meta/match-teams'), files = fs.readdirSync(dir).filter(f => f.endsWith('.txt'));
	assert.ok(files.length > 0);
	for (const f of files) assert.deepEqual(F.legal(F.parseTeam(fs.readFileSync(path.join(dir, f), 'utf8'))), [], f);
});
