#!/bin/bash
# 1.7 to be (mates, Zoroark's model of people p3) against 1.6 at 0.6 s a choice, two runs of 6,600 s on four cores. Only looks for harm (rule in PLAN.md)
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin; date -u
for s in 19001 19101; do ./vsl.sh ./arena22 $S:mates=1:folk=sp/p3.net:habit=1:rated=2300:ms=600 $S:ms=600 $s 6600 4; date -u; done; echo "stopped: match over"
