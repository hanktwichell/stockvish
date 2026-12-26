// Builds salamence/ (Stockvish Salamence's best move) into web/salamence.wasm, which the local app and the browser build
// both load beside the Engine's worker. Needs Rust with the wasm32-unknown-unknown target. The result is committed, so
// most people never run this.
import { execFileSync } from 'node:child_process';
import { copyFileSync, cpSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const dir = path.join(import.meta.dirname, '../salamence'), from = path.join(dir, '../../salamence'), vendor = path.join(dir, 'vendor');

// A copy with what WebAssembly needs and the engine's own program doesn't: a clock and a network without the standard
// library's, and plays to value on request. Each change must still find its place, or the build stops.
rmSync(vendor, { recursive: true, force: true });
for (const f of ['Cargo.toml', 'src', 'nets/salamence.bin']) cpSync(path.join(from, f), path.join(vendor, f), { recursive: true });
rmSync(path.join(vendor, 'src/bin'), { recursive: true, force: true });
const CLOCK = ['use std::time::{Duration, Instant};', 'use std::time::Duration; use vgc::clock::Instant;'];
const CHANGES: [string, [string, string][]][] = [
  ['Cargo.toml', [['path = "../engine"', 'path = "../../../engine"']]],
  // WebAssembly has no fused multiply-add: `mul_add` there is a slow library call for every number
  ['src/big.rs', [['v.mul_add(r[j], a[u][j])', 'a[u][j] + v * r[j]'], ['c.mul_add(vs[j][q], o[q])', 'o[q] + c * vs[j][q]']]],
  ['src/preview.rs', [CLOCK as [string, string]]],
  ['src/net.rs', [['std::fs::read(path)?', 'if path == "embedded" { include_bytes!("../nets/salamence.bin").to_vec() } else { std::fs::read(path)? }']]],
  ['src/search.rs', [
    CLOCK as [string, string],
    ['    pub past: Option<&\'a Openings>,\n}', '    pub past: Option<&\'a Openings>,\n    /// Choices of ours to look at in any case.\n    pub want: Vec<Choice>,\n}'],
    ['people: None, past: None }', 'people: None, past: None, want: vec![] }'],
    ['let (mine, pm) = self.cut(mine, pm, self.p.mine);', 'let (mut mine, mut pm) = self.cut(mine, pm, self.p.mine); for c in &self.want { if all.contains(c) && !mine.contains(c) { mine.push(*c); pm.push(1e-3) } }'],
  ]],
];
for (const [file, changes] of CHANGES) {
  let text = readFileSync(path.join(vendor, file), 'utf8');
  for (const [a, b] of changes) {
    if (text.split(a).length !== 2) throw new Error(`build-salamence: ${file} has changed; "${a}" should be there once`);
    text = text.replace(a, () => b);
  }
  writeFileSync(path.join(vendor, file), text);
}

execFileSync('cargo', ['build', '--release', '--lib', '--target', 'wasm32-unknown-unknown'], { cwd: dir, stdio: 'inherit', env: { ...process.env, RUSTFLAGS: '-C target-feature=+simd128,+bulk-memory' } });
const out = path.join(import.meta.dirname, '../web/salamence.wasm');
copyFileSync(path.join(dir, 'target/wasm32-unknown-unknown/release/salamence_web.wasm'), out);
console.log(`web/salamence.wasm: ${(statSync(out).size / 1e6).toFixed(1)} MB`);
