#!/bin/bash
# m67's (h6 and h7 averaged) match against 1.5 at 0.3 s a choice: two runs of 6,600 s on four free cores; the second only if the first is not below 50%
cd /home/user/cache/sin; A=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/m67.keep.bin:ms=300; B=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/h5.keep.bin:ms=300
date -u; r=$(./vsl.sh ./arena18 $A $B 13000 6600 4); echo "$r"; date -u
echo "$r" | awk '{for(i=1;i<=NF;i++) if($i ~ /%$/){exit !($i+0 >= 50)}}' && ./vsl.sh ./arena18 $A $B 13100 6600 4; date -u; echo match over
