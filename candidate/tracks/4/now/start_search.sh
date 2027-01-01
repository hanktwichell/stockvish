#!/bin/bash
# start_search.sh [FROM]: the fault search goes on, detached, up to unit 2400. FROM 2201 on the old machine (finished units are skipped), on a new one the first unit that isn't in raw/cleanh. Nothing else may compute beside it.
mkdir -p /root/swarm; cd /root/g4search && setsid nohup bash candidate/match/pairs.sh /root/swarm none cleanh ${1:-2201} 2400 >> /root/swarm/out.txt 2>&1 < /dev/null &
