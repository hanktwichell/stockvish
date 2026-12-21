// Builds the native engine (sidecar/) into build/bin/<arch>/, where the app and the installers take it from.
//
//   node scripts/build-engine.mjs [x64] [arm64]     default: this computer's
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const DESKTOP = path.resolve(import.meta.dirname, '..');
const TRIPLES = {
  darwin: { arm64: 'aarch64-apple-darwin', x64: 'x86_64-apple-darwin' },
  win32: { arm64: 'aarch64-pc-windows-msvc', x64: 'x86_64-pc-windows-msvc' },
  linux: { arm64: 'aarch64-unknown-linux-gnu', x64: 'x86_64-unknown-linux-gnu' },
};
const exe = process.platform === 'win32' ? 'stockvish-engine.exe' : 'stockvish-engine';
const wanted = process.argv.slice(2);
for (const arch of wanted.length ? wanted : [process.arch]) {
  const triple = TRIPLES[process.platform]?.[arch];
  if (!triple) throw new Error(`No engine target for ${process.platform} ${arch}`);
  execFileSync('cargo', ['build', '--release', '--target', triple], { cwd: path.join(DESKTOP, 'sidecar'), stdio: 'inherit' });
  const out = path.join(DESKTOP, 'build', 'bin', arch);
  mkdirSync(out, { recursive: true });
  copyFileSync(path.join(DESKTOP, 'sidecar', 'target', triple, 'release', exe), path.join(out, exe));
  console.log(`native engine ready: build/bin/${arch}/${exe}`);
}
