#!/bin/bash
# exp/ladder/run.sh [PAIRS SEED ARMS]: README.md's step 2, from metagross/ after building it and panel2/. Carries on where it stopped.
cd "$(dirname "$0")/../.."; N=${1:-500}; S=${2:-611}; A=${3:-0.2 0.4}; O=data/ladder/m$S; mkdir -p $O; X=mg:nets/metagross.bin:steps=100:floor=1
for a in base $A; do
  s=$X; [ $a = base ] || s=$X:people=nets/ladder.bin:plean=$a
  panel2/target/release/panel $s exp/people/panel.txt $N 4 $S teams/dev.txt $O/$a same > $O/$a.txt 2>/dev/null
done
for a in $A; do echo "== plean=$a against none"; python3 exp/people/compare.py $O/$a $O/base; done
