#!/bin/bash
# replies, second run: does the foe drawn from our own policy half the time at the first turn (own.5) choose better than 1.6 on other replays too (rated 1500 to 1799)? Three hours on four cores
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:iters=800:net=sp/m67.keep.bin; F=foe=sp/m67.keep.bin; date -u
[ -s games15.jsonl ] || /home/user/venv/bin/python -I -c "
import json
for l in open('games.jsonl'):
    if 1500<=int(json.loads(l).get('rating') or 0)<1800: print(l,end='')" > games15.jsonl
./tgt/release/replies games15.jsonl 10800 4 601 1500 0 sp/n17.keep.bin $S $S:$F:habit=0.5 $S:$F:habit=1 > sp/rep2.txt 2> sp/rep2.err
cat sp/rep2.err; /home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/replies.py sp/rep2.txt -- base own.5 own1; date -u; echo "stopped: rep2 over"
