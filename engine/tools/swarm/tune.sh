#!/bin/bash
# tools/swarm/tune.sh DIR TEAMS N WHAT [KEY=VALUE...]: spreadtune on team N of TEAMS; WHAT is spreads, sets or members. Writes DIR/WHAT-NAME-N.log and .txt (the new team).
cd "$(dirname "$0")/../.."; R=$PWD; D=$1 T=$2 N=$3 W=$4; shift 4
export VGC_EVAL_WEIGHTS=$R/data/candidates/vnet_v16.json VGC_HUMAN=$R/data/candidates/human_policy_v16.json
o=$D/$W-$(basename $T .txt)-$N; w=; [ $W = spreads ] || w="what=$W"
$D/target/release/spreadtune $T $D/A.txt $w team=$N leads=$D/previews.json check=$D/B.txt cgames=12000 rh=$R/data/candidates/human_policy_v14.json out=$o.txt "$@" > $o.log 2> $o.err
tail -3 $o.log
