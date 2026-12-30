#!/bin/bash
# whole games by h5's policy alone (src/bin/quick.rs): 31,000 games a file, three positions of each, four results a position; four files at a time; files FROM to TO; finished files are kept
S=/home/user/cache/sin/sp; cd /home/user/cache/sin
seq -w $1 $2 | xargs -P 4 -I{} bash -c "f=$S/q1-{}; [ -f \$f.pr ] || { nice -n 15 ./quick1 \$f.part 31000 1 91{} $S/h5.keep.bin 3 4 > \$f.log 2>&1 && mv \$f.part \$f.bin && ./tgt/release/pairs \$f.bin \$f.pr 2> /dev/null; }"
ls $S/q1-*.pr | wc -l
