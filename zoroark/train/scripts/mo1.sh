#!/bin/bash
# own.5 (the foe's first reply drawn half the time from our own policy) against 1.6 at 0.6 s a choice: up to three runs of 6,600 s on four free cores; the second and third only if the first is not below 48%
cd /home/user/cache/sin; B=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:ms=600; A=$B:foe=sp/m67.keep.bin:habit=0.5
date -u; r=$(./vsl.sh ./arena18 $A $B 17000 6600 4); echo "$r"; date -u
echo "$r" | awk '{for(i=1;i<=NF;i++) if($i ~ /%$/){exit !($i+0 >= 48)}}' && for s in 17100 17200; do ./vsl.sh ./arena18 $A $B $s 6600 4; date -u; done; echo "stopped: match over"
