#!/bin/bash
# everything about played-out choices once more, now that those who play on see what happens (rule in PLAN.md, "Blind players"): the check, the figure and its fit, the match in two parts.
cd "$(dirname "$0")/.."; C=${C:-/home/user/cache/zor}; PY=/home/user/venv/bin/python; P=mcts:steer=0.25:even=1:net=data/m67.bin; Q=$P:iters=60:w=16; S=$P:iters=800:read=0.3:again=1
date -u; $C/seek ${A:-1200} 4 81 40 16 $Q > $C/seek2.txt; $PY train/seek.py 16 $C/seek2.txt || { echo 'the check failed: no run'; exit 1; }
date -u; $C/room ${B:-10800} 4 82 20 16 $Q $S > $C/room2.txt; $PY train/room.py 16 $C/room2.txt || { echo 'nothing gained in guessed games: no match'; exit 1; }
export FIT=$(cat $C/room2.txt.fit); echo "FIT=$FIT"
date -u; $C/deep ${T:-14400} 4 83 16 $Q $S > $C/deep3.txt; $PY train/deep.py $C/deep3.txt && { date -u; $C/deep ${T:-14400} 4 84 16 $Q $S > $C/deep4.txt; $PY train/deep.py $C/deep3.txt $C/deep4.txt; }; date -u
