#!/bin/bash
# README.md, "full time": q128 with v0.3's settings (no pk) against Salamence v1.3, on the pairs v0.3 and v0.4 played (exp/ladder/run_full.sh), everything else as there.
# full.sh [MINUTES] (112): again until it holds 300 pairs. No score is read before. MG_BIN: the build with the new network. Nothing heavy beside it.
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$W/v05-s13}; mkdir -p $OUT
export UNTIL=$(( $(date +%s) + ${1:-112} * 60 )) MG_NOTILES=1 MG_BOOK=$W/book/book.json MG_NET=$M/nets/q128.bin SHEETS=cts SEED=${SEED:-v04} MS=2000 PV=8000 TEAMS=$M/teams/dev.txt
export MG_BIN=${MG_BIN:-$W/twide/release/metagross-engine} MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1 MG_SPEC=mem=MEM:bk:own:
for n in ${N:-50 100 150 200 250 300}; do [ $(date +%s) -ge $UNTIL ] || bash match/mg.sh $W mg s13 $n $OUT/v05 2 > $OUT/v05.txt 2>&1; done
echo "$(cat $OUT/v05/games.*.jsonl | wc -l) games of 600"
