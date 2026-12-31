#!/bin/bash
# ceiling.sh PROGRAM NETS OUT: the ceiling test of PAGE.md, all arms in a fixed order, four games at once, fixed steps. Shows no score. Started again, it skips finished runs.
unset STEPS SHOW; P=$1; export NETS=$2; O=$3; H=$(cd "$(dirname "$0")" && pwd); mkdir -p $O; S=${DEEP:-1800}; T=${THREADS:-4}; G=${GAMES:-100}; export GAMES=$G; say() { echo "$(date -u '+%d %H:%M') $*" >> $O/status; }
foe() { case $1 in n76) echo mg:$NETS/n76.bin:steps=$S:floor=1:pfloor=0.15:pv=300;; a64) echo sw:$NETS/a64.bin:steps=$S:pv=300:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:floor=1:pfloor=1;; esac; }
play() { local c=$1 f=$2 a=$3 n=$4 s=$5 o=$O/$1.$2.${3%%=*}.txt; $P play $a $c $(foe $f) $S $n $G $T $s $o 2>> $O/err.txt; [ "$(wc -l < $o)" = $((n * G)) ] || { say "FAILED $c $f $a"; exit 1; }; say "$c $f ${a%%=*} done"; }
C=${CHANGE:-30}; M=${SAME:-24}; say "starts, $S steps"
for x in n76:${SEED:-910001} a64:$((${SEED:-910001} + 1)); do f=${x%:*}; s=${x#*:}; mkdir -p $O/turns.$f; KEEP=$O/turns.$f play change $f twin $C $s
  [ -s $O/$f.model.1 ] || $P fit $O/turns.$f $O/$f.model 2048 > $O/fit.$f.txt 2>> $O/err.txt || { say "FAILED fit $f"; exit 1; }; play change $f told=$O/$f.model $C $s; done
for x in n76:$((${SEED:-910001} + 10)) a64:$((${SEED:-910001} + 11)); do for a in twin learn full; do play same ${x%:*} $a $M ${x#*:}; done; done; say "ALL DONE"
