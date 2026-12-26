#!/bin/bash
# after tune_s: the best setting so far (widen=2) on new seeds, and its neighbours
N=/dev/shm/dn; R=/home/user/cache/rand; O=$R/tune_s2.txt; : > $O
until [ "$(tail -1 $R/tune_s.txt)" = done ]; do sleep 5; done
n=dit:$N/r4.bin:ms=250
$N/bin/arena3 $n:widen=2 $n 500 4 801 $R/teams_a.txt >> $O 2>&1
$N/bin/arena3 $n:widen=4 $n 200 4 802 $R/teams_a.txt >> $O 2>&1
$N/bin/arena3 $n:widen=2:inner=8 $n 200 4 803 $R/teams_a.txt >> $O 2>&1
echo done >> $O
