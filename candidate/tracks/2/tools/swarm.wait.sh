#!/bin/bash
# wait.sh N: until N units are kept, a unit reports a fault, or the job ends; at most 115 minutes
S=/root/swarm/keep/status.txt; B=$(grep -c . $S); end=$(( $(date +%s) + 6900 ))
while [ $(date +%s) -lt $end ] && pgrep -f 'pairs.sh /root/swarm' >/dev/null && [ $(ls /root/swarm/keep | grep -c 'cleanh\.[0-9]*\.txz') -lt $1 ]; do tail -n +$((B+1)) $S | grep ': unit ' | grep -qv ' 0 with a fault' && break; sleep 20; done
date -u; pgrep -f 'pairs.sh /root/swarm' >/dev/null && echo running || echo "NOT RUNNING"; tail -n +$((B+1)) $S; ls /root/swarm/keep | grep -c 'cleanh\.[0-9]*\.txz'; ls /root/swarm/keep | grep rec; df -h /root | tail -1; bash /root/swarm.sync.sh
