#!/bin/bash
# reads.sh DIR REC OUT: what our first guess was at every preview and move recorded by engine.sh. DIR: the g3p build; REC: the recordings; OUT: folder for the results (one .jsonl a recording; done ones are skipped). R8 as in engine.sh. Then: reads.py [--who FILE] OUT/*.jsonl
# It asks a second program, g3 with reads.patch, the same questions with the same time and settings. The patch only prints. The dice are new, so a close first guess may differ now and then from the one of the game itself.
# Never beside a live game: it takes a core for as long as our side thought in the games. J: how many at once (default 1).
set -e; H=$(cd "$(dirname "$0")" && pwd); D=$(cd "$1" && pwd); REC=$2; OUT=$3; B=$OUT/build; mkdir -p "$OUT"
if [ ! -x "$B/salamence/target/release/salamence-engine" ]; then
  mkdir -p "$B"; (cd "$D" && tar cf - --exclude=node_modules --exclude=target engine/Cargo.toml engine/Cargo.lock engine/src engine/data engine/examples engine/tests engine/bench salamence/Cargo.toml salamence/Cargo.lock salamence/src salamence/nets) | tar xf - -C "$B"
  patch -s -d "$B" -p1 < "$H/reads.patch"
  RUSTFLAGS="-C target-cpu=x86-64-v3" CARGO_TARGET_DIR="$B/salamence/target" cargo build -q --release --manifest-path "$B/salamence/Cargo.toml" --bin salamence-engine
fi
export B H OUT REC= ENGINE=$B/salamence/target/release/salamence-engine
ls "$2"/*.txt | xargs -P "${J:-1}" -I{} bash -c 'o=$OUT/$(basename "$1" .txt).jsonl; [ -s "$o" ] || { bash "$H/engine.sh" < "$1" 2> "$o.err" | grep "^{\"" > "$o.part"; mv "$o.part" "$o"; }' _ {}
