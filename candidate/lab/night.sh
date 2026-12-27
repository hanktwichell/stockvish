#!/bin/bash
# night6.sh, takes over from night5.sh (every step already finished is skipped): A (searches and the new networks against the truth of seed 23), A2 (900 of its positions again at 400 steps, own dice); stops if they confirm under 60%; C (drawn moves); A3 (one-second searches with r8 again, b64 and a128 on the positions of seed 23); stops if a column of C passes; B (preview, seed 25)
S=${S:?folder with the binaries and data}; cd /home/user/vgc-engine/candidate/lab; R=w/mg/salamence/nets/salamence.bin; M=w/mg/metagross/nets/metagross.bin; D=w/mg/metagross/teams/dev.txt; J=$S/sal/J0.bin; N=$S/r10; T=$S/truth
while pgrep -x truth4 > /dev/null; do sleep 2; done
date -u; [ -s $T/a.done ] || { $S/truth4 sal:$R:steps=100,sal:$R:steps=100,sal:$R:ms=1000 $D $T/v23.txt 3000 4 23 0 $R $J $S/sal/J0.5.bin mg=$M $N/a64.bin $N/b64.bin $N/a128.bin && echo done > $T/a.done; }
date -u; [ -s $T/a2.done ] || { SALT=1 GEN=sal:$R:steps=100 $S/truth4 sal:$R:steps=400,mg:$M:steps=400:floor=1 $D $T/s23.txt 900 4 23 2 $R $J $S/sal/J0.5.bin mg=$M && echo done > $T/a2.done; }
python3 values.py $T/t23.txt $T/v23.txt $T/s23.txt $T/who.txt > $T/values.out; tail -1 $T/values.out
X=$(tail -1 $T/values.out | sed -n "s/.*don't confirm: \(-\?[0-9]*\)%.*/\1/p"); [ -n "$X" ] && [ "$X" -le 40 ] || [ -e $T/go_on ] || { echo "STOP: the 400-step games confirm too little, or the reading failed ($X)"; exit; }
date -u; [ -s $T/c.done ] || { SALT=2 GEN=sal:$R:steps=100 $S/truth4 sal:$R:steps=100:floor=0,own:$R $D $T/d23.txt 3000 4 23 4 $R $J $S/sal/J0.5.bin mg=$M && echo done > $T/c.done; }
python3 drawn.py $T/t23.txt $T/d23.txt > $T/drawn.out; tail -2 $T/drawn.out
date -u; [ -s $T/a3.done ] || { $S/truth4 sal:$R:steps=100,sal:$R:ms=1000,sal:$N/b64.bin:ms=1000,sal:$N/a128.bin:ms=1000 $D $T/w23.txt 3000 4 23 0 $R && echo done > $T/a3.done; }
[ "$(grep -c "^does not pass" $T/drawn.out)" = 2 ] || [ -e $T/go_b ] || { echo "STOP: a column of C passes, or the reading failed"; exit; }
# the preview network of ways 2 and 3: Salamence's c128 if it is there by 05:15 UTC (P written to pvnet.txt by hand), else a128
while [ ! -s $T/pvnet.txt ] && [ $(date -u +%H%M) -lt 0515 ]; do sleep 10; done; [ -s $T/pvnet.txt ] || echo $N/a128.bin > $T/pvnet.txt; P=$(cat $T/pvnet.txt); echo "preview network $P"
Q=pv=6800:learn=1; date -u; [ -s $T/b.done ] || { $S/leads4 sal:$R:$Q~0.5,sal:$R:$Q~0.5@$R+$J+mg=$M,sal:$P:$Q~0.5,sal:$P:$Q~0.5@$P+$J+mg=$M,sal:$R:$Q "sal:$R:steps=100,sal:$R:steps=100|mg:$M:steps=100:floor=1" 0,mg:$M:pv=6800 $D $T/l25.txt 600 4 25 12 0 12 $R,$R+$J+mg=$M,$P,$P+$J+mg=$M && echo done > $T/b.done; }
date -u
