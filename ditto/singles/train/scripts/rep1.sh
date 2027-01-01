#!/bin/bash
# replies, first run: 1.6's choices and others against what people rated 1800 and above really answered (games the people's policy has not learned from), two hours on four cores
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:iters=800:net=sp/m67.keep.bin; H=sp/people-h1.bin; date -u
./tgt/release/replies games.jsonl 7200 4 501 1800 0 sp/n17.keep.bin $S $S:foe=$H:habit=0.5 $S:foe=$H:habit=1 $S:foe=sp/m67.keep.bin:habit=0.5 > sp/rep1.txt 2> sp/rep1.err
cat sp/rep1.err; /home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/replies.py sp/rep1.txt -- base people.5 people1 own.5; date -u; echo "stopped: rep1 over"
