#!/bin/bash
# Choices of 1.5 (6,400 and 800 lines) and of h6, judged by games played out. deeds1.sh SECONDS SEED OUT
cd /home/user/cache/sin; S=mcts:steer=0.25:even=1:read=0.3:again=1; H=net=/home/user/cache/sin/sp/h5.keep.bin
./deeds1 $1 4 $2 8 48 sp/h5.keep.bin mcts:steer=0.25:even=1:$H:iters=200 $S:$H:iters=6400 $S:net=sp/h6.keep.bin:iters=6400 $S:$H:iters=800 > $3
/home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/deeds.py $3 -- h5 h6 h5-800
