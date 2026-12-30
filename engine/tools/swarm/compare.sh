#!/bin/bash
# tools/swarm/compare.sh DIR TEAMS SEED...: every team of TEAMS with the real search on both sides against the lists our bots meet now, as often as they meet them
# (`now/`: sets read from our own games by tools/logs/field_sheets.js), G games a seed (default 200). Our side picks its four with its own preview; the opponents'
# four are those they have really brought. The same seed gives every team the same opponents. Finished seeds are kept: DIR/compare/.
cd "$(dirname "$0")/../.."; R=$PWD; D=$1 T=$2; shift 2; C=$R/data/candidates; O=$D/compare; mkdir -p $O; F=${FIELD:-tools/swarm/now}
export VGC_EVAL_WEIGHTS=$C/vnet_v16.json VGC_HUMAN=$C/human_policy_v16.json
# 200 ms: since v1.13 the search keeps to its time, and 50 ms is far too short for it (docs/ENGINE.md, Dec 28)
S=search:200:hp=0.9:mr=4/0.5/1:rp=$C/reply_v17.json:ag=1:te=5:st=greedy
for f in $F/f*.txt; do echo "=== [gen9championsvgc2026regmd] $(basename $f .txt) ==="; echo; grep -v '^#' $f; echo; done > $O/now.txt
for s; do
  [ -s $O/n$s.out ] || { ${BIN:-$D/target/release/teameval} $T $O/now.txt games=${G:-200} seed=$s player=$S opp=$S leads=$F/previews.json field=1 own=32000 rh=$C/human_policy_v14.json out=$O/n$s.tmp > $O/n$s.txt && mv $O/n$s.tmp $O/n$s.out; }
done
python3 -I tools/swarm/confirm.py $T $O/n*.out
