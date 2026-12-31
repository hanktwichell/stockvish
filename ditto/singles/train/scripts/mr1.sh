#!/bin/bash
# 1.5 with games played on (roll) against 1.5, 0.6 s a choice: three runs of 6,600 s on four free cores; the later ones only if the first is not below 50%
cd /home/user/cache/sin; B=mcts:steer=0.25:even=1:read=0.3:again=1:net=sp/h5.keep.bin:ms=600; A=$B:roll=1:short=0.3
date -u; r=$(./vsl.sh ./arena17 $A $B 11000 6600 4); echo "$r"; date -u
if echo "$r" | awk '{for(i=1;i<=NF;i++) if($i ~ /%$/){exit !($i+0 >= 50)}}'; then ./vsl.sh ./arena17 $A $B 11100 6600 4; date -u; ./vsl.sh ./arena17 $A $B 11200 6600 4; fi; date -u; echo match over
