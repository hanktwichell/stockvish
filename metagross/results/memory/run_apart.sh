#!/bin/bash
# The parts of the memory apart, closed sheets, fast (0.5 s a move, 2 s preview), Salamence v1.3 with its own memory, six returning teams, four arms taking turns every 50 pairs.
# run_apart.sh [MINUTES] (112): run again until every arm holds 300 pairs. Rule: README.md, "The parts apart".
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$W/apart-s13}; mkdir -p $OUT
export UNTIL=$(( $(date +%s) + ${1:-112} * 60 )) MG_BOOK=$W/book/book.json MG_NET=$M/nets/metagross.bin SHEETS=cts SEED=apart1 MS=500 PV=2000 TEAMS=$OUT/pool6.txt
awk '/^===/{n++} n<=6' teams/dev.txt > $TEAMS
arm() { [ $(date +%s) -ge $UNTIL ] || MG_SET=belief=1:blind=0.3:recall=1:$2 MG_SPEC=mem=MEM:bk:own: bash match/mg.sh $W mg s13 $n $OUT/$1 2 > $OUT/$1.txt 2>&1; }
for n in ${N:-50 100 150 200 250 300}; do arm all past=1:own=1; arm nopast own=1; arm noown past=1; arm own2 past=1:own=2; done
for a in all nopast noown own2; do echo "$a $(cat $OUT/$a/games.*.jsonl | wc -l)"; done
