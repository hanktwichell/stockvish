#!/bin/bash
# deepgames.sh W MYBRANCH ROUND SHA8 FIRST LAST [GAMES]: a helper makes long games FIRST..LAST for the test of longer searches (LOG.md, "Longer searches in the training games") with the player after round ROUND (rROUND.bin on helper 1's branch, whose sha256 starts with SHA8). Four at a time; each four is packed, checked by unpacking and put on this machine's own branch in swarm/deep/.
# Ends make.sh here first (after its running four) and takes its leftover normal games off the branch. Start it again after a stop: finished shards are skipped.
W=$1; ME=$2; K=$3; ID=$4; F=$5; L=$6; G=${7:-10000}; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; D=$W/deep; mkdir -p $D/sp $W/keep/deep $W/logs; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "deep: FAILED, $*"; exit 1; }; PY=$W/venv/bin/python
touch $W/make.stop; exec 9> $W/lock; flock -w 2400 9 || die "make.sh didn't end"; rm -f $W/hub.index.lock $W/make.stop; rm -rf $W/keep/games
[ "$(sha256sum $D/parent.bin 2>/dev/null | cut -c1-8)" = $ID ] || { git -C $ROOT fetch -q --depth=1 origin +refs/heads/${LEAD:-claude/garchomp-helper-1}:refs/hub/lead && git -C $ROOT show refs/hub/lead:swarm/r$K.bin > $D/parent.bin; }; [ "$(sha256sum $D/parent.bin | cut -c1-8)" = $ID ] || die "r$K.bin isn't $ID"
hub status "deep: start $F to $L by $ID"
for a in $(seq $F 4 $L); do b=$((a + 3 < L ? a + 3 : L)); t=$(date +%s); seq $a $b | xargs -P 4 -I{} bash $H/deepone.sh $W $D/parent.bin $G $D/sp {}
  for k in $(seq $a $b); do o=$D/sp/deep.$k; [ -s $o.ok ] || die "shard $k: $(tail -1 $o.log)"; [ -s $W/keep/deep/$k.pack ] || { $PY $H/pack.py $W pack $o $D/$k.pack > /dev/null && $PY $H/pack.py $W unpack $D/$k.pack $D/back && cmp $o.rec $D/back.rec && cmp $o.rec.val $D/back.rec.val && mv $D/$k.pack $W/keep/deep/$k.pack && cp $o.ok $W/keep/deep/$k.ok || die "packing $k"; rm -f $D/back.rec $D/back.rec.val; }; done
  hub status "deep: $((b - F + 1)) of $((L - F + 1)) shards, last four $(($(date +%s) - t)) s"; done
hub status "deep: ALL DONE, $F to $L"
