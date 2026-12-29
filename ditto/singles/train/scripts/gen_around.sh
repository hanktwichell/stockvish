#!/bin/bash
# positions round about games of h3, each judged by a 100-line search with the sets known (src/bin/around.rs); 250 games a file, four at a time; files FROM to TO; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin; N=$S/h3.keep.bin
seq -w $1 $2 | xargs -P 4 -I{} bash -c "f=$S/a1-{}; [ -f \$f.pr ] || { nice -n 15 ./around1 \$f.part 250 1 81{} mcts:iters=100:steer=0.25:even=1:net=$N $N 100 5 > \$f.log 2>&1 && mv \$f.part \$f.bin && ./tgt/release/pairs \$f.bin \$f.pr; }"
ls $S/a1-*.pr | wc -l
