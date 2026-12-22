#!/bin/bash
# tools/diff.sh TEAMS GAMES SEED [show] [--log]: games identical to Showdown's at each fixed dice value
cd "$(dirname "$0")/.." || exit 1
t=$(mktemp -d)
for f in 0 0.5 0.999; do (target/release/trace "$1" "$2" "$3" $f 2>/dev/null | node tools/difftest.js --show "${4:-0}" $5 >"$t/$f" 2>&1) & done
wait
for f in 0 0.5 0.999; do echo -n "f=$f  "; cat "$t/$f"; done
rm -r "$t"
