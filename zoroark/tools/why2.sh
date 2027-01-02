#!/bin/bash
# the same with the foe's turns read and Regenerator mended; true sets in a rebuilt game as a third condition (rule in PLAN.md, "Once more, with 1.6's whole guessing").
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; PY=/home/user/venv/bin/python; P=mcts:steer=0.25:even=1:net=data/m67.bin
date -u; $C/why2 ${T:-14400} 4 72 16 16 $P:iters=60:w=16 $P:iters=800:read=0.3:again=1 > $C/why2.txt; $PY train/why2.py 16 $C/why2.txt; date -u
