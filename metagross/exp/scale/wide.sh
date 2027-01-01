#!/bin/bash
# README.md, "a wide network grown from n122": the two trainings, from metagross/ after run.sh 1's games. Carries on from the last save.
set -e
cd "$(dirname "$0")/../.."; W=data/scale; D=$(ls $W/g1-??.rec | sed 's/.rec$//')
[ -s $W/w0.pt ] || python3 exp/scale/widen.py $W/r0.pt $W/w0.pt
fit() { [ -s $W/$1.bin ] || { python3 exp/scale/fit.py $W/$1 $2 $D --turn --seed 11 ${@:3} >> $W/$1.train.txt; echo "$(date -u +%d.%H:%M:%S) $1: $(tail -1 $W/$1.train.txt)" | tee -a $W/log.txt; }; }
fit t64 8000 --init $W/r0.pt; fit t128 10000 --init $W/w0.pt --d 128
