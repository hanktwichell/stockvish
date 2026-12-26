#!/bin/bash
# chain.sh OPP: carry on the full-time arms (mem, then base) for at most 113 minutes in all; rerun until both hold 300 pairs
END=$(( $(date +%s) + 6780 )); cd /home/user/stockvish/metagross; export MG_BOOK=/home/user/w/book/book.json
R=/home/user/res
for ARM in mem base; do
  S="belief=1:blind=0.3"; P=""; [ "$ARM" = mem ] && { S="$S:past=1:own=1:recall=1"; P="mem=MEM:bk:own:"; }
  [ $(date +%s) -ge $END ] && break
  UNTIL=$END MG_SET="$S" MG_SPEC="$P" TEAMS=/home/user/dbg/pool6.txt SEED=pool bash match/mg.sh /home/user/w mg $1 300 $R/full-$1-$ARM 2 > $R/full-$1-$ARM.txt 2>&1
done
