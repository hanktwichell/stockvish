#!/bin/bash
# round 6: f3b against itself at 400 lines a choice; 1,500 games a file, four at a time; files FROM to TO; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin
seq -w $1 $2 | xargs -P 4 -I{} bash -c "f=$S/g6-{}; [ -f \$f.bin ] || { nice -n 15 ./selfplay3 \$f.part 1500 1 60{} mcts:iters=400:steer=0.25:even=1:net=$S/f3b.bin > \$f.log 2>&1 && mv \$f.part \$f.bin && ./tgt/release/pairs \$f.bin \$f.pr; }"
ls $S/g6-*.bin | wc -l
