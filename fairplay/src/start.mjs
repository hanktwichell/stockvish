/** The one command: looks whether everything is there, installs what the detector needs the first time, starts the service. */
import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), APP = path.join(HERE, '../../app');
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) { console.error(`\n  This needs Node 22.18 or newer; you have ${process.versions.node}. Get it from https://nodejs.org (the LTS version).\n`); process.exit(1); }
if (!existsSync(path.join(APP, 'package.json'))) { console.error('\n  The folder "app" next to "fairplay" is missing. Download the whole Stockvish project, not only this folder.\n'); process.exit(1); }
if (!existsSync(path.join(APP, 'node_modules/tsx')) || !existsSync(path.join(APP, 'node_modules/pokemon-showdown/dist/sim/index.js'))) {
  console.log('\n  First start: installing the detector (about two minutes, once)…\n');
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm', r = spawnSync(npm, ['ci', '--omit=dev', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: APP, stdio: 'inherit', shell: process.platform === 'win32' });
  if (r.status !== 0) { console.error('\n  That did not work. Check the internet connection (it downloads from npm and GitHub, and needs Git), then try again.\n'); process.exit(1); }
}
const child = spawn(process.execPath, ['--disable-warning=ExperimentalWarning', '--disable-warning=UNDICI-EHPA', path.join(HERE, 'main.ts'), ...process.argv.slice(2)], { stdio: 'inherit', env: { ...(process.env.HTTPS_PROXY || process.env.https_proxy ? { NODE_USE_ENV_PROXY: '1' } : {}), ...process.env } });
for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => child.kill(s));
child.on('exit', code => process.exit(code ?? 0));
