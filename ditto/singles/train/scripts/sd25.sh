#!/bin/bash
# As sd24.sh, 1.7.3: guesses keep to the forme shown: with the ladder settings: three games at once, 2 s a move; an engine killed now and then
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:read=0.3:again=1:net=/home/user/cache/sin/sp/m67.keep.bin:mates=1:folk=/home/user/cache/sin/sp/p3.net:habit=0.5:rated=2300:ms=2000
(cd /home/user/smogon/pokemon-showdown; exec node pokemon-showdown start --skip-build > /home/user/cache/sin/local/server25.log 2>&1) & V=$!; sleep 12
PLAY=/home/user/cache/sin/play25 ./sd5.sh dittos $X dittot $X 18 3 v25 & P=$!
for i in 1 2 3 4 5 6; do sleep 70; k=$(pgrep -x play25 | shuf -n 1); [ -n "$k" ] && kill -9 $k && echo "killed $k $(date -u +%T)"; done; wait $P; echo finished; pkill -P $V; kill $V
/home/user/venv/bin/python sdsum.py v25
