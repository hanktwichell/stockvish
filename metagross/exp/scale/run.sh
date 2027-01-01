#!/bin/bash
# One round of README.md: exp/scale/run.sh K, from metagross/ after building. Finished stages are skipped, training carries on from its last save. Four cores, nothing heavy beside it.
set -e
cd "$(dirname "$0")/../.."
K=$1; P=$((K-1)); W=data/scale; mkdir -p $W; T=data/train_teams.txt; X=steps=100:floor=1
say() { echo "$(date -u +%d.%H:%M:%S) $*" | tee -a $W/log.txt; }
[ -s $W/r0.bin ] || { cp nets/metagross.bin $W/r0.bin; python3 panel2/bin2pt.py $W/r0.bin $W/r0.pt; }
for i in 01 02 03 04 05 06 07 08 09 10 11 12; do n=$W/g$K-$i; [ -s $n.rec ] || {
  target/release/gen $W/r$P.bin $T $W/g.tmp 25000 4 $((K*1000+10#$i)) steps=32 full=0.3 fsteps=6 fmine=8 td=0.8 odd=30 open=3 openp=0.5 hnet=panel2/nets/human.bin hnet=nets/ladder.bin more=data/pool/own.txt:0.12 more=data/pool/lad.txt:0.25 > $n.txt 2>/dev/null
  python3 exp/scale/split.py $W/g.tmp $n; rm $W/g.tmp; say "g$K-$i: $(cat $n.txt)"; }; done
[ -s $W/r$K.bin ] || { D=$(ls $W/g$K-??.rec $W/g$P-??.rec 2>/dev/null | sed 's/.rec$//'); python3 exp/scale/fit.py $W/r$K 8000 $D --init $W/r$P.pt --seed $K >> $W/r$K.train.txt; say "r$K: $(tail -1 $W/r$K.train.txt)"; }
[ -s $W/m$K.txt ] || { target/release/arena mg:$W/r$K.bin:$X mg:$W/r$P.bin:$X 2000 4 $((900+K)) teams/dev.txt same > $W/m.tmp 2>/dev/null; mv $W/m.tmp $W/m$K.txt; say "match $K: $(tail -1 $W/m$K.txt)"; }
