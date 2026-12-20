#!/bin/sh
# Differential test: N games at each fixed RNG value against Showdown. tools/difftest.sh [GAMES] [SEED] [F...]
cd "$(dirname "$0")/.." || exit 1
N=${1:-200}; SEED=${2:-1}; shift 2 2>/dev/null
FS=${*:-"0 0.5 0.999"}
OUT=${DIFF_OUT:-/tmp/vgc-difftest}; mkdir -p "$OUT"
cargo build --release -q --bin difftrace || exit 1
for f in $FS; do
  ./target/release/difftrace teams/sample/generated.txt "$N" "$SEED" "$f" > "$OUT/trace_$f.jsonl"
  node tools/difftest.js --max 400 < "$OUT/trace_$f.jsonl" > "$OUT/report_$f.txt" 2>&1
  echo "f=$f: $(grep 'games identical' "$OUT/report_$f.txt")"
  sed -n '/games identical/,$p' "$OUT/report_$f.txt" | tail -n +2 | head -8
done
