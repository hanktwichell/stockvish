#!/bin/bash
# h9 against m67 (1.6) at 800 lines a choice each: SEED (16000, then 16100)
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:read=0.3:again=1:iters=800:net=sp
date -u; ./vsl.sh ./arena18 $X/n17.keep.bin $X/m67.keep.bin $1 6600 4; date -u; echo "stopped: eq9 over"
