/**
 * Builds every version of our engines into web/engines/, for the bots of Play: `node scripts/build-versions.ts [id...]` (all without ids; --keep
 * for the modules that are there, --index for index.json alone).
 * The results are committed, so most people never run this. It takes Rust with the wasm32-unknown-unknown target, the whole git history, and
 * @smogon/calc 0.12.0 (`npm ci` in engine/harness, or $CALC_DIR).
 *
 * A version is its own program (the one that answers the ladder's harness), its own harness, networks and settings, all from its own commit in
 * git (ladder/versions.json) unpacked to scratch/versions/. Its sources are changed only in what WebAssembly needs (`port`), and it also says what each
 * choice is worth where its search knows (`tell`). engines-src/webstd stands in for the missing parts of std, engines-src/worker.js runs a build.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync, gzipSync } from 'node:zlib';
import { build, type Plugin } from 'esbuild';
import { dexTable } from '../engines-src/dex.ts';

const APP = path.join(import.meta.dirname, '..'), REPO = path.join(APP, '..'), SRC = path.join(APP, 'engines-src'), WORK = path.join(APP, 'scratch/versions'), OUT = path.join(APP, 'web/engines');
const CALC = process.env.CALC_DIR || path.join(REPO, 'engine/harness/node_modules/@smogon/calc');

interface Sheets { spec: string; env?: Record<string, string> }
interface Version {
  id: string; commit: string; /** Its key in versus/elo/elo.json. */ elo: string;
  /** Another version's harness, where the matches used that. */ harness?: string;
  open?: Sheets; closed?: Sheets; env?: Record<string, string>;
  /** Files its program reads, beside those `include_str!` and `include_bytes!` name. */ files?: string[];
  /** It had no program for Showdown: engines-src/tyranitar-early is one. */ early?: boolean;
  note?: string;
}
type Family = 'dragonite' | 'tyranitar' | 'salamence' | 'metagross';

// The settings are the ladder's (ladder/versions.json) and the matches' (versus/results/*/run.sh), less the memory of opponents.
const NET = '/engine/data/candidates/';
const dragonite = (version: string, commit: string, w: string, h: string, more = '', files: string[] = []): Version => {
  const spec = (sheets: string) => `eng:2000:${sheets}:pv=${/pv=8000/.test(more) ? 8000 : 2400}:w=${NET}${w}.json:h=${NET}${h}.json:pick=max${more.replace(':pv=8000', '')}`;
  return { id: `dragonite-${version}`, commit, elo: 'd' + version.replace('.', ''), closed: { spec: spec('cts') + (more.includes('pv=8000') ? ':tp' : '') }, open: { spec: spec('ots') }, files: [w, h, ...files].map(f => `engine/data/candidates/${f}.json`) };
};
const RACE = `:pv=8000:ad:style=greedy:te=5:rc=6:rh=${NET}human_policy_v14.json:mr=4/0.5/1`, REPLY = `:rp=${NET}reply_v17.json:ag=1`;
const other = (family: Family, version: string, commit: string, pv: number, v: Partial<Version> & { openEnv?: Record<string, string>; closedEnv?: Record<string, string> }): Version => ({
  id: `${family}-${version}`, commit, elo: family[0] + version.replace('.', ''), ...v,
  closed: { spec: `eng:2000:cts:pv=${pv}:ad:tp`, env: v.closedEnv }, open: { spec: `eng:2000:ots:pv=${pv}:ad`, env: v.openEnv },
});
const TRUST = { openEnv: { TYR_TRUST: '0.3/0.05/0.5/0.95' }, closedEnv: { TYR_TRUST: '0.65/0.05/0.2/0.95' } };
const sal = (set?: string, files: string[] = []) => ({ env: { SAL_NET: '/salamence/nets/salamence.bin', ...(set ? { SAL_SET: set } : {}) }, files: ['salamence/nets/salamence.bin', ...files] });
const LADDER = 'floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5';
const mg = { env: { MG_NET: '/metagross/nets/metagross.bin' }, closedEnv: { MG_SET: 'belief=1:blind=0.3', MG_BOOK: '/engine/data/teams_md.json' }, files: ['metagross/nets/metagross.bin', 'engine/data/teams_md.json'] };
const EARLY = 'Its matches were played inside our own simulator, where it saw the whole opposing team, stat points and picks included; here it goes by the likeliest guess, so it may be a little weaker. It plays only with open sheets';

const VERSIONS: Version[] = [
  { id: 'dragonite-1.0', commit: '43c08dd', elo: 'd10', closed: { spec: 'eng:800:cts' }, open: { spec: 'eng:800:ots' }, files: ['engine/data/human_policy.json', 'engine/data/vnet_weights.json'] },
  dragonite('1.1', '1f312c4', 'vnet_md_weather', 'human_policy_md'),
  dragonite('1.2', 'f732bc5', 'vnet_md_weather', 'human_policy_md', ':ad:style=greedy'),
  dragonite('1.3', 'b91ef07', 'vnet_v13', 'human_policy_v13f', ':ad:style=greedy:te=5'),
  dragonite('1.4', 'd26eae8', 'vnet_v131', 'human_policy_v131', ':ad:style=greedy:te=5'),
  dragonite('1.5', '059d7bc', 'vnet_v131', 'human_policy_v131', ':pv=8000:ad:style=greedy:te=5:t1=0.6/0.8'),
  dragonite('1.6', '14e7b1f', 'vnet_v16', 'human_policy_v16', RACE, ['human_policy_v14']),
  dragonite('1.7', '6a9105e', 'vnet_v16', 'human_policy_v16', RACE + REPLY, ['human_policy_v14', 'reply_v17']),
  dragonite('1.8', '47d7aeb', 'vnet_v16', 'human_policy_v16', RACE + REPLY, ['human_policy_v14', 'reply_v17']),
  dragonite('1.9', '1d1c9eb', 'vnet_v16', 'human_policy_v16', RACE + REPLY, ['human_policy_v14', 'reply_v17']),
  { id: 'tyranitar-1.0', commit: '3b5b5abc', elo: 't10', early: true, open: { spec: 'eng:2000:ots:pv=2400' }, note: `${EARLY}, takes some seconds for team preview whatever its time, answers at once after that, and has no win chances to tell.` },
  { id: 'tyranitar-1.1', commit: '28d4b24f', elo: 't11', early: true, open: { spec: 'eng:2000:ots:pv=2400:ad' }, note: `${EARLY}.` },
  other('tyranitar', '1.2', 'c44e8f9', 7500, { openEnv: { TYR_TRUST: '0.8/0.1/0.95' }, closedEnv: { TYR_TRUST: '0.8/0.1/0.95' } }),
  other('tyranitar', '1.3', 'f5af550', 7500, TRUST),
  other('tyranitar', '1.4', '2f1f262', 7500, TRUST),
  other('tyranitar', '1.5', 'fcac245', 7500, TRUST),
  other('tyranitar', '1.6', '71cae49', 7500, TRUST),
  other('tyranitar', '1.7', '9347bdc', 7500, TRUST),
  other('tyranitar', '1.8', 'dd98905', 7500, TRUST),
  other('tyranitar', '1.9', 'a47ea9f', 7500, TRUST),
  other('tyranitar', '1.10', 'c1970a1', 7500, { ...TRUST, harness: 'a47ea9f' }),   // as in its matches (versus/README.md)
  other('tyranitar', '1.11', '61d3694', 7500, { ...TRUST, env: { TYR_TURN: '0.95' } }),   // the ladder's setting, for people
  other('salamence', '1.0', 'c25e1e5', 8000, sal()),
  other('salamence', '1.1', '5888693', 8000, sal()),
  other('salamence', '1.2', '9752890', 8000, sal('floor=1:pfloor=1:learn=1')),
  other('salamence', '1.3', 'c281c10', 8000, sal(LADDER, ['salamence/nets/ladder.bin'])),
  other('salamence', '1.4', 'a2f1621', 8000, sal(LADDER + ':habit=ladder:wont=0.5:pgames=6:pmost=0.9', ['salamence/nets/ladder.bin', 'salamence/nets/habit.json'])),
  other('metagross', '0.1', '5950260', 8000, mg),
  other('metagross', '0.2', '7c52c5f', 8000, mg),
];

const KEEP = process.argv.includes('--keep');
const NAMES: Record<Family, string> = { dragonite: 'Dragonite', tyranitar: 'Tyranitar', salamence: 'Salamence', metagross: 'Metagross' };
const familyOf = (v: Version) => v.id.split('-')[0] as Family;
const read = (f: string) => readFileSync(f, 'utf8');
const sh = (cmd: string, args: string[], opts = {}) => execFileSync(cmd, args, { maxBuffer: 1 << 30, ...opts });

/** Replaces, or stops: a version whose sources aren't as expected must not be built as something else. */
function swap(text: string, from: string | RegExp, to: string | ((...m: string[]) => string), what: string): string {
  const next = text.replace(from as RegExp, to as string);
  if (next === text) throw new Error(`${what}: nothing to replace (${from})`);
  return next;
}
/** The place of the brace that closes the one at `at`, past Rust's strings, characters and comments. */
function closing(s: string, at: number): number {
  const skip = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|r(#*)"[\s\S]*?"\1|"(?:[^"\\]|\\[\s\S])*"|'(?:[^'\\]|\\[^u]|\\u\{\w+\})'|[{}]/y;
  for (let i = at, deep = 0; i < s.length;) {
    skip.lastIndex = i;
    const m = skip.exec(s);
    if (!m) { i++; continue; }
    if (m[0] === '{') deep++;
    if (m[0] === '}' && --deep === 0) return i;
    i += m[0].length;
  }
  throw new Error('no closing brace');
}
const sources = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? (e.name === 'bin' ? [] : sources(path.join(dir, e.name))) : e.name.endsWith('.rs') ? [path.join(dir, e.name)] : []);

/** Makes a version's sources fit for WebAssembly. Returns the data files they had inside, which versions now share. */
function port(root: string, dirs: string[]): string[] {
  const data = new Set<string>();
  for (const f of dirs.flatMap(d => sources(path.join(root, d)))) {
    let s = read(f).replace(/\bstd::(env|fs|time|thread)::/g, 'webstd::$1::').replace(/\bstd::io::stdout\b/g, 'webstd::io::stdout');
    // the crate's folder is only used to find its files
    s = s.replace(/env!\("CARGO_MANIFEST_DIR"\)/g, JSON.stringify('/' + path.relative(root, f).split('/')[0]));
    const at = (name: string) => { const p = path.relative(root, path.resolve(path.dirname(f), name)); data.add(p); return JSON.stringify(p); };
    s = s.replace(/static DEX_JSON: &str = include_str!\("([^"]+)"\);/, (_, n) => `#[allow(non_snake_case)]\nfn DEX_JSON() -> &'static str { webstd::fs::text(${at(n)}) }`).replace(/from_json\(DEX_JSON\)/g, 'from_json(DEX_JSON())');
    s = s.replace(/include_str!\("([^"]+)"\)/g, (_, n) => `webstd::fs::text(${at(n)})`).replace(/include_bytes!\("([^"]+)"\)/g, (_, n) => `webstd::fs::bytes(${at(n)})`);
    // Metagross's matrix instructions, which it only uses where the processor has them (`tile::have`)
    s = s.replace(/^use std::arch::asm;$/m, '#[cfg(target_arch = "x86_64")]\nuse std::arch::asm;\n#[cfg(not(target_arch = "x86_64"))]\nmacro_rules! asm { ($($t:tt)*) => { unreachable!() }; }');
    if (/\.mul_add\(/.test(s)) s = s.replace(/\.mul_add\(/g, '.madd(') + '\n#[allow(unused_imports)] use webstd::Madd as _;\n';
    writeFileSync(f, s);
  }
  return [...data];
}
/** The loop over standard input, as a function that is given one line at a time. What it knew stays with it. */
function step(s: string, what: string): string {
  const m = /for line in [\w:().]*\.lines\(\) \{/.exec(s);
  if (!m) throw new Error(`${what}: no loop over the input`);
  const open = m.index + m[0].length - 1, end = closing(s, open);
  return `${s.slice(0, m.index)}webstd::serve(Box::new(move |line| for line in std::iter::once(line) {${s.slice(open + 1, end)}}));${s.slice(end + 1)}`;
}
const LIST = (it: string, text: string) => `${it}.map(|(c, v)| format!("[\\"{}\\",{v:.4}]", ${text})).collect::<Vec<_>>().join(",")`;
/** Adds a line `info values [[choice, win chance]...]`: what the search made of each choice it looked at. */
const tell: Record<Family, (root: string, early?: boolean) => void> = {
  dragonite(root) {
    const f = ['serve.rs', 'bin/engine.rs'].map(x => path.join(root, 'engine/src', x)).find(x => existsSync(x) && read(x).includes('.lines()'))!;
    writeFileSync(f, swap(read(f), '    writeln!(out, "bestmove {}", b.choice_string(p.side, &pick)).ok();\n', x => `    writeln!(out, "info values [{}]", ${LIST('r.choices.iter().zip(&r.row_values).filter(|x| *x.1 >= 0.0)', 'b.choice_string(p.side, c)')}).ok();\n${x}`, f));
  },
  tyranitar(root, early) {
    if (early) {
      const f = path.join(root, 'tyranitar/src/search.rs');
      if (!existsSync(f)) return;   // 1.0 searches nothing
      writeFileSync(f, swap(read(f), '        let mix = [0, 1].map(|s| { let top', x => `        webstd::keep((value, [0, 1].map(|s| x.js[s].iter().enumerate().map(|(i, j)| (*j, if s == 0 { (0..m).map(|k| x.val[i * m + k] * p[1][k]).sum::<f32>() } else { (0..n).map(|k| x.val[k * m + i] * p[0][k]).sum::<f32>() })).collect::<Vec<(Joint, f32)>>())));\n${x}`, f));
      // what our stand-in for its match runner has to reach
      for (const [g, from, to] of [['player.rs', 'chart: Chart, watch: Watch,', 'pub chart: Chart, pub watch: Watch,'], ['foresee.rs', 'pub cap: f32, last: Vec<Guess>', 'pub cap: f32, pub last: Vec<Guess>']]) { const at = path.join(root, 'tyranitar/src', g); writeFileSync(at, swap(read(at), from, to, at)); }
      return;
    }
    // the same as its race takes a choice to be worth: against what the other side is thought to do, over all worlds
    const f = path.join(root, 'tyranitar/src/search.rs'), g = path.join(root, 'tyranitar/ladder/src/main.rs');
    writeFileSync(f, swap(read(f), '    // what the other side is thought to do, over all worlds\n', x => `    webstd::keep(list.iter().enumerate().map(|(i, j)| (*j, t.iter().map(|s| { let x = &s.nodes[0]; let m = x.js[1].len(); x.p[1 - me].iter().enumerate().map(|(k, w)| w * if me == 0 { x.val[i * m + k] } else { 1.0 - x.val[k * m + i] }).sum::<f32>() }).sum::<f32>() / t.len() as f32)).collect::<Vec<(Joint, f32)>>());\n${x}`, f));
    writeFileSync(g, swap(read(g), /Ok\(format!\("(info sims [^"]*(?:\\"[^"]*)*)", /, (_, t) => `Ok(format!("info values [{}]\\n${t}", ${LIST('webstd::kept::<Vec<(Joint, f32)>>().unwrap_or_default().into_iter().filter_map(|(j, v)| choice(&j).map(|c| (c, v)))', 'text(&c)')}, `, g));
  },
  salamence(root) { each(path.join(root, 'salamence/src/main.rs')); },
  metagross(root) { each(path.join(root, 'metagross/src/main.rs')); },
};
function each(f: string) {
  writeFileSync(f, swap(read(f), /Ok\(format!\("(info sims [^"]*(?:\\"[^"]*)*)", /, (_, t) => `Ok(format!("info values [{}]\\n${t}", ${LIST('f.mix.iter().zip(&f.each).map(|((c, _), v)| (c, v))', 'text(c)')}, `, f));
}

/** The version's program as WebAssembly, and the files it reads. */
function program(v: Version): { wasm: Buffer; data: string[] } {
  const family = familyOf(v), root = path.join(WORK, v.id), dirs = ['engine', ...(family === 'dragonite' ? [] : [family])];
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
  sh('tar', ['x', '-C', root], { input: sh('git', ['-C', REPO, 'archive', v.commit, 'engine/src', 'engine/data', 'engine/Cargo.toml', 'engine/Cargo.lock', ...dirs.slice(1)]) });
  tell[family](root, v.early);
  if (v.early) {
    const ladder = path.join(root, 'tyranitar/ladder/src'), early = path.join(SRC, 'tyranitar-early');
    mkdirSync(ladder, { recursive: true });
    copyFileSync(path.join(early, 'main.rs'), path.join(ladder, 'main.rs'));
    copyFileSync(path.join(early, `brain-${v.id.split('-')[1]}.rs`), path.join(ladder, 'brain.rs'));
    writeFileSync(path.join(ladder, 'convert.rs'), sh('git', ['-C', REPO, 'show', 'c44e8f9:tyranitar/ladder/src/convert.rs']) as unknown as Buffer);
  }
  const crates = [...dirs, ...(family === 'tyranitar' ? ['tyranitar/ladder'] : [])];
  // main.rs beside its own modules; Dragonite's is in the library from v1.9 on
  const main = path.join(root, { dragonite: 'engine/src/bin/engine.rs', tyranitar: 'tyranitar/ladder/src/main.rs', salamence: 'salamence/src/main.rs', metagross: 'metagross/src/main.rs' }[family]);
  if (family === 'dragonite') writeFileSync(main, read(main).replace(/\bstd::(env|fs|time|thread)::/g, 'webstd::$1::').replace(/\bstd::io::stdout\b/g, 'webstd::io::stdout'));
  const data = port(root, crates.map(c => c + '/src'));
  const serve = path.join(root, 'engine/src/serve.rs');
  if (existsSync(serve)) writeFileSync(serve, step(read(serve), serve).replace('fn serve(name: &str) {', 'fn serve(name: &str) {\n    let name = name.to_string();'));
  if (read(main).includes('.lines()')) writeFileSync(main, step(read(main), main));
  writeFileSync(main, read(main) + '\n#[no_mangle]\npub extern "C" fn web_start() { webstd::start(main) }\n');
  // what the program may have open (tools and tests of the crate read more)
  for (const c of dirs) { const toml = path.join(root, c, 'Cargo.toml'); writeFileSync(toml, swap(read(toml), '[dependencies]\n', `[dependencies]\nwebstd = { path = ${JSON.stringify(path.join(SRC, 'webstd'))} }\n`, toml)); }
  mkdirSync(path.join(root, 'web'));
  writeFileSync(path.join(root, 'web/Cargo.toml'), `[package]\nname = "play-engine"\nversion = "0.1.0"\nedition = "2021"\n\n[lib]\ncrate-type = ["cdylib"]\npath = ${JSON.stringify(main)}\n
[dependencies]\nserde_json = "1"\nvgc = { path = "../engine" }\nwebstd = { path = ${JSON.stringify(path.join(SRC, 'webstd'))} }\n${family === 'dragonite' ? '' : `${family} = { path = "../${family}" }\n`}
[profile.release]\nopt-level = 3\nlto = "fat"\ncodegen-units = 1\npanic = "abort"\nstrip = true\n\n[workspace]\n`);
  copyFileSync(path.join(root, 'engine/Cargo.lock'), path.join(root, 'web/Cargo.lock'));
  // the module as it was, if only the files and the harness are made anew
  const old = path.join(OUT, v.id, 'engine.wasm.gz');
  if (KEEP && existsSync(old)) return { wasm: gunzipSync(readFileSync(old)), data };
  const target = path.join(WORK, 'target');
  sh('cargo', ['build', '--release', '-q', '-j', '2', '--target', 'wasm32-unknown-unknown', '--target-dir', target], { cwd: path.join(root, 'web'), stdio: 'inherit',
    env: { ...process.env, RUSTFLAGS: `-C target-feature=+simd128,+bulk-memory -Awarnings --remap-path-prefix ${WORK}=. --remap-path-prefix ${SRC}=. --remap-path-prefix ${process.env.CARGO_HOME || path.join(process.env.HOME!, '.cargo')}=cargo` } });
  return { wasm: readFileSync(path.join(target, 'wasm32-unknown-unknown/release/play_engine.wasm')), data };
}

/** A harness of the ladder for the browser: engine/harness at a commit. */
async function harness(commit: string): Promise<Buffer> {
  const root = path.join(WORK, 'harness-' + commit);
  if (!existsSync(root)) { mkdirSync(root, { recursive: true }); sh('tar', ['x', '-C', root], { input: sh('git', ['-C', REPO, 'archive', commit, 'engine/harness']) }); }
  const dir = path.join(root, 'engine/harness');
  // @smogon/calc with the harness's own repairs, which it makes as Node loads it
  const calc = read(path.join(dir, 'lib/calc.js')), fixes = /const CALC_PATCHES = (\[[\s\S]*?\n\]);/.exec(calc);
  const patches: { at: string; add: string }[] = fixes ? new Function(`return ${fixes[1]}`)() : [];
  const plugin: Plugin = { name: 'harness', setup(b) {
    const shim = (what: string) => ({ path: what, namespace: 'shim' });
    b.onResolve({ filter: /^play:harness\// }, a => a.path.endsWith('/lib/sd.js') ? { path: path.join(SRC, 'sd.cjs') } : { path: path.join(dir, a.path.slice(13)) });
    b.onResolve({ filter: /(^|\/)lib\/sd$|^\.\/sd$/ }, () => ({ path: path.join(SRC, 'sd.cjs') }));
    b.onResolve({ filter: /(^|\/)random_sets$/ }, () => ({ path: path.join(REPO, 'engine/web/src/random_sets_shim.js') }));
    b.onResolve({ filter: /^play:dex$|engine\/web.*data\/dex\.json$/ }, () => shim('json:play/dex.json'));
    b.onResolve({ filter: /data\/[\w-]+\.json$/ }, a => shim(a.importer.endsWith('sd_shim.js') ? 'json:play/dex.json' : `json:engine/data/${path.basename(a.path)}`));
    b.onResolve({ filter: /^(fs|path|child_process|readline)$/ }, a => shim(a.path));
    b.onResolve({ filter: /^(module|crypto|worker_threads|os)$|(^|\/)lib\/replay$/ }, () => shim('empty'));
    b.onResolve({ filter: /^@smogon\/calc$/ }, () => ({ path: path.join(CALC, 'dist/index.js') }));
    b.onLoad({ filter: /.*/, namespace: 'shim' }, a => ({ resolveDir: SRC, contents: a.path.startsWith('json:') ? `module.exports = JSON.parse(require('fs').readFileSync(${JSON.stringify(a.path.slice(5))}));` : `module.exports = require('./node-shims.cjs').${a.path};` }));
    b.onLoad({ filter: /harness\/lib\/calc\.js$/ }, () => ({ contents: patches.length ? swap(swap(calc, /function patchCalc\(\) \{[\s\S]*?\n\}\n/, '', 'lib/calc.js'), 'patchCalc()', '"patched"', 'lib/calc.js') : calc }));
    b.onLoad({ filter: /mechanics[\\/]champions\.js$/ }, a => ({ contents: patches.reduce((s, p) => swap(s, p.at, () => p.add + p.at, 'champions.js'), read(a.path)) }));
  } };
  const r = await build({ entryPoints: [path.join(SRC, 'harness.cjs')], bundle: true, format: 'iife', platform: 'browser', target: 'es2022', minify: true, write: false, legalComments: 'none', plugins: [plugin], logLevel: 'warning',
    // (`require.main === module` in its files, and environment variables of its tools)
    banner: { js: '(()=>{var module={exports:{}},process={env:{},argv:[]};' }, footer: { js: '})();' }, define: { __dirname: '"/engine/harness"', __filename: '"/engine/harness/x.js"' } });
  return Buffer.from(r.outputFiles[0].contents);
}

const unpacked = new Map<string, number>();
/** Writes a file every version may share, under its content's hash. Returns its path from a build's folder. */
function share(name: string, body: Buffer | string): string {
  const b = Buffer.from(body as Buffer), f = `shared/${path.parse(name).name}-${createHash('sha256').update(b).digest('hex').slice(0, 10)}${path.extname(name)}.gz`;
  mkdirSync(path.join(OUT, 'shared'), { recursive: true });
  if (!existsSync(path.join(OUT, f))) writeFileSync(path.join(OUT, f), gzipSync(b, { level: 9 }));
  unpacked.set(f, b.length);
  return '../' + f;
}

async function make(v: Version, dex: string) {
  const family = familyOf(v), dir = path.join(OUT, v.id), show = (f: string) => sh('git', ['-C', REPO, 'show', `${v.commit}:${f}`]) as unknown as Buffer;
  const { wasm, data } = program(v);
  const book = v.closed?.spec.includes(':tp') ? ['engine/data/teams_md.json'] : [];
  const files = [...new Set([...data, ...(v.files ?? []), ...book])].sort();
  const calls = share('harness.js', await harness(v.harness ?? v.commit));
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, 'engine.wasm.gz'), gzipSync(wasm, { level: 9 }));
  const has = Object.fromEntries([...files.map(f => [f, share(path.basename(f), show(f))]), ['play/dex.json', share('showdown.json', dex)]]);
  const bytes = [`${v.id}/engine.wasm.gz`, calls.slice(3), ...(Object.values(has) as string[]).map(f => f.slice(3))].reduce((a, f) => a + statSync(path.join(OUT, f)).size, 0);
  const pageOnly = ['play/dex.json', ...(v.files?.includes('engine/data/teams_md.json') ? [] : book)];
  const name = `${NAMES[family]} v${v.id.split('-')[1]}`;
  writeFileSync(path.join(dir, 'build.json'), JSON.stringify({ id: v.id, name, commit: v.commit, bytes, wasm: 'engine.wasm.gz', scripts: [calls], files: has, pageOnly, env: v.env ?? {}, sheets: { ...(v.open && { open: v.open }), ...(v.closed && { closed: v.closed }) } }, null, 1) + '\n');
  console.log(`${v.id}: module ${(wasm.length / 1e6).toFixed(2)} MB, to download ${(bytes / 1e6).toFixed(2)} MB`);
}

/** web/engines/index.json, from what is built. */
function index() {
  const elo = JSON.parse(read(path.join(REPO, 'versus/elo/elo.json'))).engines as { key: string; elo: number | null; pm?: number }[];
  const list = VERSIONS.filter(v => existsSync(path.join(OUT, v.id, 'build.json'))).map(v => {
    const b = JSON.parse(read(path.join(OUT, v.id, 'build.json'))), e = elo.find(e => e.key === v.elo), [family, version] = v.id.split('-');
    const ms = (s?: Sheets) => { const [, move, pv] = /^eng:(\d+)(?:.*:pv=(\d+))?/.exec(s!.spec)!; return { ms: +move, previewMs: +(pv ?? 3 * +move) }; };
    return { id: v.id, name: b.name, family, version, elo: e?.elo ?? null, margin: e?.pm ?? null, bytes: b.bytes, dir: v.id, sheets: Object.keys(b.sheets), preview: true, ...ms(v.closed ?? v.open), note: [COMMON, v.early ? '' : PACE[family as Family], ALSO[v.id], v.note].filter(Boolean).join(' ') };
  });
  writeFileSync(path.join(OUT, 'index.json'), JSON.stringify(list, null, 1) + '\n');
  // shared files no build uses any more
  const used = new Set(list.flatMap(x => { const b = JSON.parse(read(path.join(OUT, x.dir, 'build.json'))); return [...b.scripts, ...Object.values(b.files) as string[]].map(f => path.basename(f)); }));
  for (const f of readdirSync(path.join(OUT, 'shared'))) if (!used.has(f)) rmSync(path.join(OUT, 'shared', f));
  const all = (d: string): number => readdirSync(d, { withFileTypes: true }).reduce((a, e) => a + (e.isDirectory() ? all(path.join(d, e.name)) : statSync(path.join(d, e.name)).size), 0);
  console.log(`web/engines: ${list.length} versions, ${(all(OUT) / 1e6).toFixed(1)} MB`);
}
const COMMON = 'Its own code, networks and settings, on one thread in your browser, without a memory of earlier games.';
/** Against the same program built for this computer, on one thread each (six decisions a version). */
const PACE: Record<Family, string> = { dragonite: 'It looks at about 70% as many positions as it would outside a browser.', tyranitar: 'It looks at 20 to 50% as many positions as it would outside a browser.',
  salamence: 'It was written for processor instructions a browser hasn’t got, and looks at about a quarter as many positions here: expect less than its rating.', metagross: 'It was written for processor instructions a browser hasn’t got, and looks at about a fifth as many positions here: expect less than its rating.' };
/** What else isn't as on the ladder. */
const ALSO: Record<string, string> = {
  'dragonite-1.1': 'On the ladder it took turns with v1.0’s settings; these are its new ones.',
  ...Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9].map(n => [`dragonite-1.${n}`, 'On the ladder it played in several styles; this is the greedy one, as in its rating matches.'])),
  'tyranitar-1.10': 'What tracks the battle for it is v1.9’s, as in its rating matches.',
  'metagross-0.2': 'Version 0.3 is this one with a memory of opponents, which isn’t used here, so it has no entry of its own.',
};

const ask = process.argv.slice(2).filter(x => x !== '--keep'), wanted = VERSIONS.filter(v => !ask.length || ask.includes(v.id));
if (ask[0] !== '--index') {
  if (!wanted.length) throw new Error(`no such version: ${ask.join(', ')}`);
  const dex = dexTable();
  for (const v of wanted) await make(v, dex);
}
mkdirSync(OUT, { recursive: true });
copyFileSync(path.join(SRC, 'worker.js'), path.join(OUT, 'worker.js'));
index();
