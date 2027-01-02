#!/bin/bash
# 1.6 with its choices played out by searching players, against 1.6 (rule in PLAN.md, "Played out"). Waits for half.sh; the second part only if the first is not below 50%.
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; PY=/home/user/venv/bin/python; P=mcts:steer=0.25:even=1:net=data/m67.bin
while pgrep -f '^/bin/bash tools/half.sh' > /dev/null; do sleep 10; done; date -u
$C/deep ${T:-14400} 4 61 16 $P:iters=60:w=16 $P:iters=800 > $C/deep1.txt; $PY train/deep.py $C/deep1.txt && { date -u; $C/deep ${T:-14400} 4 62 16 $P:iters=60:w=16 $P:iters=800 > $C/deep2.txt; $PY train/deep.py $C/deep1.txt $C/deep2.txt; }; date -u
