#!/usr/bin/env node
'use strict';
// Builds the review page into web/dist: the engine as WebAssembly (vgc.wasm), the worker (web/src/worker.js with
// tools/logs/ingest.js and harness/tracker.js bundled, Showdown's library replaced by web/src/sd_shim.js and the
// dex by a slim copy), and the page's own files.
//
//   (cd web && npm install) && node web/build.js && node web/make_sample.js
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const esbuild = require(process.env.ESBUILD || 'esbuild');

const ROOT = path.join(__dirname, '..');
const DIST = path.join(__dirname, 'dist');
fs.mkdirSync(DIST, {recursive: true});

// the slim dex: what the tracker, the ingest and the shim read
const D = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/dex.json'), 'utf8'));
const pick = (o, ks) => Object.fromEntries(ks.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
const slim = {
  species: D.species.map(s => pick(s, ['id', 'name', 'baseSpecies', 'battleOnly', 'abilities', 'baseStats'])),
  moves: D.moves.map(m => ({id: m.id, name: m.name, pp: m.pp, ...(m.noPPBoosts ? {noPPBoosts: true} : {}),
    flags: m.flags && m.flags.charge ? {charge: 1} : {}})),
  items: D.items.map(i => pick(i, ['id', 'name'])),
  abilities: D.abilities.map(a => pick(a, ['id', 'name'])),
  natures: D.natures.map(n => pick(n, ['name'])),
};
const SLIM = path.join(DIST, 'dex_slim.json');
fs.writeFileSync(SLIM, JSON.stringify(slim));

const redirect = {
  name: 'redirect',
  setup(b) {
    b.onResolve({filter: /(^|\/)lib\/sd$/}, () => ({path: path.join(__dirname, 'src/sd_shim.js')}));
    b.onResolve({filter: /(^|\/)random_sets$/}, () => ({path: path.join(__dirname, 'src/random_sets_shim.js')}));
    b.onResolve({filter: /data\/dex\.json$/}, () => ({path: SLIM}));
    b.onResolve({filter: /^\.\/infer$/}, a => ({path: a.path, namespace: 'empty'}));
    b.onResolve({filter: /(^|\/)lib\/replay$/}, a => ({path: a.path, namespace: 'empty'}));
    b.onResolve({filter: /^(fs|readline|path|child_process)$/}, a => ({path: a.path, namespace: 'empty'}));
    b.onLoad({filter: /.*/, namespace: 'empty'}, () => ({contents: 'module.exports = {};'}));
  },
};

esbuild.build({
  entryPoints: [path.join(__dirname, 'src/worker.js')],
  bundle: true, format: 'iife', platform: 'browser', target: 'es2020',
  outfile: path.join(DIST, 'worker.js'), plugins: [redirect], logLevel: 'warning',
  // the bundled CommonJS files test `require.main === module` at load: in a browser Worker `module` is otherwise
  // an undefined global, and the worker throws before it starts
  banner: {js: 'var module = {exports: {}};'},
}).then(() => {
  execFileSync('cargo', ['rustc', '--lib', '--release', '--target', 'wasm32-unknown-unknown', '--crate-type', 'cdylib',
    '--', '-C', 'debuginfo=0', '-C', 'strip=symbols'], {cwd: ROOT, stdio: 'inherit'});
  // cargo puts the cdylib in release/ on newer toolchains and in release/deps/ on older ones
  const rel = path.join(ROOT, 'target/wasm32-unknown-unknown/release');
  const wasm = [path.join(rel, 'vgc.wasm'), path.join(rel, 'deps/vgc.wasm')].filter(fs.existsSync)
    .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0];
  if (!wasm) throw new Error(`no vgc.wasm in ${rel} or its deps/`);
  fs.copyFileSync(wasm, path.join(DIST, 'vgc.wasm'));
  for (const f of ['index.html', 'app.js']) fs.copyFileSync(path.join(__dirname, f), path.join(DIST, f));
  fs.unlinkSync(SLIM);
  console.log('built', fs.readdirSync(DIST).map(f => `${f} ${fs.statSync(path.join(DIST, f)).size}`).join(', '));
});
