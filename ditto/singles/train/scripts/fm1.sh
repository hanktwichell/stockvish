#!/bin/bash
# (test build: git apply fm1.patch from the repository root, build arena, git checkout src)
# Guesses that keep to the forme shown against 1.7.2, in games where a Pokemon shares its level with another forme (rule in PLAN.md). arena25: a test build, `OLD=1` keeps the fault in the second player, `ONLY=1` skips the other games
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:mates=1:folk=sp/p3.net:habit=0.5:rated=2300:iters=800; date -u
OLD=1 ONLY=1 ./vsl.sh ./arena25 $S $S 22000 6600 4; date -u; echo "stopped: match over"
