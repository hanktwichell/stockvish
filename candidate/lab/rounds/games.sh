#!/bin/bash
# games.sh W MYBRANCH N FIRST LAST: a helper that only makes training games, shards FIRST to LAST, by the training machine's newest player, and sends them on its own branch MYBRANCH = claude/garchomp-helper-N, in swarm/games/ (store.py, own:). Needs a finished setup in W (../swarm/pairs.sh or test.sh). Shards already in W/out before the first start are never sent. Start it again after a stop.
W=$1; ME=$2; N=$3; F=$4; L=$5; H=$(cd "$(dirname "$0")" && pwd)
cmp -s $W/check.txt $H/../swarm/reference.txt || { python3 $H/../swarm/hub.py $W $(git -C "$H" rev-parse --show-toplevel) $ME $ME status "make: FAILED, no passed self-play check"; exit 1; }
[ -s $W/store.txt ] || { mkdir -p $W/out; for p in $W/out/*.pack; do [ -e $p ] && touch ${p%.pack}.sent; done; echo "own:$W:$N whole" > $W/store.txt; }
export LEAD=${LEAD:-claude/garchomp-helper-1} KIND=whole AFTER="bash $H/send.sh"; exec bash $H/make.sh $W $ME $F $L
