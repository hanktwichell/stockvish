#!/bin/bash
# Memory against none, a Salamence release, closed sheets, full time, six returning teams (D01 to D06 of teams/dev.txt), the arms taking turns every 50 pairs.
# run_sal.sh s11|s12|s13 [MINUTES]: stops starting pairs after MINUTES (112); run again to go on until both arms hold 300 pairs. Then: match/compare_arms.py $OUT/mem $OUT/base
# (s11 = v1.1 58886938b, no memory of its own; s12 = v1.2 975289046 and s13 = v1.3 c281c1019 with theirs; built by versus/setup.sh)
cd "$(dirname "$0")/../.."; M=$PWD; V=$1; W=${W:-/home/user/w}; OUT=${OUT:-$W/full-$V}; mkdir -p $OUT
export UNTIL=$(( $(date +%s) + ${2:-112} * 60 )) MG_BOOK=$W/book/book.json MG_NET=$M/nets/metagross.bin SHEETS=cts SEED=pool MS=2000 PV=8000 TEAMS=$OUT/pool6.txt
awk '/^===/{n++} n<=6' teams/dev.txt > $TEAMS
B="belief=1:blind=0.3"
for n in 50 100 150 200 250 300; do
  [ $(date +%s) -ge $UNTIL ] && break
  MG_SET=$B:past=1:own=1:recall=1 MG_SPEC=mem=MEM:bk:own: bash match/mg.sh $W mg $V $n $OUT/mem 2 > $OUT/mem.txt 2>&1
  [ $(date +%s) -ge $UNTIL ] && break
  MG_SET=$B MG_SPEC= bash match/mg.sh $W mg $V $n $OUT/base 2 > $OUT/base.txt 2>&1
done
cat $OUT/mem.txt $OUT/base.txt
