#!/bin/bash
# The kinds of the choices judged in rep1 and rep2: the same seeds, 1.6's searches only
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:iters=800:net=sp/m67.keep.bin; date -u
./kinds1 games15.jsonl 1200 4 601 1500 0 - $S > sp/rep2.kinds 2> sp/kinds.err
./kinds1 games.jsonl 800 4 501 1800 0 - $S > sp/rep1.kinds 2>> sp/kinds.err
wc -l sp/rep?.kinds; date -u; echo "stopped: kinds over"
