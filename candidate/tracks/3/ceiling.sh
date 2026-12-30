#!/bin/bash
# ceiling.sh S SEED PAIRS [SECONDS]: part B's ceiling match. g3 told the foe's true stat points (NEW) against g3 (OLD), open sheets, 1 s a move, g3's other settings, two games at once, teams with published spreads.
# S holds: g3/ (worktree with garchomp.patch and truesp.patch, built), sd/ (Showdown), r8.bin, real_full.txt, out/. Stops starting pairs after SECONDS; run again to carry on.
set -e; S=$1; R=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); H=$R/candidate/match; mkdir -p $S/out
BASIC=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own
export NEW_NET=$S/r8.bin OLD_NET=$S/r8.bin NEW_SET=$BASIC:w8=1 OLD_SET=$BASIC:w8=1 NEW_BIN=$S/g3/salamence/target/release/salamence-engine OLD_BIN=$S/g3/salamence/target/release/salamence-engine
export A=$S/g3/engine B=$S/g3/engine A_KEY=told B_KEY=g3 SHOWDOWN_DIR=$S/sd TEAMS=$S/real_full.txt SEED=$2 PAIRS=$3 BLOCK=50 OUT=$S/out UNTIL=$(($(date +%s) + ${4:-6300}))
s="eng:1000:ots:pv=6800:ad:mem=MEM:mw=0.9/8/0.35@0.8:own:op:again=700"
A_SPEC=$s:truesp=$TEAMS:path=$H/new.sh B_SPEC=$s:path=$H/old.sh
export A_SPEC B_SPEC
seq 0 1 | xargs -P 2 -I{} sh -c "node '$H/pairs.js' {} 2 2>> '$S/out/err.{}.log'"
