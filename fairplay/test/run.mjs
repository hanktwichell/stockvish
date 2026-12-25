/** Runs every test file at once. `npm test -- --quick` leaves out the check with the real engine. */
import { readdirSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const dir = fileURLToPath(new URL('.', import.meta.url)), quick = process.argv.includes('--quick');
const files = readdirSync(dir).filter(f => f.endsWith('.test.ts') && !(quick && f.startsWith('real')));
const codes = await Promise.all(files.map(f => new Promise(ok => { let out = ''; const p = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', dir + f]); for (const s of [p.stdout, p.stderr]) s.on('data', d => { out += d; }); p.on('exit', c => { console.log(`${c ? 'FAILED' : 'passed'}  ${f}\n${out.trim().replace(/^/gm, '    ')}`); ok(c); }); })));
process.exit(codes.some(Boolean) ? 1 : 0);
