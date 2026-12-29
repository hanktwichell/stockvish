#!/bin/bash
# h3 with read=0.3 as on the ladder: three games at once, 2 s a move, message limit on; an engine killed now and then
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:read=0.3:again=1:net=/home/user/cache/sin/sp/h3.bin:ms=2000
(cd /home/user/smogon/pokemon-showdown; exec node pokemon-showdown start --skip-build > /home/user/cache/sin/local/server17.log 2>&1) & V=$!; sleep 12
PLAY=/home/user/cache/sin/play16 ./sd5.sh dittok $X dittol $X 18 3 v17 & P=$!
for i in 1 2 3 4 5 6; do sleep 70; k=$(pgrep -x play16 | shuf -n 1); [ -n "$k" ] && kill -9 $k && echo "killed $k $(date -u +%T)"; done; wait $P; echo finished; pkill -P $V; kill $V
/home/user/venv/bin/python sdsum.py v17
