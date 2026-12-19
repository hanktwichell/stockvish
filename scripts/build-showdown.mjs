// The Showdown simulator is installed straight from GitHub (npm releases lag behind the
// current VGC regulations), so it has to be compiled once after install.
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const require = createRequire(import.meta.url);
let dir;
try {
  dir = path.dirname(require.resolve('pokemon-showdown/package.json'));
} catch {
  console.error('[vgc-engine] pokemon-showdown is not installed; run npm install first.');
  process.exit(1);
}
if (existsSync(path.join(dir, 'dist', 'sim', 'index.js')) && !process.argv.includes('--force')) {
  console.log('[vgc-engine] Showdown simulator already built.');
} else {
  console.log('[vgc-engine] Building the Showdown simulator (one time, ~30s)...');
  execFileSync(process.execPath, ['build'], { cwd: dir, stdio: 'inherit' });
  console.log('[vgc-engine] Showdown simulator built.');
}
