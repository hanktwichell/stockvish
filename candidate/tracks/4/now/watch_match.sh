#!/bin/bash
# watch_match.sh DONE: ends when a unit of second1 beyond DONE has a fault, the job fails, ends or is gone, or after 110 minutes
T=/root/swarm/keep/status.txt; for i in $(seq 220); do L=$(grep 'second1: unit' $T | tail -n +$(($1 + 1))); echo "$L" | grep . | grep -qv ' 0 with a fault' && { echo "A UNIT HAS A FAULT"; break; }; grep second1 $T | tail -n 1 | grep -qE 'FAILED|ALL DONE' && break; pgrep -f 'pairs.sh /root/swarm none second1' > /dev/null || { echo "NOT RUNNING"; break; }; sleep 30; done
date -u; echo "units finished: $(grep -c 'second1: unit' $T)"; grep second1 $T | tail -n 5
