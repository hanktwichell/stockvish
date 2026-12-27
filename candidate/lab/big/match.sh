#!/bin/bash
# match.sh K BASE NAME NETA NETB PAIRS SEED [SETTINGS]: machine K's share of a match between two networks (names in BASE/RUN/nets, without .bin), both with the same settings. The deciding match of the big run: twice 500 pairs a machine, eight machines, 16,000 games (± 0.65).
# Nothing else may run on the machine. In lots of 100 pairs, lot i with seed SEED + 100 K + i; each lot is played once, a stop costs one lot. SEED from 40000 up: the seeds below belong to run.sh.
K=$1; M=$3; P=$6; SEED=$7; Q=${8:-ms=1000}; export RUN=${RUN:-r1}; W=$2/$RUN; A=$W/nets/$4.bin; B=$W/nets/$5.bin; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; ME=${PRE:-claude/garchomp-helper-}$K; L=${LOT:-100}
[ $SEED -ge 40000 ] && [ $((P / L)) -lt 100 ] || { echo "seed under 40000 or more than 99 lots"; exit 1; }
exec 9> $2/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; mkdir -p $W/$M; [ -s $A ] && [ -s $B ] || { hub status "FAILED: $M: a network is missing"; exit 1; }
hub status "$M: starts, $(sha256sum $A $B | cut -c1-12 | tr '\n' ' ')$Q"
for i in $(seq 1 $((P / L))); do f=$W/$M/$i; [ -s $f.txt ] && continue; (cd $W/sal/salamence; target/release/arena sal:$A:$Q sal:$B:$Q $L 4 $((SEED + 100 * K + i)) teams/dev.txt same) > $f.tmp 2>&1 9>&- && grep -q " over $((2 * L)) games" $f.tmp && mv $f.tmp $f.txt || { hub status "FAILED: $M lot $i: $(tail -c 200 $f.tmp)"; exit 1; }; done
cat $(for i in $(seq 1 $((P / L))); do echo $W/$M/$i.txt; done) > $W/$M.$K.txt; hub put $W/$M.$K.txt; hub status "$M: ALL DONE"
