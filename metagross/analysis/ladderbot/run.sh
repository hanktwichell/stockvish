#!/bin/bash
# The strong ladder bot's two main teams (rebuilt from 319 ladder logs) against our Team S: is it the pilot, the team, or what we don't know?
# run.sh [NAME...]   W (versus/setup.sh's folder), OUT (records). Then: side.py OUT/NAME
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$W/ladderbot}; ONLY=" $* "; mkdir -p $OUT
export FIRST=1 TEAMS=$M/analysis/ladderbot/teams.txt THINK=1 LOGS=1 SEED=bot1 MG_NET=$M/nets/metagross.bin MG_BOOK=$W/book/book.json MG2_BIN=$M/analysis/cts/mg2.sh MG2_EXE=$M/target/release/metagross-engine
B="belief=1:blind=0.3:floor=1"
want() { [ "$ONLY" = "  " ] || [[ $ONLY == *" $1 "* ]]; }
# told their items against not told, 400 steps
want items && MS=2000 PV=1000 MG_SET=$B:steps=400 MG2_SET=$B:steps=400 MG_CHEAT=items bash match/mg.sh $W mg mg2 500 $OUT/items 4 > $OUT/items.txt 2>&1
# the same matchups in Dragonite v1.8's hands, full time, its memory emptied every pair
want d18 && MS=2000 PV=8000 BLOCK=1 MG_SET=$B bash match/mg.sh $W mg d18 150 $OUT/d18 2 > $OUT/d18.txt 2>&1
# the harness's memory of the opponent against none, 400 steps: what it showed and the turn orders of earlier games (memsets); with how it led and how our plans did (memall)
want memsets && MS=2000 PV=1000 MG_SPEC=mem=MEM: MG_SET=$B:steps=400:recall=1 MG2_SET=$B:steps=400 bash match/mg.sh $W mg mg2 500 $OUT/memsets 4 > $OUT/memsets.txt 2>&1
want memall && MS=2000 PV=1000 MG_SPEC=mem=MEM:bk:own: MG_SET=$B:steps=400:past=1:own=1:recall=1 MG2_SET=$B:steps=400 bash match/mg.sh $W mg mg2 500 $OUT/memall 4 > $OUT/memall.txt 2>&1
# the same at full time (2 s, 8 s preview), new pairs; about 70 minutes for 150 pairs, run again with a larger FULL to go on
want memsets_full && SEED=bot2 MS=2000 PV=8000 MG_SPEC=mem=MEM: MG_SET=$B:recall=1 MG2_SET=$B bash match/mg.sh $W mg mg2 ${FULL:-300} $OUT/memsets_full 2 > $OUT/memsets_full.txt 2>&1
want memall_full && SEED=bot2 MS=2000 PV=8000 MG_SPEC=mem=MEM:bk:own: MG_SET=$B:past=1:own=1:recall=1 MG2_SET=$B bash match/mg.sh $W mg mg2 ${FULL:-300} $OUT/memall_full 2 > $OUT/memall_full.txt 2>&1
# no harm against strangers: the whole of memall on the ordinary teams, emptied every pair (the second game of a pair is another six, so nothing is ever remembered), 400 steps
want strangers && FIRST= LOGS= TEAMS=$M/teams/dev.txt SEED=str1 BLOCK=1 MS=2000 PV=1000 MG_SPEC=mem=MEM:bk:own: MG_SET=$B:steps=400:past=1:own=1:recall=1 MG2_SET=$B:steps=400 bash match/mg.sh $W mg mg2 600 $OUT/strangers 4 > $OUT/strangers.txt 2>&1
true
