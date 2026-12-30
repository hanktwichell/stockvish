#!/bin/bash
# README.md's step 3: the candidate for v0.4 against v0.3's settings, closed sheets with memory, full time, Salamence v1.3 with its own memory, the arms taking turns every 50 pairs.
# Ours without the matrix tiles (MG_NOTILES=1), as on the ladder's machine; Salamence keeps them, the same in both arms. The 100 development teams, met anew: a stranger's first games count here.
# run_full.sh [MINUTES] (112): again until both arms hold 300 pairs. No score is read before.
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$W/v04-s13}; mkdir -p $OUT
export UNTIL=$(( $(date +%s) + ${1:-112} * 60 )) MG_NOTILES=1 MG_BOOK=$W/book/book.json MG_NET=$M/nets/metagross.bin SHEETS=cts SEED=${SEED:-v04} MS=2000 PV=8000 TEAMS=$M/teams/dev.txt
B=belief=1:blind=0.3:past=1:own=1:recall=1
arm() { [ $(date +%s) -ge $UNTIL ] || MG_SET=$2 MG_SPEC=mem=MEM:bk:own: bash match/mg.sh $W mg s13 $n $OUT/$1 2 > $OUT/$1.txt 2>&1; }
for n in ${N:-50 100 150 200 250 300}; do arm v03 $B; arm v04 $B:people=ladder:plean=0.4:pk=0.5; done
for a in v03 v04; do echo "$a $(cat $OUT/$a/games.*.jsonl | wc -l)"; done
