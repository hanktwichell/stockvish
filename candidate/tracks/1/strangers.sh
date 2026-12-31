#!/bin/bash
# strangers.sh PROGRAM NETS OUT STAGE: one stage of STRANGERS.md, twin and learn on the same games, four at once. Shows no score. Started again, it skips finished runs.
unset STEPS SHOW KEEP; P=$1; export NETS=$2; O=$3; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $O; S=${DEEP:-400}; say() { echo "$(date -u '+%d %H:%M') $*" >> $O/status; }
COPY="sal:$H/../../lab/w/mg/salamence/nets/ladder.bin:policy=1:floor=0:pfloor=0:pv=100"
case $4 in drawer) F="sal:$NETS/a64.bin:policy=1:floor=0:pfloor=0:pv=100"; R=200 G=100 Z=910021;; copy) F=$COPY; R=200 G=100 Z=910022;;
  switcher) F="turn;3;mg:$NETS/n76.bin:steps=$S:floor=1:pfloor=0.15:pv=100;$COPY"; R=1200 G=20 Z=910023;; *) exit 2;; esac
R=${RUNS:-$R}; Z=${SEED:-$Z}; say "$4 starts, $S steps"; for a in twin learn; do o=$O/$4.$a.txt; $P play $a same "$F" $S $R $G 4 $Z $o 2>> $O/err.txt; [ "$(wc -l < $o)" = $((R * G)) ] || { say "FAILED $4 $a"; exit 1; }; say "$4 $a done"; done; say "$4 ALL DONE"
