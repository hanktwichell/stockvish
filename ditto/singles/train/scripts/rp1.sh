#!/bin/bash
# (test build: git apply rp1.patch from the repository root, build arena, git checkout src)
# 1.7.1 with the faults in rebuilt positions mended (`real.rs`) against 1.7.1, in games where they can matter (rule in PLAN.md). arena24: a test build, `OLD=1` keeps the faults in the second player, `ONLY=1` skips the other games
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:mates=1:folk=sp/p3.net:habit=0.5:rated=2300:iters=800; date -u
OLD=1 ONLY=1 ./vsl.sh ./arena24 $S $S 21000 6600 4; date -u; echo "stopped: match over"
