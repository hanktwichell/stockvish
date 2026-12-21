// Builds build/payload/: everything the packaged app runs that isn't Electron code. It is generated from the other
// projects' folders on every build and never edited or committed, so the UI and server are always app/'s own.
//
//   node scripts/stage.mjs [--link]     --link: point at app/node_modules instead of copying a pruned one (development)
//
//   payload/app/            app/ with src/*.ts compiled to .js (no tsx at run time), web/, and pokemon-showdown pruned
//   payload/teambuilder/    the tournament teams app/ reads from ../teambuilder
//   payload/engine-wasm/    the WebAssembly engine (fallback)
//   payload/engine-bridge/  src/engine/bridge-worker.js, which app/ loads in the WebAssembly worker's place
//   payload/usage/          usage stats for a first run without a network
//
// The native engine is built apart, one per processor: scripts/build-engine.mjs.
import { transformSync } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';

const DESKTOP = path.resolve(import.meta.dirname, '..');
const REPO = path.resolve(DESKTOP, '..');
const APP = path.join(REPO, 'app');
const OUT = path.join(DESKTOP, 'build', 'payload');
const LINK = process.argv.includes('--link');

if (!existsSync(path.join(APP, 'node_modules', 'pokemon-showdown', 'dist', 'sim', 'index.js'))) {
  console.error('app/ is not installed yet: run  npm install  in app/ first.');
  process.exit(1);
}
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

// ---- app/
const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
for (const file of walk(path.join(APP, 'src'))) {
  const to = path.join(OUT, 'app', path.relative(APP, file));
  mkdirSync(path.dirname(to), { recursive: true });
  if (!file.endsWith('.ts')) { cpSync(file, to); continue; }
  const { code } = transformSync(readFileSync(file, 'utf8'), { loader: 'ts', format: 'esm', target: 'node22', sourcefile: path.basename(file) });
  // './x.ts' in imports and in new URL('./worker.ts', import.meta.url)
  writeFileSync(to.replace(/\.ts$/, '.js'), code.replace(/(["'])(\.{1,2}\/[^"'\n]+)\.ts\1/g, '$1$2.js$1'));
}
cpSync(path.join(APP, 'web'), path.join(OUT, 'app', 'web'), { recursive: true });
cpSync(path.join(APP, 'scripts', 'rust-host.cjs'), path.join(OUT, 'app', 'scripts', 'rust-host.cjs'));
const appPkg = JSON.parse(readFileSync(path.join(APP, 'package.json'), 'utf8'));
writeFileSync(path.join(OUT, 'app', 'package.json'), JSON.stringify({ name: appPkg.name, version: appPkg.version, type: appPkg.type }, null, 2));

const modules = path.join(OUT, 'app', 'node_modules');
if (LINK) symlinkSync(path.join(APP, 'node_modules'), modules, 'junction');
else copyShowdown();

/** pokemon-showdown and the packages it needs at run time, without source maps, sources and other games' data. */
function copyShowdown() {
  const root = path.join(APP, 'node_modules', 'pokemon-showdown');
  const require = createRequire(path.join(root, 'package.json'));
  const { Dex } = require('pokemon-showdown');
  const keepMods = new Set(['gen9']);
  for (const f of Dex.formats.all()) {
    if (!/VGC 20(2[4-9]|[3-9]\d)/.test(f.name)) continue; // the regulations app/ offers (src/data/formats.ts)
    for (let m = f.mod; m && !keepMods.has(m); m = Dex.mod(m).parentMod) keepMods.add(m);
  }
  const dist = path.join(root, 'dist');
  const dropped = rel => rel.endsWith('.map') || /^(server|tools|translations)(\/|$)/.test(rel) || /^data\/random-battles(\/|$)/.test(rel) ||
    (/^data\/mods\/[^/]+/.test(rel) && !keepMods.has(rel.split('/')[2]));
  cpSync(dist, path.join(modules, 'pokemon-showdown', 'dist'), {
    recursive: true, filter: src => !dropped(path.relative(dist, src).split(path.sep).join('/')),
  });
  for (const f of ['package.json', 'LICENSE']) cpSync(path.join(root, f), path.join(modules, 'pokemon-showdown', f));
  // Showdown's format list names every mod, and only checks that its folder is there.
  // (A file in each: electron-builder leaves out empty folders.)
  for (const m of readdirSync(path.join(dist, 'data', 'mods'))) {
    if (keepMods.has(m)) continue;
    const dir = path.join(modules, 'pokemon-showdown', 'dist', 'data', 'mods', m);
    mkdirSync(dir, { recursive: true });
    writeFileSync(path.join(dir, 'left-out'), '');
  }
  // The packages the simulator loads. Its database clients (one of them a native module) are for the server only.
  const need = new Set(Object.keys(require.cache).map(f => path.relative(path.join(APP, 'node_modules'), f).split(path.sep))
    .map(p => p[0].startsWith('@') ? `${p[0]}/${p[1]}` : p[0]).filter(p => p !== 'pokemon-showdown' && !p.startsWith('..')));
  for (const pkg of need) cpSync(path.join(APP, 'node_modules', pkg), path.join(modules, pkg), { recursive: true });
  console.log(`  showdown: mods ${[...keepMods].join(', ')}; packages ${[...need].join(', ') || 'none'}`);
}

// ---- teambuilder/ (read-only data for the Team Finder's tournament teams)
for (const p of ['teams', 'docs/TEAMS.md', 'meta/events']) {
  const from = path.join(REPO, 'teambuilder', p);
  if (existsSync(from)) cpSync(from, path.join(OUT, 'teambuilder', p), { recursive: true });
}

// ---- engines
const fresh = path.join(REPO, 'engine', 'web', 'dist');
const wasm = existsSync(path.join(fresh, 'vgc.wasm')) ? fresh : path.join(APP, 'site', 'engine');
for (const f of ['worker.js', 'vgc.wasm']) cpSync(path.join(wasm, f), path.join(OUT, 'engine-wasm', f));
cpSync(path.join(DESKTOP, 'src', 'engine', 'bridge-worker.js'), path.join(OUT, 'engine-bridge', 'worker.js'));

// ---- offline start
cpSync(path.join(APP, 'site', 'data', 'usage'), path.join(OUT, 'usage'), { recursive: true });
cpSync(path.join(DESKTOP, 'src', 'server'), path.join(OUT, 'server'), { recursive: true });

let commit = '';
try { commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], { cwd: REPO, encoding: 'utf8' }).trim(); } catch { /* not a checkout */ }
writeFileSync(path.join(OUT, 'payload.json'), JSON.stringify({ commit, wasm: path.relative(REPO, wasm).split(path.sep).join('/') }));
const size = dir => readdirSync(dir, { withFileTypes: true }).reduce((n, e) => n + (e.isDirectory() ? size(path.join(dir, e.name)) : statSync(path.join(dir, e.name)).size), 0);
console.log(`payload ready: build/payload (${Math.round(size(OUT) / 1e6)} MB${LINK ? ' + linked node_modules' : ''}, commit ${commit})`);
