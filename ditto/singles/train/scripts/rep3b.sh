#!/bin/bash
# The rest of rep3, cut off after 7,260 of its 10,800 s by the machine going down: on from the first game not surely finished (1,380 of round one and 805)
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:net=sp/m67.keep.bin; date -u
/home/user/venv/bin/python -I -c "
for i,l in enumerate(open('sp/rep3a.txt')):
    g=int(l.split()[0])
    if not (i>=4782 and 805<=g<1300) and l.endswith('\n'): print(l,end='')" > sp/rep3.txt
wc -l sp/rep3.txt
REPLIES_START=2185 ./replies3 games.jsonl 3540 4 701 1800 0 sp/n17.keep.bin $S:iters=6400 $S:iters=800 >> sp/rep3.txt 2> sp/rep3.err
cat sp/rep3.err; /home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/replies.py sp/rep3.txt -- base lines800; date -u; echo "stopped: rep3 over"
