#!/bin/bash
# round 5: f2 (1.1) against itself at 1,600 lines a choice (before: 400); 1,500 games a file, four at a time; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin
seq -w 1 $1 | xargs -P 4 -I{} bash -c "f=$S/g5-{}; [ -f \$f.bin ] || { nice -n 15 ./selfplay3 \$f.part 1500 1 50{} mcts:iters=1600:steer=0.25:even=1:net=$S/f2.bin > \$f.log 2>&1 && mv \$f.part \$f.bin; }"
ls $S/g5-*.bin | wc -l
