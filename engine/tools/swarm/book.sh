#!/bin/bash
# tools/swarm/book.sh DIR TEAMS 'NAME' LISTS...: a preview book for the team of TEAMS whose name begins with NAME against LISTS of `now/` (as `f01 f02 ...`), then a check on new
# games: our own preview against the book's, same opponents, same dice (seeds $SEEDS, default 6101 6102 6103; $G games each, default 600). $PREVIEWS: their leads and picks
# (default now/previews.json; our_previews.py makes them for one team of ours). Everything lands in DIR/book/,
# finished opponents and seeds are kept, so it can be started again after a stop. DIR is setup.sh's (previewbook is built here if it isn't yet).
set -e
cd "$(dirname "$0")/../.."; R=$PWD; D=$(cd "$1"; pwd) T=$2 N=$3; shift 3; C=$R/data/candidates; O=$D/book; mkdir -p $O; F=${FIELD:-tools/swarm/now}; V=${PREVIEWS:-$F/previews.json}
export CARGO_TARGET_DIR=$D/target CARGO_PROFILE_RELEASE_LTO=off CARGO_PROFILE_RELEASE_CODEGEN_UNITS=16 CARGO_PROFILE_RELEASE_DEBUG=0
cargo build --release --bin previewbook --bin teameval
export VGC_EVAL_WEIGHTS=$C/vnet_v16.json VGC_HUMAN=$C/human_policy_v16.json
# 200 ms: since v1.13 the search keeps to its time, and 50 ms is far too short for it (docs/ENGINE.md, Dec 28)
S=search:200:hp=0.9:mr=4/0.5/1:rp=$C/reply_v17.json:ag=1:te=5:st=greedy
awk -v n="$N" '/^===/ {on = index($0, n) > 0} on' "$T" > $O/team.txt
[ "$(grep -c '^===' $O/team.txt)" = 1 ] || { echo "NAME must fit one team"; exit 1; }
for l; do for f in $F/$l-*.txt; do echo "=== [gen9championsvgc2026regmd] $(basename $f .txt) ==="; echo; grep -v '^#' $f; echo; done; done > $O/foes.txt
B=$CARGO_TARGET_DIR/release
$B/previewbook $O/team.txt $O/foes.txt out=$O/book.jsonl leads=$V player=$S opp=$S rh=$C/human_policy_v14.json quickn=32 race=32000 stages=16x16,8x32,4x64,2x128 seed=22
for s in ${SEEDS:-6101 6102 6103}; do for a in own book; do
  [ -s $O/$s.$a.out ] && continue
  X=; [ $a = book ] && X=book=$O/book.jsonl
  $B/teameval $O/team.txt $O/foes.txt games=${G:-600} seed=$s field=1 player=$S opp=$S leads=$V own=32000 rh=$C/human_policy_v14.json $X out=$O/$s.$a.tmp > $O/$s.$a.txt; mv $O/$s.$a.tmp $O/$s.$a.out
done; done
python3 -I - $O ${SEEDS:-6101 6102 6103} <<'P'
import sys, math, collections
o, seeds = sys.argv[1], sys.argv[2:]; by = collections.defaultdict(list)
for s in seeds:
    a, b = [{int(r[1]): r for r in (l.rstrip('\n').split('\t') for l in open(f'{o}/{s}.{x}.out'))} for x in ('own', 'book')]
    for k in a.keys() & b.keys():
        assert a[k][2] == b[k][2]; v = (float(a[k][3]), float(b[k][3])); by[a[k][2]].append(v); by['seed ' + s].append(v); by['ALL'].append(v)
for n, v in sorted(by.items()):
    m = len(v); d = [y - x for x, y in v]; e = sum(d) / m; sd = math.sqrt(sum((x - e) ** 2 for x in d) / max(1, m - 1) / m)
    print(f'{n:42} games {m:5}  own {100 * sum(x for x, _ in v) / m:5.1f}  book {100 * sum(y for _, y in v) / m:5.1f}  gain {100 * e:+5.1f} ±{196 * sd:.1f}')
P
