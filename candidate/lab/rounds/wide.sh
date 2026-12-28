#!/bin/bash
# wide.sh W MYBRANCH: on the training machine, once, after the deciding match: the wide network c128 learns 12,000 steps from the games round 8 learned from (the 120 shards of its window, still in W/got), same recipe. Then wide.py reads the loss against c128 on games neither saw. Rule: LOG.md, "Teaching the wide network".
# Plays nothing. Start it again after a stop: the training goes on from its last exchange (every 500 steps).
W=$1; ME=$2; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PY=$W/venv/bin/python; ST=${STEPS:-12000}; ALL=${ALL:-506}; WIN=${WIN:-120}; NAME=${NAME:-w1}
hub() { python3 $SW/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "wide: FAILED, $*"; exit 1; }
exec 9> $W/lock; flock -n 9 || die "something else runs here"; rm -f $W/hub.index.lock; [ "$(sha256sum $W/nets/c128.bin | cut -c1-8)" = aff47bdc ] || die "c128 is another network"
head -n $ALL $W/have.txt | tail -n $WIN > $W/wide.txt; for n in $(cat $W/wide.txt); do [ -s $W/got/$n.pack ] || die "$n is gone"; done; [ $(wc -l < $W/wide.txt) = $WIN ] || die "fewer than $WIN shards"
if [ ! -s $W/nets/$NAME.bin ]; then mkdir -p $W/in $W/logs; hub status "wide: unpacking $WIN shards, $(df -BG --output=avail $W | tail -1) free"
  un() { [ -e $W/in/$1.ok ] || { $PY $SW/pack.py $W unpack $W/got/$1.pack $W/in/$1 && touch $W/in/$1.ok; }; }; export -f un; export W PY SW; xargs -P 3 -I{} bash -c 'un {}' < $W/wide.txt || die unpacking
  rm -f $W/sp/wide.*; i=0; while read n; do i=$((i + 1)); for e in .rec .rec.val; do ln -s $W/in/$n$e $W/sp/wide.$i$e; done; done < $W/wide.txt; hub status "wide: learning, $ST steps"
  $PY $SW/apart.py $W $W/nets/$NAME --init $W/nets/c128.bin --net big:128:3:4 --files wide.{} --shards 1:$WIN --parts 1 --mine 0 --procs 4 --local $ST --every ${EVERY:-500} --seed 9 --port 29537 >> $W/logs/$NAME.log 2>&1 || die "training: $(tail -1 $W/logs/$NAME.log)"; rm -rf $W/in; fi
cp $W/logs/$NAME.log $W/train.$NAME.log; hub put $W/nets/$NAME.bin $W/train.$NAME.log; hub status "wide: reading"
$PY $H/wide.py $W $SW $NAME $ALL $WIN > $W/loss.$NAME.txt 2> $W/logs/wide.err || die "reading: $(tail -1 $W/logs/wide.err)"; hub put $W/loss.$NAME.txt; hub status "wide: ALL DONE"
