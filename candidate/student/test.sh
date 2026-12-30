#!/bin/bash
# test.sh BINARY OUTDIR: the one test of README.md, 30 runs of 200 games for the student and for its twin against Metagross v0.2 (bench tree 5e12f1177, same code and network as 7c52c5f2), seed 63000. Finished runs stay when it is started again. Shows no score.
B=$1; O=$2; mkdir -p $O; cd "$(dirname "$0")/../lab"; T=${THREADS:-4}
ST=st:w/mg/salamence/nets/salamence.bin:steps=500:pv=1000:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:pfloor=1; MG=mg:w/mg/metagross/nets/metagross.bin:steps=100:floor=1:pfloor=0.15:pv=200
for a in student twin; do x=$ST; [ $a = twin ] && x=$ST:twin
  $B $x $MG 30 200 $T 63000 w/mg/metagross/teams/dev.txt $O/$a.txt 2> $O/$a.err && [ $(wc -l < $O/$a.txt) = 6000 ] || { echo "$(date -u +%H:%M) FAILED $a" >> $O/status; exit 1; }
  echo "$(date -u +%H:%M) $a done" >> $O/status; done; echo "$(date -u +%H:%M) ALL DONE" >> $O/status
