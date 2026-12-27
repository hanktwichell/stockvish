// Builds salamence/ (Stockvish Salamence's best move) into web/salamence.wasm, which the local app and the browser build
// both load beside the Engine's worker. Needs Rust with the wasm32-unknown-unknown target. The result is committed, so
// most people never run this.
import { execFileSync } from 'node:child_process';
import { copyFileSync, statSync } from 'node:fs';
import path from 'node:path';
const dir = path.join(import.meta.dirname, '../salamence');

execFileSync('cargo', ['build', '--release', '--lib', '--target', 'wasm32-unknown-unknown'], { cwd: dir, stdio: 'inherit', env: { ...process.env, RUSTFLAGS: '-C target-feature=+simd128,+bulk-memory' } });
const out = path.join(import.meta.dirname, '../web/salamence.wasm');
copyFileSync(path.join(dir, 'target/wasm32-unknown-unknown/release/salamence_web.wasm'), out);
console.log(`web/salamence.wasm: ${(statSync(out).size / 1e6).toFixed(1)} MB`);
