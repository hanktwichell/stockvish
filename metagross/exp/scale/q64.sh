#!/bin/bash
# README.md, "making it cheaper", 2: from metagross/. Training carries on from its last save.
set -e
cd "$(dirname "$0")/../.."; W=data/scale
[ -s $W/q64.bin ] || python3 exp/scale/fit.py $W/q64 24000 $(ls $W/g[12]-??.rec | sed 's/.rec$//') --net pairs --d 64 --turn --amp --seed 23 >> $W/q64.train.txt
echo "$(date -u +%d.%H:%M:%S) $(python3 exp/scale/curve.py q64 q128 | tr '\n' ';')" | tee -a $W/log.txt
