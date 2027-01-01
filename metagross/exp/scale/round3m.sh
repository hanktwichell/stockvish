#!/bin/bash
# README.md, "round 3": q900's matches, from anywhere, nothing beside them. Parts already played are skipped; ends by itself after MIN (112) minutes, run again until it says it is whole.
# round3m.sh eq1 | eq2: against q128 at equal steps (4,000 games at 100, 8,000 at 200). round3m.sh full: both networks with v0.5.1's settings against Salamence v1.3, full time, with tiles, 300 pairs an arm. No score is read before a stage is whole.
cd "$(dirname "$0")/../.."; M=$PWD; W=$M/data/scale; H=${H:-/home/user/w}; A=${ARENA:-$H/twide/release/arena}; export UNTIL=$(( $(date +%s) + ${MIN:-112} * 60 ))
eq() { # SEED STEPS PARTS of 250 pairs, same fours, sides changed
  local k o; for ((k = 0; k < $3; k++)); do o=$W/q9-$1-$k.txt; [ -s $o ] || { [ $(date +%s) -lt $UNTIL ] || break; $A mg:$W/q900.bin:steps=$2:floor=1 mg:$M/nets/q128.bin:steps=$2:floor=1 250 4 $(($1 * 100 + k)) teams/dev.txt same > $o.tmp 2>/dev/null && mv $o.tmp $o; }; done
  k=$(ls $W/q9-$1-*.txt | wc -l); echo "$k of $3 parts"; [ $k -lt $3 ] || tail -qn1 $W/q9-$1-*.txt; }
case $1 in
eq1) eq 106 100 8;;
eq2) eq 107 200 16;;
full) OUT=$H/v06-s13; mkdir -p $OUT; export MG_BOOK=$H/book/book.json SHEETS=cts SEED=v04 MS=2000 PV=8000 TEAMS=$M/teams/dev.txt MG_BIN=$H/twide/release/metagross-engine MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:open=1 MG_SPEC=mem=MEM:bk:own:op:
  for n in 50 100 150 200 250 300; do for a in q128 q900; do f=$M/nets/q128.bin; [ $a = q128 ] || f=$W/q900.bin
    [ $(date +%s) -ge $UNTIL ] || MG_NET=$f bash match/mg.sh $H mg s13 $n $OUT/$a 2 > $OUT/$a.txt 2>&1; done; done
  for a in q128 q900; do echo "$a $(cat $OUT/$a/games.*.jsonl | wc -l) of 600"; done;;
esac
