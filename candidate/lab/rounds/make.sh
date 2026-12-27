#!/bin/bash
# make.sh W MYBRANCH FIRST LAST GB: self-play on one machine for as long as wanted. Shards FIRST..LAST of 10,000 games, four at a time, each four played by the newest player: W/nets/player.bin (the first is c64). Every shard is packed (../swarm/pack.py), whole, to W/out/NET.SHARD.pack, checked by unpacking, and its raw files are deleted. NET = the first 8 letters of the network's sha256.
# AFTER (environment): a command that runs after every four shards with W and MYBRANCH: send.sh on a machine that only makes games, round.sh on the one that trains.
# Stops when GB (default 8) or less is free, or when W/make.stop exists. Nothing is sent: only counts and checksums (made.txt) go to the branch. Start it again after a stop: finished shards are skipped.
W=$1; ME=$2; F=$3; L=$4; GB=${5:-8}; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; G=${GAMES:-10000}; PY=$W/venv/bin/python; mkdir -p $W/{out,logs,sp,nets,keep}
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $SW/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "make: FAILED, $*"; exit 1; }
rm -f $W/hub.index.lock $W/make.stop; [ -s $W/nets/player.bin ] || cp $W/nets/c64.bin $W/nets/player.bin; hub status "make: start $F to $L"; n=0; [ -z "$AFTER" ] || $AFTER $W $ME >> $W/logs/after.log 2>&1
export W PY SW G; pk() { o=$W/out/$1.$2; s=$W/sp/$1.$2; [ -s $o.pack ] && return; $PY $SW/pack.py $W pack $s $o.new > /dev/null && $PY $SW/pack.py $W unpack $o.new $s.back && cmp $s.rec $s.back.rec && cmp $s.rec.val $s.back.rec.val && mv $o.new $o.pack && rm -f $s.rec $s.rec.val $s.back.rec $s.back.rec.val; }; export -f pk
for a in $(seq $F 4 $L); do b=$((a + 3 < L ? a + 3 : L)); [ -e $W/make.stop ] && { hub status "make: stopped as asked before shard $a"; exit; }
  [ $(for k in $(seq $a $b); do ls $W/out/*.$k.pack 2>/dev/null | head -1; done | wc -l) = $((b - a + 1)) ] && [ $(grep -cE "^($(seq -s '|' $a $b)) " $W/made.txt 2>/dev/null || true) = $((b - a + 1)) ] && continue
  [ $(df -BG --output=avail $W | tail -1 | tr -dc 0-9) -gt $GB ] || { hub status "make: FULL, stopped before shard $a"; exit; }
  # a four that was begun is finished by the network that began it
  p=$(ls $W/sp/*.$a.net 2>/dev/null | head -1); if [ -z "$p" ]; then id=$(sha256sum $W/nets/player.bin | cut -c1-8); cp $W/nets/player.bin $W/nets/$id.bin; touch $W/sp/$id.$a.net; else id=$(basename $p .$a.net); fi
  t=$(date +%s); bash $SW/gen.sh $W $W/nets/$id.bin $a $b $G; for k in $(seq $a $b); do [ -s $W/sp/$id.$k.ok ] || die "self-play, shard $k: $(tail -1 $W/sp/$id.$k.log)"; done; u=$(date +%s)
  seq $a $b | xargs -P 1 -I{} bash -c "pk $id {}"; for k in $(seq $a $b); do [ -s $W/out/$id.$k.pack ] || die "packing, shard $k"; grep -qs "^$k " $W/made.txt || echo "$k $id $G $(cat $W/sp/$id.$k.ok) $(stat -c %s $W/out/$id.$k.pack) $(sha256sum < $W/out/$id.$k.pack | cut -c1-16)" | tee -a $W/made.txt > /dev/null; done
  n=$((n + 1)); [ $((n % ${SAY:-2})) = 1 ] || [ $b = $L ] && { hub put $W/made.txt; hub status "make: $(wc -l < $W/made.txt) shards, last four $((u - t)) s of games and $(($(date +%s) - u)) s of packing, $(df -BG --output=avail $W | tail -1 | tr -d ' ') free"; }
  [ -z "$AFTER" ] || $AFTER $W $ME >> $W/logs/after.log 2>&1 || { [ -n "$LEAD" ] || die "AFTER: $(tail -1 $W/logs/after.log)"; }
done; hub put $W/made.txt; hub status "make: ALL DONE"
