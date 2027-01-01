#!/bin/bash
# README.md, "round 3": 300,000 games played by q128, then q900 from nothing on all 900,000. From metagross/; finished stages are skipped, training carries on from its save. Needs about 10 GB free.
set -e
cd "$(dirname "$0")/../.."; W=data/scale; T=data/train_teams.txt; GEN=${GEN:-/home/user/w/twide/release/gen}
say() { echo "$(date -u +%d.%H:%M:%S) $*" | tee -a $W/log.txt; }
for i in 01 02 03 04 05 06 07 08 09 10 11 12; do n=$W/g3-$i; [ -s $n.rec ] || {
  $GEN nets/q128.bin $T $W/g.tmp 25000 4 $((3000+10#$i)) steps=32 full=0.3 fsteps=6 fmine=8 td=0.8 odd=30 open=3 openp=0.5 hnet=panel2/nets/human.bin hnet=nets/ladder.bin more=data/pool/own.txt:0.12 more=data/pool/lad.txt:0.25 > $n.txt 2>/dev/null
  python3 exp/scale/split.py $W/g.tmp $n; rm $W/g.tmp; say "g3-$i: $(cat $n.txt)"; }; done
[ -s $W/q900.bin ] || { python3 exp/scale/fit.py $W/q900 36000 $(ls $W/g[123]-??.rec | sed 's/.rec$//') --net pairs --d 128 --turn --amp --seed 24 >> $W/q900.train.txt; }
say "$(python3 exp/scale/curve.py q900 q128 | tr '\n' ';')"
