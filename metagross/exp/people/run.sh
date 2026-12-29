#!/bin/bash
# exp/people/run.sh [PAIRS SEED]: README.md's first match, from metagross/ after building it and panel2/. Carries on where it stopped.
cd "$(dirname "$0")/../.."; N=${1:-500}; S=${2:-601}; O=data/people/s$S; mkdir -p $O; X=mg:nets/metagross.bin:steps=100:floor=1; H=people=panel2/nets/human.bin
for a in base 0.2 0.4; do
  s=$X; [ $a = base ] || s=$X:$H:plean=$a
  panel2/target/release/panel $s exp/people/panel.txt $N 4 $S teams/dev.txt $O/$a same > $O/$a.txt 2>/dev/null
done
for a in 0.2 0.4; do echo "== plean=$a against none"; python3 exp/people/compare.py $O/$a $O/base; done
