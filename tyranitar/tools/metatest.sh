#!/bin/bash
# The larger metagame test of docs/METATEST.md: tools/metatest.sh WORKDIR   (about 3 hours on four cores; goes on where it
# stopped). Needs both engines built: cargo build --release here and in ../engine.
set -e
W=$(mkdir -p "$1" && cd "$1" && pwd); T=$(cd "$(dirname "$0")/.." && pwd); E=$T/../engine; X=$W/tyranitar; J=$W/teameval
cd "$E"
if [ ! -e "$W/ready" ]; then
  cp "$T/target/release/tyranitar" "$X"; cp "$E/target/release/teameval" "$J"      # a rebuild must not change a running test
  mkdir -p "$W"/{cur,old,t,out}
  cat teams/real/online-*.txt >"$W/md_real.txt"; cp teams/real/lasvegas-regional-2026-12.txt "$W/lv_all.txt"
  python3 -I "$T/tools/split.py" lv "$W/lv_all.txt" "$W"; cat "$W/md_real.txt" "$W/lv.txt" >"$W/judges.txt"
  python3 tools/blend_real.py --ladder teams/ladder/regmd-bo3.txt.gz --exclude "$W/judges.txt" --out "$W/usage_cur.json" >/dev/null
  for d in cur old; do cp "$T"/data/{dex.json,weights.txt} "$W/$d/"; done
  python3 -I "$T/tools/meta.py" --usage "$W/usage_cur.json" --out "$W/cur"; python3 -I "$T/tools/meta.py" --usage data/usage_chaos.json --out "$W/old"
  TYRANITAR_DATA=$W/cur "$X" fill "$W/md_real.txt" out="$W/md.txt"
  TYRANITAR_DATA=$W/cur "$X" field asof=2026-12-20 reg=M-D exclude="$W/judges.txt" field=400 seed=2212 out="$W/draw.txt"
  python3 -I "$T/tools/metatest.py" pick "$W"
  TYRANITAR_DATA=$W/old "$X" fill "$W/targets_raw.txt" seed=5 out="$W/start.txt"
  python3 -I "$T/tools/metatest.py" split "$W"; touch "$W/ready"
fi
[ "$2" = prep ] && exit
tune() { # team arm asof regulation [strict]
  local o=$W/out/$1.$2; [ -e "$o" ] && return
  TYRANITAR_DATA=$W/$2 "$X" optimize "$W/t/$1.txt" seconds=$((60 * 4 / PER)) threads=$PER confirm=0 seed=$((10#$1)) asof=$3 reg=$4 $5 exclude="$W/judges.txt" out=/dev/null raw="$o.tmp" >"$o.log" 2>&1 && mv "$o.tmp" "$o"; }
export PER=1; export -f tune; export W X
for t in "$W"/t/*.txt; do i=$(basename "$t" .txt); echo "$i cur 2026-12-20 M-D"; echo "$i old 2026-12-03 M-C strict=1"; done | xargs -P $((4 / PER)) -L 1 bash -c 'tune "$@"' _
for a in cur old; do for t in "$W"/t/*.txt; do cat "$W/out/$(basename "$t" .txt).$a"; echo; done >"$W/arm_$a.txt"; done
cp "$W/start.txt" "$W/arm_start.txt"
for f in md lv; do for a in cur old start; do [ -e "$W/$a.$f" ] || { "$J" "$W/arm_$a.txt" "$W/$f.txt" games=10000 seed=31 player=human >"$W/$a.$f.tmp"; mv "$W/$a.$f.tmp" "$W/$a.$f"; }; done; done
python3 -I "$T/tools/metatest.py" report "$W" | tee "$W/report.txt"
