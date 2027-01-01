#!/bin/bash
# tools/swarm/confirm.sh DIR TEAMS SEED...: every team of TEAMS with the real search on both sides, 100 games a seed against field B (met as often as on the ladder)
# and 88 against the 44 teams of teambuilder/meta/tour-field-2 (evenly). The same seed gives every team the same opponents. Finished seeds are kept: DIR/confirm/.
cd "$(dirname "$0")/../.."; R=$PWD; D=$1 T=$2; shift 2; C=$R/data/candidates; O=$D/confirm; mkdir -p $O
export VGC_EVAL_WEIGHTS=$C/vnet_v16.json VGC_HUMAN=$C/human_policy_v16.json
# 200 ms: since v1.13 the search keeps to its time, and 50 ms is far too short for it (docs/ENGINE.md, Dec 28)
S=search:200:hp=0.9:mr=4/0.5/1:rp=$C/reply_v17.json:ag=1:te=5:st=greedy
# we preview as the ladder bot does (its race, 600 ms), they as people do; until Dec 26 both sides had pv=h
P=$S:p=600:rc=6:rh=$C/human_policy_v14.json Q=$S:pv=h
[ -s $D/tour.txt ] || for f in ../teambuilder/meta/tour-field-2/d*.txt; do echo "=== [gen9championsvgc2026regmd] $(basename $f .txt) ==="; echo; grep -v '^#' $f; echo; done > $D/tour.txt
for s; do
  [ -s $O/b$s.out ] || { $D/target/release/teameval $T $D/B.txt games=${G:-100} seed=$s player=$P opp=$Q leads=$D/previews.json field=1 out=$O/b$s.tmp > $O/b$s.txt && mv $O/b$s.tmp $O/b$s.out; }
  [ -s $O/t$s.out ] || { $D/target/release/teameval $T $D/tour.txt games=${GT:-88} seed=$s player=$P opp=$Q out=$O/t$s.tmp > $O/t$s.txt && mv $O/t$s.tmp $O/t$s.out; }
done
python3 -I tools/swarm/confirm.py $T $O/*.out
