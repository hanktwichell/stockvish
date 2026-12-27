#!/bin/bash
# match.sh K W NAME NETA NETB PAIRS SEED [SETTINGS]: machine K's share of a match between two networks (names in W/nets, without .bin), both with the same settings; its own seed is SEED + K. The deciding match of the big run: 1,000 pairs a machine, eight machines, 16,000 games (± 0.65).
# Nothing else may run on the machine. In lots of 100 pairs, each with its own seed, so a stop costs one lot; each lot is played once.
K=$1; W=$2; M=$3; A=$W/nets/$4.bin; B=$W/nets/$5.bin; P=$6; SEED=$7; Q=${8:-ms=1000}; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; ME=${PRE:-claude/garchomp-helper-}$K; L=${LOT:-100}
exec 9> $W/lock; flock -n 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; mkdir -p $W/$M; [ -s $A ] && [ -s $B ] || { hub status "FAILED: $M: a network is missing"; exit 1; }
hub status "$M: starts, $(sha256sum $A $B | cut -c1-12 | tr '\n' ' ')$Q"
for i in $(seq 1 $((P / L))); do f=$W/$M/$i; [ -s $f.txt ] && continue; (cd $W/sal/salamence; target/release/arena sal:$A:$Q sal:$B:$Q $L 4 $((SEED + 1000 * K + i)) teams/dev.txt same) > $f.tmp 2>&1 9>&- && grep -q " over $((2 * L)) games" $f.tmp && mv $f.tmp $f.txt || { hub status "FAILED: $M lot $i: $(tail -c 200 $f.tmp)"; exit 1; }; done
cat $(for i in $(seq 1 $((P / L))); do echo $W/$M/$i.txt; done) > $W/$M.$K.txt; hub put $W/$M.$K.txt; hub status "$M: ALL DONE"
