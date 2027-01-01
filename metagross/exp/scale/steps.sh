#!/bin/bash
# README.md, "is it the judging or the cost": from metagross/; finished matches are skipped.
cd "$(dirname "$0")/../.."; W=data/scale; A=${ARENA:-/home/user/w/twide/release/arena}
for j in 100:2000:97 400:1000:98; do IFS=: read s p seed <<< $j; o=$W/s-q128-$s.txt; [ -s $o ] || { $A mg:$W/q128.bin:steps=$s:floor=1 mg:$W/r0.bin:steps=$s:floor=1 $p 4 $seed teams/dev.txt same > $o.tmp 2>/dev/null; mv $o.tmp $o; echo "$(date -u +%d.%H:%M:%S) equal steps: $(tail -1 $o)" | tee -a $W/log.txt; }; done
