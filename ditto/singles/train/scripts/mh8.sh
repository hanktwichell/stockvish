#!/bin/bash
# h8's match against 1.6 (m67) at 0.6 s a choice: up to three runs of 6,600 s on four free cores; the second and third only if the first is not below 50%
cd /home/user/cache/sin; A=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/h8.keep.bin:ms=600; B=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:ms=600
date -u; r=$(./vsl.sh ./arena18 $A $B 14000 6600 4); echo "$r"; date -u
echo "$r" | awk '{for(i=1;i<=NF;i++) if($i ~ /%$/){exit !($i+0 >= 50)}}' && for s in 14100 14200; do ./vsl.sh ./arena18 $A $B $s 6600 4; date -u; done; echo match over
