#!/bin/bash
# match.sh NET NAME SEED PAIRS: equal time (400 ms a move, one thread a game) at the speed of a machine without matrix tiles, against n122, same random fours. TILES=1: with the tiles, for a machine that has them. In parts of 500 pairs, finished ones skipped. From metagross/, nothing beside it.
set -e
cd "$(dirname "$0")/../.."; W=data/scale; A=${ARENA:-/home/user/w/twide/release/arena}; [ -n "$TILES" ] || export MG_NOTILES=1
for ((k = 0; k < $4 / 500; k++)); do o=$W/m-$2-$3-$k.txt; [ -s $o ] || { $A mg:$1:ms=400:floor=1 mg:$W/r0.bin:ms=400:floor=1 500 4 $(($3 * 100 + k)) teams/dev.txt same > $o.tmp 2>/dev/null; mv $o.tmp $o; echo "$(date -u +%d.%H:%M:%S) $2 seed $3 part $k: $(tail -1 $o)" | tee -a $W/log.txt; }; done
