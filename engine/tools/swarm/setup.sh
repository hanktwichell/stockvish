#!/bin/bash
# A machine that helps tune teams: builds the two tools and the fields of opponents, both from the repository alone. Then rank.py or tune.sh.
#   tools/swarm/setup.sh DIR
set -e
cd "$(dirname "$0")/../.."; R=$PWD; D=$(mkdir -p "$1"; cd "$1"; pwd)
export CARGO_TARGET_DIR=$D/target CARGO_PROFILE_RELEASE_LTO=off CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16 CARGO_PROFILE_RELEASE_DEBUG=0
cargo build --release --bin spreadtune --bin teameval
F=../teambuilder/meta; python3 -I - "$D/regulars.txt" $F/ladder-field/f*.txt <<'P'
import re, sys, os
out = open(sys.argv[1], 'w')
for f in sys.argv[2:]:
    t = open(f).read()
    n = os.path.basename(f)[:-4]
    body = '\n'.join(l for l in t.split('\n') if not l.startswith(('===', '#'))).strip()
    out.write(f'=== [gen9championsvgc2026regmd] {n} ===\n\n{body}\n\n')
P
# A tunes, B checks: other people's teams, and the regulars' with spreads drawn anew
python3 tools/logs/tune_field.py $D/A.txt --people 350 --half 0 --field $D/regulars.txt --seed 1
python3 tools/logs/tune_field.py $D/B.txt --people 350 --half 1 --field $D/regulars.txt --seed 2 --redraw
cp $F/ladder-field/previews.json $D/previews.json
echo ready: $D
