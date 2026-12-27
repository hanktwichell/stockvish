#!/bin/bash
# after A3 (a3.done), instead of gap3.sh: build cl with `own1`; 1. speed of learning from results on idle cores; 2. the gate: the networks taught by results so far (and c64/c128 if here) on the 3,000 positions, then two swaps of halves inside the search; 3. check 2, step 1, only while there is time before 05:14
S=/tmp/claude-0/s/078040111694/scratchpad; T=$S/truth; cd /home/user/vgc-engine/candidate/lab; R=w/mg/salamence/nets/salamence.bin; M=w/mg/metagross/nets/metagross.bin; D=w/mg/metagross/teams/dev.txt; N=$S/r10; L=$S/rl
while [ ! -s $T/a3.done ]; do sleep 5; done; date -u
[ -s $S/cl6 ] || { RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$S/target cargo build --release -j4 --bin cl 2>&1 | tail -2; cp $S/target/release/cl $S/cl6; }; date -u
export POOL=$S/w/mg/engine/teams/ladder/regmd-bo3.txt.gz; O=$S/wide
[ -s $O/speed.done ] || { touch $S/sets/hold; sleep 4; pkill -STOP -x sets
echo "== one core, network of tonight's shape (n122 and n122 doubled)"; for a in "64 $M" "128 $O/n122x2.bin"; do set -- $a; p=$O/pg$1; [ $1 = 64 ] && p=$S/target/release/pg; for th in 1 4; do echo -n "$1 wide, $th threads: "; $p play $2 open $D $O/s.rec $((th * 2500)) $th 5 0.95; done; done; rm -f $O/s.rec
echo "== learning, 1 and 4 threads"; python3 $O/learn.py 1; python3 $O/learn.py 4; echo "== learning, four learners at once"; for i in 1 2 3 4; do python3 $O/learn.py 1 > $O/l$i.out & done; wait; cat $O/l[1-4].out | sort; echo done > $O/speed.done; rm -f $S/sets/hold; pkill -CONT -x sets; }
date -u; X=; W=; for f in $L/O/n40 $L/O/n80 $L/O/n120 $L/O/n160 $L/O/n200 $L/O/n240 $L/X/n30 $L/X/n60 $L/X/n90; do X=$X" mg=$f.bin"; done; for c in c64 c128; do [ -s $N/$c.bin ] && W=$W" $N/$c.bin"; done
echo "$R mg=$M $N/a64.bin $N/b64.bin $N/a128.bin$X$W" > $T/x23.nets
[ -s $T/x.done ] || { rm -f $T/x23.txt $T/x23.txt.pos; $S/truth4 sal:$R:steps=100 $D $T/x23.txt 3000 4 23 0 $(cat $T/x23.nets) && echo done > $T/x.done; }
date -u; G=$S/gate; mkdir -p $G; O2=$L/O240.bin; [ -s $O2 ] || O2=$L/O/n240.bin
sw() { [ -s $G/$1.done ] || $S/cl6 $2 mg:$M:steps=100 1000 $4 $3 $D $G/$1.txt same > $G/$1.out && echo done > $G/$1.done; }
t0=$(date +%s); sw moves mg:$O2:steps=100:val=$M 1801 2 & sw worth mg:$M:steps=100:val=$O2 1802 2 & wait; head -1 $G/moves.out $G/worth.out; date -u; t1=$(( $(date +%s) - t0 ))
# the third arm only explains: (a) again, with side 1's first guesses read from its own seat, on the same pairs; now if it fits before 05:13, else after the preview check
end=$(date -u -d "05:13" +%s); [ $(( $(date +%s) + t1 * 3 / 4 )) -lt $end ] && { sw view mg:$O2:steps=100:val=$M:own1=$O2 1801 4; head -1 $G/view.out; }; date -u
left=$(( $(date -u -d "05:14" +%s) - $(date -u +%s) )); [ $left -gt 300 ] && timeout $left ./habits.sh base $S/habits $S/cl5; date -u; ls $S/habits/*.done 2>/dev/null | wc -l; python3 habits.py $S/habits; date -u
