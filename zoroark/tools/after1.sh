#!/bin/bash
# the two matches after bet 1 (rules in PLAN.md). after1.sh OUTDIR
cd "$(dirname "$0")/.."; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin; A=${ARENA:-target/release/arena}
$A $S:iters=800:folk=data/p3.net:habit=1:rated=2300 $S:iters=800 99999 1 31 5400 > "$1/aft.folk.out" 2>&1 &
for i in 32 33 34; do $A $S:iters=6400 $S:iters=800 99999 1 $i 5400 > "$1/aft.long$i.out" 2>&1 & done; wait; tail -n 3 "$1"/aft.*.out
