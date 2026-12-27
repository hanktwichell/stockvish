#!/bin/bash
# send.sh W: after every four shards on a machine that only makes games (AFTER of make.sh): newest player from the training machine's branch, then every packed shard not sent yet goes to $STORE, thin or whole ($KIND). Without $STORE nothing is sent and the shards wait. A failure is no reason to stop making games: the next four try again.
W=$1; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PY=$W/venv/bin/python; rm -f $W/hub.index.lock
timeout 300 python3 $H/../swarm/hub.py $W $ROOT x x get $LEAD player.bin $W/nets/player.new && [ -s $W/nets/player.new ] && mv $W/nets/player.new $W/nets/player.bin
timeout 300 python3 $H/../swarm/hub.py $W $ROOT x x get $LEAD rounds.txt $W/rounds.lead && grep -q ^halt $W/rounds.lead && touch $W/make.stop
[ -n "$STORE" ] || exit 0; mkdir -p $W/send
for p in $W/out/*.pack; do n=$(basename $p .pack); [ -e $p ] && [ ! -e $W/out/$n.sent ] || continue; f=$W/send/$n
  if [ "$KIND" = whole ]; then cp $p $f; else $PY $H/../swarm/pack.py $W rethin $p $f > /dev/null || continue; fi
  python3 $H/store.py $STORE send $f $n.$(sha256sum < $f | cut -c1-16) && touch $W/out/$n.sent || echo "$n not sent"; rm -f $f; done
