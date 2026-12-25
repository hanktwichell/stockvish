#!/bin/bash
# one search setting at a time against the defaults, same network, open sets, 0.25 s a turn; then the larger network at 1 s
N=/dev/shm/dn; R=/home/user/cache/rand; O=$R/tune_s.txt; : > $O
n=dit:$N/r4.bin:ms=250
i=0
for k in inner=4 inner=8 explore=0.25 explore=0.75 widen=0.5 widen=2 mine=12:theirs=8 mine=40:theirs=28; do i=$((i+1))
  $N/bin/arena3 $n:$k $n 200 4 $((700+i)) $R/teams_a.txt >> $O 2>&1
done
$N/bin/arena3 dit:$N/b6.bin:ms=1000 dit:$N/r4.bin:ms=1000 150 4 720 $R/teams_a.txt >> $O 2>&1
echo done >> $O
