#!/bin/bash
# once the fault search has stopped: the three jobs, one loop
until tail -1 /root/swarm/keep/status.txt | grep -q 'cleanh: STOPPED' && ! pgrep -x salamence-engin >/dev/null; do sleep 3; done
for j in "824 944" "1296 1416" "432 472"; do CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done
