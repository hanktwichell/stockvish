#!/bin/bash
# send.sh W: after every four shards on a machine that only makes games (AFTER of make.sh): newest player from the training machine's branch, then every packed shard not sent yet goes to $STORE, thin or whole ($KIND). Without $STORE or W/store.txt nothing is sent and the shards wait. A failure is no reason to stop making games: the next four try again.
W=$1; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PY=$W/venv/bin/python; rm -f $W/hub.index.lock
grab() { git -C $ROOT show refs/hub/lead:swarm/$1 > $2 2>/dev/null && [ -s $2 ]; }; timeout 120 git -C $ROOT fetch -q --depth=1 origin +refs/heads/$LEAD:refs/hub/lead
grab player.bin $W/nets/player.new && mv $W/nets/player.new $W/nets/player.bin; grab rounds.txt $W/rounds.lead && grep -q ^halt $W/rounds.lead && touch $W/make.stop
[ -s $W/store.txt ] && read STORE KIND < $W/store.txt; [ -n "$STORE" ] || exit 0; mkdir -p $W/send      # store.txt: "draft:OWNER/REPO:ID thin", written when sending is allowed
for p in $W/out/*.pack; do n=$(basename $p .pack); [ -e $p ] && [ ! -e $W/out/$n.sent ] || continue; f=$W/send/$n
  if [ "$KIND" = whole ]; then cp $p $f; else $PY $H/../swarm/pack.py $W rethin $p $f > /dev/null || continue; fi
  python3 $H/store.py $STORE send $f $n.$(sha256sum < $f | cut -c1-16) && touch $W/out/$n.sent || echo "$n not sent"; rm -f $f; done
