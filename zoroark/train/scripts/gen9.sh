#!/bin/bash
# round 9: h5 (1.5's network) against itself, 100 lines a choice, one choice in five 600 lines (only those teach the policy); 500 games a file, four at a time; files FROM to TO; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin; Y=steer=0.25:even=1:net=$S/h5.keep.bin
seq -w $1 $2 | xargs -P 4 -I{} bash -c "f=$S/g9-{}; [ -f \$f.pr ] || { nice -n 15 ./selfplay9 \$f.part 500 1 90{} mcts:iters=600:$Y mcts:iters=100:$Y 5 > \$f.log 2>&1 && mv \$f.part \$f.bin && ./tgt/release/pairs \$f.bin \$f.pr; } 2> /dev/null"
ls $S/g9-*.pr | wc -l
