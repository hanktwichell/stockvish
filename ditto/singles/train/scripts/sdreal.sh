#!/bin/bash
# as on the ladder: three games at once, 2 s a move, the server's message limit on; engines killed now and then
cd /home/user/cache/sin; X=mcts:steer=0.25:even=1:net=/home/user/cache/sin/sp/r3.bin:ms=2000; S=/tmp/claude-0/s/722419194243/scratchpad
rm -f $S/tap4-*; TAP=$S/tap4 NODE_OPTIONS="-r $S/tap.cjs" ./sd.sh dittok $X dittol $X 18 3 t4 & P=$!
for i in 1 2 3 4 5 6; do sleep 70; k=$(pgrep -x play4 | shuf -n 1); [ -n "$k" ] && kill -9 $k && echo "killed $k $(date -u +%T)"; done; wait $P; echo finished
