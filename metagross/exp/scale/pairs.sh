#!/bin/bash
# README.md, "a network told what each Pokémon can do to each": from metagross/. Carries on from the last save.
set -e
cd "$(dirname "$0")/../.."; W=data/scale; D=$(ls $W/g1-??.rec | sed 's/.rec$//')
[ -s $W/p128.bin ] || python3 exp/scale/fit.py $W/p128 12000 $D --net pairs --d 128 --turn --amp --seed 21 >> $W/p128.train.txt
echo "$(date -u +%d.%H:%M:%S) p128: $(tail -1 $W/p128.train.txt)" | tee -a $W/log.txt
