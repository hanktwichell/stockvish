#!/bin/bash
# against.sh GAMES.jsonl MODEL.pt NAME SEED LOW PER SECONDS: 1.6, own.5 and the model of people at 50, 80 and 100% of the lines, against people's real replies (rule in PLAN.md, bet 1)
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; A=$C/against; PY=/home/user/venv/bin/python; H=../ditto/singles/data/seed/h9.bin; N=$C/$3; S=mcts:steer=0.25:even=1:iters=800:net=data/m67.bin
$A ask "$1" $N.folk $H $4 $5 $6 4 && $PY train/folk.py x 0 $N.folk --init "$2" --ask $N.folk.f32 &&
$A play "$1" $N.folk.f32 $H $4 $5 $6 ${T:-4} $7 $S $S:foe=data/m67.bin:habit=0.5 $S:folk=1:habit=0.5 $S:folk=1:habit=0.8 $S:folk=1:habit=1 > $N.txt && $PY train/replies.py $N.txt -- base own.5 folk.5 folk.8 folk1
