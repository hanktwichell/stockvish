#!/bin/bash
# duel.sh W MYBRANCH NAMEA NAMEB PAIRS SEED: quick games (48 steps) between two networks in W/nets, on one machine; the result goes to the branch as match.SEED.txt. Runs only when nothing else holds the lock.
W=$1; ME=$2; A=$3; B=$4; P=$5; D=$6; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; Q=steps=48:mine=14:theirs=14:inner=5:floor=1
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit 1; }; rm -f $W/hub.index.lock; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; hub status "duel $D: start $A against $B, $(sha256sum $W/nets/$A.bin | cut -c1-8) $(sha256sum $W/nets/$B.bin | cut -c1-8)"
[ -s $W/match.$D.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/$A.bin:$Q sal:$W/nets/$B.bin:$Q $P 4 $D teams/dev.txt same) > $W/match.tmp 2>&1 && mv $W/match.tmp $W/match.$D.txt || { hub status "duel $D: FAILED"; exit 1; }; }
hub put $W/match.$D.txt; hub status "duel $D: ALL DONE"
