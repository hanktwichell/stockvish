#!/bin/bash
# is twice the search worth it (what two cores give): 0.5 s a turn against 0.25 s, one core, sets open, 1,000 games on new teams
R=/home/user/cache/rand; N=/dev/shm/dn
until [ "$(cat $R/worlds.done 2>/dev/null)" = done ]; do sleep 5; done
$N/bin/arena3 dit:$N/r4.bin:ms=500 dit:$N/r4.bin:ms=250 500 4 960 $R/teams_a.txt > $R/thr2.txt 2>&1; echo done >> $R/thr2.txt
