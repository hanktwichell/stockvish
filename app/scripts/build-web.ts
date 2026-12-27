/**
 * Static web build: bundles the engine for the browser (no Node server) into ./site, which GitHub
 * Pages serves at /app/site/. Run: npm run build:web  [-- --out <dir>] [--no-usage] [--no-minify]
 *
 *  - src/api.ts runs in a Web Worker (web-src/api-worker.ts); simulations run in a pool of Web
 *    Workers (web-src/pool-web.ts, sim-worker.ts). The page's api() calls go to it through
 *    web-src/web-api.js instead of fetch().
 *  - Showdown's simulator is bundled from its modules directly, with its data loader patched to
 *    a static table of the data files the VGC formats need (base gen9 data + their mods).
 *  - Smogon usage stats are pre-baked into site/data/usage/<format>.json (smogon.com has no CORS).
 */
import { workerOps } from '../src/engine/rust-host.ts';
import { salamenceWorker } from '../src/engine/salamence-worker.ts';
import { spreadsWorker } from '../src/engine/spreads-worker.ts';
import { build, type Plugin } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { listVgcFormats } from '../src/data/formats.ts';
import { loadUsage } from '../src/data/usage.ts';
import { loadCurated } from '../src/data/curated.ts';
import { syncGuide } from './sync-guide.ts';
import { Dex } from '../src/ps.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name: string) => args.includes(`--${name}`);
const opt = (name: string, def: string) => { const i = args.indexOf(`--${name}`); return i >= 0 ? args[i + 1] : def; };
const OUT = path.resolve(ROOT, opt('out', 'site'));
const PS_DIST = path.join(ROOT, 'node_modules/pokemon-showdown/dist');
const WEB_SRC = path.join(ROOT, 'web-src');
/** The Engine project's build isn't in git, so it stays behind when the engine's sources move on. An old one would put the site back to it. */
const DIST_WASM = path.resolve(ROOT, '../engine/web/dist/vgc.wasm');
const ENGINE_LOG = ['-C', path.join(ROOT, '../engine'), 'log', '-1'], ENGINE_SOURCES = ['src', 'data', 'web', 'Cargo.toml', 'Cargo.lock', 'harness/state.js', 'harness/tracker.js', 'harness/lib', 'tools/logs/ingest.js'];
if (!args.includes('--no-engine') && !args.includes('--engine-dist') && existsSync(DIST_WASM)) {
  // When they came to this checkout: a merge brings commits older than itself.
  let changed = 0;
  try { changed = 1000 * Number(execFileSync('git', [...ENGINE_LOG, '--first-parent', '-m', '--format=%ct', '--', ...ENGINE_SOURCES], { encoding: 'utf8' })); } catch { /* not a checkout */ }
  if (statSync(DIST_WASM).mtimeMs < changed) throw new Error('engine/web/dist is older than the engine itself. Run: node engine/web/build.js');
}

// Mods the supported formats need (a mod's parents included); everything else stays out.
const formats = listVgcFormats();
const mods = new Set<string>();
for (const f of formats) {
  let d = Dex.mod(f.mod || 'gen9');
  while (d && !d.isBase) { mods.add(d.currentMod); d = Dex.mod(d.parentMod); }
}

/** Virtual module: path Showdown would require() -> a static require of that file. */
function psDataModule(): string {
  const entries: string[] = [];
  const add = (key: string, file: string) => entries.push(`${JSON.stringify(key)}: () => require(${JSON.stringify(file)})`);
  for (const f of readdirSync(path.join(PS_DIST, 'data'))) {
    if (f.endsWith('.js')) add(`/ps/data/${f.slice(0, -3)}`, path.join(PS_DIST, 'data', f));
  }
  for (const mod of mods) {
    for (const f of readdirSync(path.join(PS_DIST, 'data/mods', mod))) {
      if (f.endsWith('.js')) add(`/ps/data/mods/${mod}/${f.slice(0, -3)}`, path.join(PS_DIST, 'data/mods', mod, f));
    }
  }
  return `const files = {\n${entries.join(',\n')}\n};
function missing(p) { const e = new Error('Cannot find module ' + p); e.code = 'MODULE_NOT_FOUND'; return e; }
function psRequire(p) { const f = files[p.replace(/\\.js$/, '')]; if (!f) throw missing(p); return f(); }
psRequire.resolve = p => { if (!files[p.replace(/\\.js$/, '')]) throw missing(p); return p; };
module.exports = psRequire;\n`;
}

function patch(file: string, text: string): string {
  const rel = path.relative(PS_DIST, file).replaceAll('\\', '/');
  const swap = (from: string | RegExp, to: string) => {
    const next = text.replace(from, to);
    if (next === text) throw new Error(`build-web: patch for ${rel} no longer applies (${from}); Showdown changed?`);
    text = next;
  };
  const prelude = 'var __psRequire = require("ps-data:");\n';
  if (rel === 'sim/dex.js') {
    swap('const dataObject = require(filePath);', 'const dataObject = __psRequire(filePath);');
    swap('require(path.resolve(DATA_DIR, "aliases"))', '__psRequire(path.resolve(DATA_DIR, "aliases"))');
    swap('fs.readdirSync(MODS_DIR)', JSON.stringify([...mods]));
    return prelude + text;
  }
  if (rel === 'sim/dex-formats.js') {
    swap('customFormats = require(`${__dirname}/../config/custom-formats`).Formats;', 'customFormats = __psRequire("/ps/config/custom-formats").Formats;');
    swap('require(`${__dirname}/../config/formats`)', 'require("../config/formats")');
    // Formats for mods left out of the bundle simply don't exist in the browser.
    swap(/if \(!this\.dex\.dexes\[format\.mod\]\) throw new Error\([^;]*\);/, 'if (!this.dex.dexes[format.mod]) continue;');
    return prelude + text;
  }
  if (rel === 'sim/dex-text.js') {
    swap('require.resolve(filePath);', '__psRequire.resolve(filePath);');
    swap('return require(filePath)[exportName];', 'return __psRequire(filePath)[exportName];');
    return prelude + text;
  }
  if (rel === 'sim/teams.js') {
    // Random-battle team generators: not used by VGC, and they are most of Showdown's data.
    swap(/require\("\.\.\/data\/mods\/gen9ssb\/random-teams"\)/, '{}');
    swap(/require\(`\.\.\/data\/random-battles\/\$\{mod\}\/teams`\)/, '{}');
    text = text.replace(/require\("\.\.\/data\/random-battles\/[\w-]+\/teams"\)/g, '{}');
    return text;
  }
  return text;
}

const webPlugin: Plugin = {
  name: 'stockvish-web',
  setup(b) {
    const redirect: [RegExp, string][] = [
      [/(^|\/)ps\.ts$/, 'ps-web.ts'],
      [/(^|\/)pool\.ts$/, 'pool-web.ts'],
      [/(^|\/)usage\.ts$/, 'usage-web.ts'],
      [/(^|\/)curated\.ts$/, 'curated-web.ts'],
      [/(^|\/)games-file\.ts$/, 'games-file-web.ts'],
    ];
    b.onResolve({ filter: /\.ts$/ }, a => {
      if (a.importer.startsWith(WEB_SRC) || a.kind === 'entry-point') return undefined;
      for (const [re, to] of redirect) if (re.test(a.path)) return { path: path.join(WEB_SRC, to) };
      return undefined;
    });
    b.onResolve({ filter: /^(node:)?path$/ }, () => ({ path: path.join(WEB_SRC, 'shims/path.js') }));
    b.onResolve({ filter: /^(node:)?util$/ }, () => ({ path: path.join(WEB_SRC, 'shims/util.js') }));
    b.onResolve({ filter: /^(node:)?(crypto|fs)$/ }, () => ({ path: path.join(WEB_SRC, 'shims/empty.js') }));
    b.onResolve({ filter: /^ps-data:$/ }, () => ({ path: 'ps-data', namespace: 'ps-data' }));
    b.onLoad({ filter: /.*/, namespace: 'ps-data' }, () => ({ contents: psDataModule(), loader: 'js', resolveDir: PS_DIST }));
    b.onLoad({ filter: /pokemon-showdown[\\/]dist[\\/]sim[\\/](dex|dex-formats|dex-text|teams)\.js$/ }, a => ({
      contents: patch(a.path, readFileSync(a.path, 'utf8')),
      loader: 'js',
    }));
  },
};

function listFiles(dir: string, rel = ''): string[] {
  return readdirSync(path.join(dir, rel), { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? listFiles(dir, path.posix.join(rel, e.name)) : [path.posix.join(rel, e.name)]);
}

/**
 * The parts of the version before stay on the site for one more: a page that's still open, or an old script in some
 * cache, asks for them by name. They come from git, so building twice changes nothing.
 */
function keepLastChunks() {
  const git = (...a: string[]) => execFileSync('git', ['-C', ROOT, ...a], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] });
  const names = (text: string) => [...text.matchAll(/[\w-]+-[A-Z0-9]{8}\.js/g)].map(m => m[0]);
  try {
    const had = git('ls-tree', '--name-only', 'HEAD', 'site/chunks/').toString().split('\n').filter(Boolean).map(f => path.basename(f)), now = new Set(readdirSync(path.join(OUT, 'chunks')));
    // What the last version itself used. If that's what this one has, whatever it kept stays.
    const used = new Set<string>(), look = (text: string) => { for (const n of names(text)) if (had.includes(n) && !used.has(n)) { used.add(n); look(git('show', `HEAD:./site/chunks/${n}`).toString()); } };
    for (const f of ['api-worker.js', 'sim-worker.js']) look(git('show', `HEAD:./site/${f}`).toString());
    const same = used.size === now.size && [...used].every(n => now.has(n));
    for (const n of same ? had : used) if (!now.has(n)) writeFileSync(path.join(OUT, 'chunks', n), git('show', `HEAD:./site/chunks/${n}`));
  } catch { /* not a checkout, or no site yet */ }
}

async function main() {
  const t0 = Date.now();
  syncGuide();
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  // The page: the same UI as the local app, plus the in-browser API shim.
  cpSync(path.join(ROOT, 'web'), OUT, { recursive: true });
  cpSync(path.join(WEB_SRC, 'web-api.js'), path.join(OUT, 'web-api.js'));
  const indexPath = path.join(OUT, 'index.html');
  const html = readFileSync(indexPath, 'utf8');
  if (!html.includes('<script src="app.js"></script>')) throw new Error('build-web: index.html has no app.js script tag');
  const brand = /<div class="brand">(.*?)<\/div>/;
  if (!brand.test(html)) throw new Error('build-web: index.html has no brand block');
  writeFileSync(indexPath, html
    .replace('<script src="app.js"></script>', '<script src="web-api.js"></script>\n  <script src="app.js"></script>')
    // On the project site the logo links back to the overview (site/ sits at /app/site/).
    .replace(brand, '<a class="brand" href="../../" title="Stockvish project home">$1</a>'));

  const result = await build({
    entryPoints: { 'api-worker': path.join(WEB_SRC, 'api-worker.ts'), 'sim-worker': path.join(WEB_SRC, 'sim-worker.ts') },
    outdir: OUT,
    bundle: true,
    splitting: true,
    format: 'esm',
    platform: 'browser',
    target: ['es2022'],
    minify: !flag('no-minify'),
    // Showdown's battle (de)serializer tells objects apart by constructor.name.
    keepNames: true,
    sourcemap: false,
    legalComments: 'none',
    chunkNames: 'chunks/[name]-[hash]',
    define: {
      __dirname: '"/ps/sim"',
      'process.env.VGC_DEBUG': 'undefined',
      'process.env.VGC_TUNE': 'undefined',
    },
    plugins: [webPlugin],
    logLevel: 'warning',
    metafile: true,
  });

  // Packages bundled into the scripts (Showdown's simulator above all) keep their own licences: their notices go along.
  const bundled = new Set(Object.keys(result.metafile!.inputs).flatMap(f => f.match(/.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0] ?? []));
  if (![...bundled].some(d => d.endsWith('/pokemon-showdown'))) throw new Error('build-web: Showdown is not among the bundled packages; the licence notices would miss it');
  writeFileSync(path.join(OUT, 'LICENSES.txt'), 'Stockvish is under the GNU AGPL, version 3: https://github.com/hanktwichell/stockvish\n'
    + 'Its scripts here include the packages below, under their own licences. The fonts and the text recognition have theirs in fonts/ and ocr/.\n'
    + [...bundled].sort().map(d => {
      const dir = path.resolve(d);
      const file = readdirSync(dir).find(f => /^licen[cs]e/i.test(f));
      if (!file) throw new Error(`build-web: ${d} has no licence file`);
      return `\n== ${path.basename(d)} ==\n\n${readFileSync(path.join(dir, file), 'utf8').trim()}\n`;
    }).join('')
    // The Rust programs' packages; the list is by hand (cargo tree --target wasm32-unknown-unknown -e normal).
    + `\n${readFileSync(path.join(WEB_SRC, 'licences-rust.txt'), 'utf8')}`);

  // The browser build has its own ps.ts, so a change to the simulator can miss it: this one did, at half the speed.
  if (!listFiles(OUT).some(f => f.endsWith('.js') && readFileSync(path.join(OUT, f), 'utf8').includes('slowFindEventHandlers'))) throw new Error('build-web: the faster event lookup (src/ps-fast.ts) is missing');

  // Usage stats, compacted (about 1 MB a regulation).
  mkdirSync(path.join(OUT, 'data/usage'), { recursive: true });
  for (const f of formats) {
    let data = null;
    if (!flag('no-usage')) {
      try { data = await loadUsage(f.id); } catch (e) { console.warn(`  usage for ${f.id} unavailable: ${(e as Error).message}`); }
    }
    writeFileSync(path.join(OUT, 'data/usage', `${f.id}.json`), JSON.stringify(data));
  }

  // The Engine project's simulator (Rust → WebAssembly), as an alternative engine for Champions
  // formats: its built worker.js + vgc.wasm from engine/web/dist (or --engine-dist <dir>).
  const engineDist = path.resolve(ROOT, opt('engine-dist', '../engine/web/dist'));
  let engineFrom = '';
  if (!flag('no-engine') && existsSync(path.join(engineDist, 'worker.js')) && existsSync(path.join(engineDist, 'vgc.wasm'))) {
    mkdirSync(path.join(OUT, 'engine'), { recursive: true });
    for (const f of ['worker.js', 'vgc.wasm']) cpSync(path.join(engineDist, f), path.join(OUT, 'engine', f));
    // The last commit to the engine's sources, which a build from here has (see above); one made elsewhere doesn't say.
    let commit = '';
    if (engineDist === path.dirname(DIST_WASM)) try { commit = execFileSync('git', [...ENGINE_LOG, '--format=%h', '--', ...ENGINE_SOURCES], { encoding: 'utf8' }).trim(); } catch { /* not a checkout */ }
    engineFrom = `${path.relative(ROOT, engineDist)}${commit ? ` @ ${commit}` : ''}`;
    // Which ops this build answers, so the page doesn't have to try one to find out (e.g. `policy`).
    const worker = readFileSync(path.join(OUT, 'engine/worker.js'), 'utf8');
    writeFileSync(path.join(OUT, 'engine/features.json'), JSON.stringify({ ops: workerOps(worker), salamence: true }));
    // Stockvish Salamence, in a copy of that worker.
    mkdirSync(path.join(OUT, 'salamence'));
    writeFileSync(path.join(OUT, 'salamence/worker.js'), spreadsWorker(salamenceWorker(worker)));
    writeFileSync(path.join(OUT, 'engine/worker.js'), spreadsWorker(worker));
    renameSync(path.join(OUT, 'salamence.wasm'), path.join(OUT, 'salamence/vgc.wasm'));
    writeFileSync(path.join(OUT, 'engine/SOURCE.txt'), `Built by the Engine project's engine/web/build.js; copied from ${engineFrom}.\nworker.js also has this app's src/engine/spreads-worker.ts around it.\n`);
  } else rmSync(path.join(OUT, 'salamence.wasm'));
  if (!engineFrom) console.warn(`  no Engine build at ${path.relative(ROOT, engineDist)}: the web app will offer only the TypeScript engine`);

  // Tournament teams from teambuilder/ (read at build time, like usage).
  mkdirSync(path.join(OUT, 'data/curated'), { recursive: true });
  for (const f of formats) writeFileSync(path.join(OUT, 'data/curated', `${f.id}.json`), JSON.stringify(await loadCurated(f.id)));

  // Offline support (web-src/sw.js): precache everything but the other regulations' usage stats, the engines and the picture reader.
  const files = listFiles(OUT).filter(f => !/^(engine|engines|salamence|ocr)\//.test(f) && (!/^data\/(usage|curated)\//.test(f) || f.endsWith(`/${formats[0].id}.json`)));
  const buildId = createHash('sha256').update(files.map(f => f + readFileSync(path.join(OUT, f)).length).join()).digest('hex').slice(0, 12);
  writeFileSync(path.join(OUT, 'sw.js'), readFileSync(path.join(WEB_SRC, 'sw.js'), 'utf8')
    .replace('__BUILD_ID__', buildId)
    .replace('__PRECACHE__', JSON.stringify(['./', ...files.filter(f => f !== 'index.html')])));

  if (OUT === path.join(ROOT, 'site')) keepLastChunks();

  const outputs = Object.entries(result.metafile!.outputs).map(([f, o]) => [path.relative(ROOT, f), o.bytes] as const);
  for (const [f, bytes] of outputs) console.log(`  ${f}  ${(bytes / 1e6).toFixed(2)} MB`);
  if (engineFrom) console.log(`  Rust engine: ${engineFrom}`);
  console.log(`  formats: ${formats.map(f => f.id).join(', ')}; mods: ${[...mods].join(', ')}`);
  console.log(`Built ${path.relative(ROOT, OUT) || '.'} in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
}

main().catch(e => { console.error(e); process.exit(1); });
