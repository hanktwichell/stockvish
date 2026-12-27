#!/bin/bash
# the start of a fresh engine in mid-game: one killed every 12 s, while other work keeps the machine busy
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000
(cd /home/user/smogon/pokemon-showdown; exec node pokemon-showdown start --skip-build > /home/user/cache/sin/local/server12.log 2>&1) & V=$!; sleep 12
PLAY=/home/user/cache/sin/play12 ./sd5.sh dittok $X dittol $X 6 3 v12 & P=$!
for i in $(seq 40); do sleep 12; kill -0 $P 2>/dev/null || break; k=$(pgrep -x play12 | shuf -n 1); [ -n "$k" ] && kill -9 $k && echo "killed $k $(date -u +%T)"; done; wait $P; echo finished; pkill -P $V; kill $V
/home/user/venv/bin/python sdsum.py v12
