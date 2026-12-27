#!/bin/bash
# check 1 (sets of three) on one core at the lowest priority, only beside untimed parts of night6.sh: starts after a2.done, pauses from c.done until b.done
S=${S:?folder with the binaries and data}; T=$S/truth; cd /home/user/vgc-engine/candidate/lab
while [ ! -s $T/a2.done ]; do sleep 5; done; date -u
nice -n 19 $S/target/release/sets $S/sets/events.txt ../../versus/results/teams.txt w/mg/salamence/nets/salamence.bin w/mg/metagross/nets/metagross.bin $S/sets/sets.txt 300 2 & P=$!
while kill -0 $P 2>/dev/null; do
  if [ -s $T/c.done ] && [ ! -s $T/b.done ] && pgrep -f scratchpad/night6.sh > /dev/null; then kill -STOP $P; else kill -CONT $P; fi; sleep 3
done
wait $P; echo "sets ended with $?"; date -u; [ $(wc -l < $S/sets/sets.txt) = 10800 ] && echo done > $S/sets/done
