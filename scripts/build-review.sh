#!/usr/bin/env bash
# Rebuilds review/, the engine's game review page in WebAssembly, from engine/web. GitHub Pages serves this repository
# from main as it is (no build step), so the built page is committed. Run it after engine changes that touch the
# review page, the simulator or its data, and commit review/. Needs cargo with the wasm32-unknown-unknown target, and node.
#
#   scripts/build-review.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
(cd "$ROOT/engine/web" && npm install --silent --no-audit --no-fund --no-package-lock)
(cd "$ROOT/engine" && node web/build.js)
# the sample game the page opens with, when the engine has one
if [ -f "$ROOT/engine/web/sample.log" ]; then (cd "$ROOT/engine" && node web/make_sample.js); fi
rm -rf "$ROOT/review"; mkdir -p "$ROOT/review"
cp -R "$ROOT/engine/web/dist/." "$ROOT/review/"
echo "review/ rebuilt:"; ls -l "$ROOT/review" | tail -n +2
