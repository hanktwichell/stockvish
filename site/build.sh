#!/usr/bin/env bash
# Assembles the GitHub Pages site into _site/ (or $1):
#   /          site/index.html, the overview (icons from app/web/img)
#   /teams/    teambuilder/site/index.html, the team ratings (committed by Stockvish Teams after each tournament run)
#   /review/   engine/web/dist, the engine's game review in WebAssembly (built here: needs cargo with the
#              wasm32-unknown-unknown target, and node)
# Each project owns its own page; this script only gathers them. Run from the repository root.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="${1:-$ROOT/_site}"
rm -rf "$OUT"; mkdir -p "$OUT/img" "$OUT/teams" "$OUT/review"

cp "$ROOT/site/index.html" "$OUT/"
for f in dracovish.png icon-32.png icon-180.png icon-512.png; do cp "$ROOT/app/web/img/$f" "$OUT/img/"; done

cp "$ROOT/teambuilder/site/index.html" "$OUT/teams/index.html"

if [ "${SKIP_REVIEW:-0}" != 1 ]; then
  (cd "$ROOT/engine/web" && npm ci --silent --no-audit --no-fund 2>/dev/null || npm install --silent --no-audit --no-fund)
  # build the WASM first and put it where engine/web/build.js copies it from (deps/), whatever the cargo version
  (cd "$ROOT/engine" && cargo rustc --lib --release --target wasm32-unknown-unknown --crate-type cdylib -- -C debuginfo=0 -C strip=symbols)
  W="$ROOT/engine/target/wasm32-unknown-unknown/release"
  if [ ! -f "$W/deps/vgc.wasm" ] && [ -f "$W/vgc.wasm" ]; then mkdir -p "$W/deps"; cp "$W/vgc.wasm" "$W/deps/vgc.wasm"; fi
  (cd "$ROOT/engine" && node web/build.js)
  # the sample game the page opens with, when the engine has one
  if [ -f "$ROOT/engine/web/sample.log" ]; then (cd "$ROOT/engine" && node web/make_sample.js); fi
  cp -R "$ROOT/engine/web/dist/." "$OUT/review/"
fi

touch "$OUT/.nojekyll"
echo "site built in $OUT:"; (cd "$OUT" && find . -type f | sort | sed 's/^\.\//  /')
