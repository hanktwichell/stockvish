#!/bin/bash
# how much is there to win by judging moves better? (rule in PLAN.md, "Before bet 2"). Waits for strong.sh; a check first.
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; R=$C/room; PY=/home/user/venv/bin/python; P=mcts:steer=0.25:even=1:net=data/m67.bin; Q=$P:iters=60:w=16
while pgrep -f tools/strong.sh > /dev/null; do sleep 10; done; date -u
TRUE=1 $R 900 4 50 20 2 $Q $P:iters=100 > $C/room.check.txt; $PY train/room.py check 2 $C/room.check.txt | tee $C/room.check.out
$PY -c "
import re,sys; d,r=map(float,re.search(r'difference ([+-][\d.]+) \+-([\d.]+)',open('$C/room.check.out').read()).groups()); sys.exit(abs(d)>r)" || { echo 'the check failed: no run'; exit 1; }
date -u; $R 21600 4 51 20 16 $Q $P:iters=800 > $C/room.txt; $PY train/room.py 16 $C/room.txt; date -u
