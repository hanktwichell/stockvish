#!/bin/bash
# Settings of the search at some 32,000 lines, by what their choices give away against 200,000 lines over 512 guesses. regret1.sh SECONDS SEED OUT
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:net=sp/f2.bin; Y=mcts:even=1:net=sp/f2.bin:iters=32000; L=iters=32000
./regret1 $1 4 $2 12 $X:iters=100 $X:iters=200000:w=512 $X:$L $X:$L $X:iters=4000 $X:iters=128000 $X:$L:w=128 $X:$L:w=512 $Y:steer=0.12 $Y:steer=0.5 $X:$L:fine=2 > $3
/home/user/venv/bin/python /home/user/vgc-engine/ditto/singles/train/scripts/regret.py $3 -- base again 4000 128000 w128 w512 steer.12 steer.5 fine2
