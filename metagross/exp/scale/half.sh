#!/bin/bash
# README.md, "would more games help the pair-facts network": from metagross/. Carries on from the last save.
set -e
cd "$(dirname "$0")/../.."; W=data/scale; D=$(ls $W/g1-0[1-6].rec | sed 's/.rec$//')
[ -s $W/h128.bin ] || python3 exp/scale/fit.py $W/h128 6000 $D --net pairs --d 128 --turn --amp --seed 21 >> $W/h128.train.txt
echo "$(date -u +%d.%H:%M:%S) $(python3 exp/scale/curve.py h128 p128 | tr '\n' ';')" | tee -a $W/log.txt
