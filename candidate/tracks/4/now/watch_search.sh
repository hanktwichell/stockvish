#!/bin/bash
# watch.sh SEEN MAX: ends when MAX more units than SEEN are finished, a unit isn't clean, the job fails or stops, or after 118 minutes
T=/root/swarm/keep/status.txt; for i in $(seq 118); do L=$(grep -a 'cleanh: unit' $T); n=$(echo -n "$L" | grep -c .); [ $n -ge $(($1 + $2)) ] && break
 echo "$L" | tail -n +$(($1 + 1)) | grep . | grep -qv ' 0 with a fault, 0 only' && { echo "A UNIT IS NOT CLEAN"; break; }; tail -n 1 $T | grep -qE 'cleanh: (FAILED|STOPPED|ALL DONE)' && break; pgrep -f 'pairs.sh /root/swarm none cleanh' > /dev/null || { echo "NOT RUNNING"; break; }; sleep 60; done
date -u; echo "units finished: $(grep -c 'cleanh: unit' $T)"; grep cleanh $T | tail -n +$(($1 + 3)) | tail -n 12; ls /root/swarm/keep | grep 'cleanh.*rec' || true
