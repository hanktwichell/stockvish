#!/bin/bash
# the model of people against strong players only, on replays it never saw (rule in PLAN.md, "After bet 1", 3). Waits for after1.sh.
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; A=$C/against2; PY=/home/user/venv/bin/python; H=../ditto/singles/data/seed/h9.bin; S=mcts:steer=0.25:even=1:iters=800:net=data/m67.bin; export ALL=1
while pgrep -f tools/after1.sh > /dev/null; do sleep 10; done; date -u
[ -f $C/late.jsonl ] || tail -n +51501 $C/games.jsonl | head -n 43122 > $C/late.jsonl
$A ask $C/late.jsonl $C/late.folk $H 41 2100 15 4 && $PY train/folk.py x 0 $C/late.folk --init $C/p3.pt --ask $C/late.folk.f32 &&
$A play $C/late.jsonl $C/late.folk.f32 $H 41 2100 15 4 5400 $S $S:folk=1:habit=1 > $C/late.txt && $PY train/replies.py $C/late.txt -- base folk1; date -u
