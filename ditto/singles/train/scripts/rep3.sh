#!/bin/bash
# replies, third run: 1.6 at 6,400 lines (the ladder's) and at 800, against what people rated 1800 and above really answered. Three hours on four cores
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:net=sp/m67.keep.bin; date -u
./kinds1 games.jsonl ${1:-10800} 4 701 1800 0 sp/n17.keep.bin $S:iters=6400 $S:iters=800 > sp/rep3.txt 2> sp/rep3.err
cat sp/rep3.err; /home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/replies.py sp/rep3.txt -- base lines800; date -u; echo "stopped: rep3 over"
