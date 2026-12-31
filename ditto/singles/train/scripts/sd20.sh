#!/bin/bash
# m67 (h6 and h7 averaged; it passed its match) with the ladder settings: three games at once, 2 s a move, message limit on; an engine killed now and then
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:read=0.3:again=1:net=/home/user/cache/sin/sp/m67.keep.bin:ms=2000
(cd /home/user/smogon/pokemon-showdown; exec node pokemon-showdown start --skip-build > /home/user/cache/sin/local/server20.log 2>&1) & V=$!; sleep 12
PLAY=/home/user/cache/sin/play18 ./sd5.sh dittoq $X dittor $X 18 3 v20 & P=$!
for i in 1 2 3 4 5 6; do sleep 70; k=$(pgrep -x play18 | shuf -n 1); [ -n "$k" ] && kill -9 $k && echo "killed $k $(date -u +%T)"; done; wait $P; echo finished; pkill -P $V; kill $V
/home/user/venv/bin/python sdsum.py v20
