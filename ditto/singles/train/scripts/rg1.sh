#!/bin/bash
# (test build: git apply rg1.patch from the repository root, build arena, git checkout src)
# 1.7 with Regenerator right on the bench against 1.7 without, in games where a team has it (rule in PLAN.md). arena23: a test build, `OLD=1` keeps the fault in the second player, `ONLY=1` skips the other games
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:mates=1:folk=sp/p3.net:habit=0.5:rated=2300:iters=800; date -u
OLD=1 ONLY=1 ./vsl.sh ./arena23 $S $S 20000 6600 4; date -u; echo "stopped: match over"
