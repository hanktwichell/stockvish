#!/bin/bash
# h3's match against 1.3 at 0.3 s a choice: two runs of 6,600 s on four free cores; the second only if the first is not below 50%
cd /home/user/cache/sin; A=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/h3.bin:ms=300; B=mcts:steer=0.25:even=1:read=1:again=1:net=/home/user/vgc-engine/ditto/singles/data/net.bin:ms=300
date -u; r=$(./vsl.sh ./arena16 $A $B 9300 6600 4); echo "$r"; date -u
echo "$r" | awk '{for(i=1;i<=NF;i++) if($i ~ /%$/){exit !($i+0 >= 50)}}' && ./vsl.sh ./arena16 $A $B 9400 6600 4; date -u; echo match over
