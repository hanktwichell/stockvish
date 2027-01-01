#!/bin/bash
# round 8: h3 (1.4's network) against itself at 400 lines a choice; 500 games a file, four at a time; files FROM to TO; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin
seq -w $1 $2 | xargs -P 4 -I{} bash -c "f=$S/g8-{}; [ -f \$f.bin ] || { nice -n 15 ./selfplay8 \$f.part 500 1 80{} mcts:iters=400:steer=0.25:even=1:net=$S/h3.keep.bin > \$f.log 2>&1 && mv \$f.part \$f.bin && ./tgt/release/pairs \$f.bin \$f.pr; }"
ls $S/g8-*.bin | wc -l
