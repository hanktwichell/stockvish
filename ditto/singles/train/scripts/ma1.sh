#!/bin/bash
# mates=1 (guesses keep to the generator's rules for a whole team) against 1.6's settings at 400 lines: one run of 6,600 s on four cores, to see that it does no harm
cd /home/user/cache/sin; B=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:iters=400; date -u; ./vsl.sh ./arena20 $B:mates=1 $B 18000 6600 4; date -u; echo "stopped: match over"
