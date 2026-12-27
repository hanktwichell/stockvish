#!/bin/bash
# habits.sh ARM OUTDIR CL: check 2. ARM base (no habit reader) or read (with it). Metagross's engine with the general model of people against the players of `lab::fixed`: 100 games a run from an empty memory, three runs a habit,
# six a control (0 no habit, 9 changes after 50 games); with BIG=1 nine a habit and eighteen a control; the same teams, fours and dice in both arms. Four runs at a time, one thread each. Resumable by run.
cd /home/user/vgc-engine/candidate/lab; A=$1; O=$2; CL=$3; mkdir -p $O; export A O CL HALF=50
one() { k=${1%_*}; r=${1#*_}; f=$O/$A.$k.$r; [ -s $f.done ] && return; rm -f $f.txt; h=; [ $A = read ] && h=:hab=0.5
  $CL mg:w/mg/metagross/nets/metagross.bin:steps=100:pred=w/mg/metagross/panel2/nets/human.bin:askw=0.6$h fix:$k:human 50 1 $((r < 10 ? 9000 + 10 * k + r : 20000 + 100 * k + r)) w/mg/metagross/teams/dev.txt $f.txt same > $f.out && echo done > $f.done; }
export -f one; (for r in 1 2 3; do for k in 1 2 3 4 5 6 7 8 0 9; do echo ${k}_$r; done; done; for r in 4 5 6; do echo 0_$r; echo 9_$r; done; [ -z "$BIG" ] || { for r in 4 5 6 7 8 9; do for k in 1 2 3 4 5 6 7 8; do echo ${k}_$r; done; done; for r in $(seq 7 18); do echo 0_$r; echo 9_$r; done; }) | xargs -P ${JOBS:-4} -I{} bash -c 'one {}'
