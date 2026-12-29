#!/bin/bash
# Memory against none on OPEN sheets, Salamence v1.3 (s13, with its own memory), full time, six returning teams, the arms taking turns every 50 pairs.
# run_open.sh [MINUTES] (112): run again to go on until both arms hold 300 pairs. Scores stay in files, unprinted, until both are full. Rule: README.md, "Open sheets".
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$W/full-s13-open}; N=${N:-50 100 150 200 250 300}; mkdir -p $OUT
export UNTIL=$(( $(date +%s) + ${1:-112} * 60 )) MG_BOOK=$W/book/book.json MG_NET=$M/nets/metagross.bin SHEETS=ots SEED=pool MS=2000 PV=8000 TEAMS=$OUT/pool6.txt
awk '/^===/{n++} n<=6' teams/dev.txt > $TEAMS
for n in $N; do
  [ $(date +%s) -ge $UNTIL ] && break
  MG_SET=past=1:own=1 MG_SPEC=mem=MEM:own: bash match/mg.sh $W mg s13 $n $OUT/mem 2 > $OUT/mem.txt 2>&1
  [ $(date +%s) -ge $UNTIL ] && break
  MG_SET= MG_SPEC= bash match/mg.sh $W mg s13 $n $OUT/base 2 > $OUT/base.txt 2>&1
done
cat $OUT/mem/games.*.jsonl | wc -l; cat $OUT/base/games.*.jsonl | wc -l
