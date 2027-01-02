#!/bin/bash
# where the gain of played-out choices goes (rule in PLAN.md, "Why it lost").
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; PY=/home/user/venv/bin/python; P=mcts:steer=0.25:even=1:net=data/m67.bin
date -u; $C/why ${T:-18000} 4 71 16 16 $P:iters=60:w=16 $P:iters=800 > $C/why.txt; $PY train/why.py 16 $C/why.txt; date -u
