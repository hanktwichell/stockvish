#!/bin/bash
# README.md, "would more games help the pair-facts network": 300,000 more games by n122 (as round 1's, new seeds), then q128 from nothing on all 600,000. From metagross/; finished stages are skipped, training carries on from its save.
set -e
cd "$(dirname "$0")/../.."; W=data/scale; T=data/train_teams.txt
say() { echo "$(date -u +%d.%H:%M:%S) $*" | tee -a $W/log.txt; }
for i in 01 02 03 04 05 06 07 08 09 10 11 12; do n=$W/g2-$i; [ -s $n.rec ] || {
  target/release/gen $W/r0.bin $T $W/g.tmp 25000 4 $((2000+10#$i)) steps=32 full=0.3 fsteps=6 fmine=8 td=0.8 odd=30 open=3 openp=0.5 hnet=panel2/nets/human.bin hnet=nets/ladder.bin more=data/pool/own.txt:0.12 more=data/pool/lad.txt:0.25 > $n.txt 2>/dev/null
  python3 exp/scale/split.py $W/g.tmp $n; rm $W/g.tmp; say "g2-$i: $(cat $n.txt)"; }; done
[ -s $W/q128.bin ] || { python3 exp/scale/fit.py $W/q128 24000 $(ls $W/g[12]-??.rec | sed 's/.rec$//') --net pairs --d 128 --turn --amp --seed 22 >> $W/q128.train.txt; }
say "$(python3 exp/scale/curve.py q128 p128 | tr '\n' ';')"
