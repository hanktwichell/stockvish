#!/bin/bash
# takes over from sets.sh: check 1 on one core at the lowest priority; pauses while a timed part of night6.sh runs (from c.done to a3.done, and from pvnet.txt to b.done); starts again by itself if it was stopped (resumes by pairing)
S=${S:?folder with the binaries and data}; T=$S/truth; cd /home/user/vgc-engine/candidate/lab; E=$S/target/release/sets
while [ ! -s $S/sets/done ]; do
  [ -s $S/sets/sets.txt ] && [ $(wc -l < $S/sets/sets.txt) = 10800 ] && { echo done > $S/sets/done; break; }
  if { [ -s $T/c.done ] && [ ! -s $T/a3.done ]; } || { [ -s $T/a3.done ] && [ -s $T/pvnet.txt ] && [ ! -s $T/b.done ]; } then pkill -STOP -x sets; else
    if pgrep -x sets > /dev/null; then pkill -CONT -x sets; else nice -n 19 $E $S/sets/events.txt ../../versus/results/teams.txt w/mg/salamence/nets/salamence.bin w/mg/metagross/nets/metagross.bin $S/sets/sets.txt 300 2 >> $S/sets/run.out 2>&1 & fi; fi; sleep 3
done; date -u
