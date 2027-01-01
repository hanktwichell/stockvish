#!/bin/bash
# bet 0: what knowing the foe's reply and sets is worth against Ditto 1.6. One core and 3,000 s each. ceiling.sh OUTDIR
cd "$(dirname "$0")/.."; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=data/m67.bin:iters=800; i=100
for x in mind=1 mind=0.25 open=1 mind=1:open=1; do i=$((i+1)); ${ARENA:-target/release/arena} $S:$x $S 99999 1 $i 3000 > "$1/ceil.$x.out" 2>&1 & done; wait; cat "$1"/ceil.*.out
