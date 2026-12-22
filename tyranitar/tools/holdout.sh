#!/bin/bash
# The held-out tests of docs/RESULTS.md: tools/holdout.sh WORKDIR [prep]   (about 90 minutes on four cores; prep stops
# after the data and splits). Needs both engines built: cargo build --release here and in ../engine.
#   A  20 Las Vegas teams tuned on what was known before Las Vegas, against 29 other teams that were there
#   B  18 Reg M-D teams tuned for the current metagame, against 35 other M-D teams
#   C  B's teams tuned for the metagame just before Reg M-D, against the same 35
set -e
W=$(mkdir -p "$1" && cd "$1" && pwd); T=$(cd "$(dirname "$0")/.." && pwd); E=$T/../engine; X=$T/target/release/tyranitar; J=$E/target/release/teameval
STAGE=$2; cd "$E"
cat teams/real/online-*.txt >"$W/md_real.txt"; cp teams/real/lasvegas-regional-2026-12.txt "$W/lv_all.txt"
python3 -I "$T/tools/split.py" lv "$W/lv_all.txt" "$W"
# spreads and priors without the teams of each test
prior() { mkdir -p "$W/data_$1"
  python3 tools/blend_real.py --ladder teams/ladder/regmd-bo3.txt.gz --exclude "$W/$2" --out "$W/usage_$1.json" >/dev/null
  python3 -I "$T/tools/meta.py" --usage "$W/usage_$1.json" --out "$W/data_$1"; }
prior lv lv.txt; prior md md_real.txt
TYRANITAR_DATA=$W/data_md "$X" fill "$W/md_real.txt" out="$W/md_filled.txt"
python3 -I "$T/tools/split.py" md "$W/md_filled.txt" "$W"
if [ "$STAGE" = prep ]; then exit; fi
judge() { "$J" "$W/$1.txt" "$W/$2.txt" games=6000 seed=11 player=human >"$W/$1.human"; "$J" "$W/$1.txt" "$W/$2.txt" games=400 seed=21 player=quick >"$W/$1.quick"; }
run() { # name data targets field exclude asof regulation
  export TYRANITAR_DATA=$W/data_$2
  "$X" field asof=$6 reg=$7 exclude="$W/$5" field=150 out="$W/$1_meta.txt"
  python3 -I "$T/tools/baselines.py" "$W/$3.txt" "$W/$1_meta.txt" "$W/$1_popular.txt" "$W/$1_spreadopt.txt"
  "$X" optimize "$W/$3.txt" seconds=60 asof=$6 reg=$7 exclude="$W/$5" out="$W/$1_tuned.txt" raw="$W/$1_raw.txt" >"$W/$1.log" 2>&1
  judge "$3" "$4"; for v in popular spreadopt tuned raw; do judge "$1_$v" "$4"; done
  for p in human quick; do for v in popular spreadopt tuned raw; do echo -n "$1 $p: "; python3 -I "$T/tools/compare.py" "$W/$3.$p" "$W/$1_$v.$p" | head -1; done; done
}
run A lv a_targets a_field lv.txt 2026-12-05 M-C
run B md b_targets b_field md_filled.txt 2026-12-20 M-D
run C md b_targets b_field md_filled.txt 2026-12-03 M-C
