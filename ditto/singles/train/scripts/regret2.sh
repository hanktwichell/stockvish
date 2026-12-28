#!/bin/bash
# How hard the network's policy should pull (steer), at 32,000 and 4,000 lines; the long search is regret1.sh's. regret2.sh SECONDS SEED OUT
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:net=sp/f2.bin; Y=mcts:even=1:net=sp/f2.bin:iters=32000; Z=mcts:even=1:net=sp/f2.bin:iters=4000
./regret1 $1 4 $2 12 $X:iters=100 $X:iters=200000:w=512 $Y:steer=0.25 $Y:steer=0.5 $Y:steer=1 $Y:steer=2 $Z:steer=0.25 $Z:steer=0.5 $Z:steer=1 $Z:steer=2 > $3
/home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/regret.py $3 -- .25 .5 1 2 4k.25 4k.5 4k1 4k2
