#!/bin/bash
# round 7: h1 (1.3's network) against itself at 400 lines a choice; 500 games a file, four at a time; files FROM to TO; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin
seq -w $1 $2 | xargs -P 4 -I{} bash -c "f=$S/g7-{}; [ -f \$f.bin ] || { nice -n 15 ./selfplay7 \$f.part 500 1 70{} mcts:iters=400:steer=0.25:even=1:net=$S/h1.bin > \$f.log 2>&1 && mv \$f.part \$f.bin && ./tgt/release/pairs \$f.bin \$f.pr; }"
ls $S/g7-*.bin | wc -l
