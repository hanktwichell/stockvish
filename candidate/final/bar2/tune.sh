#!/bin/bash
# tune.sh W: the six settings of the copy (README.md) against g3 on development teams, a fifth of all times, 1,000 games each, seed 97001, four at once. Results in W/bar2tune/tune.*.txt. Finished runs stay when it is started again. Shows no score.
W=$1; H=$(cd "$(dirname "$0")" && pwd); O=$W/bar2tune; mkdir -p $O; exec 9> $W/bar2.lock; flock -n 9 || { echo "already running"; exit 1; }; unset SHOW WATCH STEPS SHEETS FIRST KEEP LIKE; export NETS=$W/nets VMS=440 VPV=1360 AMS=2000 APV=1600
for x in 3:400:0.75 3:400:1 6:200:0.75 6:200:1 4:200:0.75 4:200:1; do IFS=: read n t q <<< $x; o=$O/tune.$n.$t.$q.txt; $W/bar2target/release/bar2 g3 copy:asks=$n:askms=$t:trust=$q:pvasks=3:pvaskms=300 $H/../../lab/w/mg/metagross/teams/dev.txt change:100 10 4 97001 $o 2> $o.err && [ "$(grep -c ' \.$' $o)" = 1000 ] || { echo "$(date -u +%H:%M) FAILED $x" >> $O/status; exit 1; }
  echo "$(date -u +%H:%M) $x done" >> $O/status; done; echo "$(date -u +%H:%M) ALL DONE" >> $O/status
