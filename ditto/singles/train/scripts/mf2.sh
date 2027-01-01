#!/bin/bash
# As mf1.sh, with the model of people asked for half of the lines only (habit=0.5), new seeds (rule in PLAN.md)
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin; date -u
for s in 19201 19301; do ./vsl.sh ./arena22 $S:mates=1:folk=sp/p3.net:habit=0.5:rated=2300:ms=600 $S:ms=600 $s 6600 4; date -u; done; echo "stopped: match over"
