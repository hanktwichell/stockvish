#!/bin/bash
# README.md, "can a larger network see it?": from metagross/ after run.sh has made the games. About 1.5 hours on four cores.
set -e
cd "$(dirname "$0")/../.."; W=data/distil
[ -s $W/big.pt ] || { python3 train/train.py $W/big.new ${1:-5000} $W/g?.rec --seed 1 --lr 1.5e-3 --lam 0 --d 128 --layers 4 > $W/big.train.txt; mv $W/big.new.pt $W/big.pt; mv $W/big.new.bin $W/big.bin; }
tail -1 $W/big.train.txt; python3 exp/distil/held.py $W/search.pt $W/result.pt $W/big.pt
