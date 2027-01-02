#!/bin/bash
# strong.sh once more at half strength, habit=0.5, on fresh choices (seed 42); asked for by Ditto (rule in PLAN.md, "Half strength"). Waits for room.sh.
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; A=$C/against2; PY=/home/user/venv/bin/python; H=../ditto/singles/data/seed/h9.bin; S=mcts:steer=0.25:even=1:iters=800:net=data/m67.bin; export ALL=1
while pgrep -f '^/bin/bash tools/room.sh' > /dev/null; do sleep 10; done; date -u
$A ask $C/late.jsonl $C/half.folk $H 42 2100 15 4 && $PY train/folk.py x 0 $C/half.folk --init $C/p3.pt --ask $C/half.folk.f32 &&
$A play $C/late.jsonl $C/half.folk.f32 $H 42 2100 15 4 5400 $S $S:folk=1:habit=0.5 > $C/half.txt && $PY train/replies.py $C/half.txt -- base folk1; date -u
