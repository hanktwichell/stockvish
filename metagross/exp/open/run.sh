#!/bin/bash
# README.md: run.sh mirror | arms [PAIRS...] | full. Carries on where it stopped; ends by itself after MIN (112) minutes. Nothing else may run beside it.
cd "$(dirname "$0")/../.."; M=$PWD; W=${W:-/home/user/w}; OUT=${OUT:-$W/open}; mkdir -p $OUT; what=$1; shift
export UNTIL=$(( $(date +%s) + ${MIN:-112} * 60 )) MG_BOOK=$W/book/book.json MG_NET=$M/nets/q128.bin MG_BIN=${MG_BIN:-$W/twide/release/metagross-engine} SHEETS=cts THINK=1 TEAMS=$M/exp/open/pool.txt FIRST=1
B="belief=1:blind=0.3:past=1:own=1:recall=1"; export MG_SPEC=mem=MEM:bk:own:op:
# Team S against the three teams of two ladder bots
{ cat $M/exp/open/teams.txt; echo; awk '/^===/{n++} n>1' $M/analysis/ladderbot/teams.txt; } > $TEAMS
case $what in
mirror) export SEED=open1 MS=2000 PV=1000 MG2_BIN=$M/analysis/cts/mg2.sh MG2_EXE=$MG_BIN MG2_SPEC=mem=MEM:bk:own:
  MG_SET=$B:open=1:steps=400 MG2_SET=$B:steps=400 bash match/mg.sh $W mg mg2 500 $OUT/mirror 4;;
arms) export SEED=open2 MS=500 PV=2000
  for n in ${*:-100 200 300 400 500 600}; do for a in now open; do [ $(date +%s) -ge $UNTIL ] || MG_SET=$B$([ $a = open ] && echo :open=1) bash match/mg.sh $W mg s13 $n $OUT/$a 2 > $OUT/$a.txt 2>&1; done; done
  for a in now open; do echo "$a $(cat $OUT/$a/games.*.jsonl | wc -l)"; done;;
full) export FIRST= TEAMS=$M/teams/dev.txt BLOCK=100000 SEED=open3 MS=2000 PV=8000; MG_SET=$B:open=1 bash match/mg.sh $W mg s13 20 $OUT/full 2;;
esac
