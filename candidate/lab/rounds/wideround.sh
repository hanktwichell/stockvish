#!/bin/bash
# wideround.sh W MYBRANCH N ROUND NET: one round of ../../docs/WIDE_ROUNDS.md on helpers N = 1 to 8. NET = BRANCH/FILE.bin:SHA8, the round's player and the pupil's start (round 1: the taught wide network w4; round 2: round 1's network).
#   play  every helper: 15 shards of 10,000 games by NET with 16-bit weights and the settings of our earlier rounds (../swarm/gen.sh); shard = seed = 20000 + 1000 ROUND + 15 (N - 1) + 1 to 15; packed, checked, sent on its own branch (store.py own:)
#   learn helper 1: all 120 shards and nothing else, 12,000 steps from NET (apart.py, seed 20 + ROUND); a twentieth of the games, by game, is held back as always
#   match every helper: 1,000 pairs, 48 steps a move, seed 55000 + 1000 ROUND + N: round 1 against NET (its parent), round 2 against START, the wide network of round 0. 16,000 games in all. The status never shows a score; nobody opens wr.ROUND.match.N.txt before all eight are there (then wideround.py).
# Start it again after a stop: finished shards, the training's last exchange and a finished match stay. Trial: GAMES, SHARDS (a helper), HELPERS, STEPS, EVERY, PAIRS, BASE (first shard and seed offset) and PRE (branch names).
W=$1; ME=$2; N=$3; R=$4; NET=$5; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PY=$W/venv/bin/python; G=${GAMES:-10000}; K=${SHARDS:-15}; M=${HELPERS:-8}; BASE=${BASE:-0}; PRE=${PRE:-claude/garchomp-helper-}; START=${START:-claude/garchomp-helper-5/w4.bin:6d5bda3a}
hub() { python3 $SW/hub.py $W $ROOT $ME $ME "$@"; }; say() { hub status "wide round $R: $*"; }; die() { say "FAILED, $*"; exit 1; }; sum() { sha256sum $1 2>/dev/null | cut -c1-8; }
mkdir -p $W/{logs,keep,nets,sp,out,wr}; exec 9> $W/lock; flock -n 9 || { echo "something else runs here"; exit 1; }; rm -f $W/hub.index.lock
bash $SW/setup.sh $W > $W/logs/wr.setup.txt 2>&1 9>&- || die "setup: $(tail -1 $W/logs/wr.setup.txt)"; [ -n "$TRIAL" ] || cmp -s $W/check.txt $SW/reference.txt || { bash $SW/check.sh $W > $W/logs/wr.check.txt 2>&1 9>&-; cmp -s $W/check.txt $SW/reference.txt || die "self-play check: this machine plays other games"; }
net() { local f=${1%:*} s=${1##*:} o=$W/nets/${1##*:}.bin; [ "$(sum $o)" = $s ] || { timeout 900 python3 $SW/hub.py $W $ROOT $ME $ME get ${f%/*} ${f##*/} $o.new && mv $o.new $o; }; [ "$(sum $o)" = $s ]; }
net $NET || die "no $NET"; net $START || die "no $START"; id=${NET##*:}; st=${START##*:}; F=$((20000 + 1000 * R + BASE + K * (N - 1) + 1)); L=$((F + K - 1)); export W PY SW HELPERS=$PRE
# play
[ -e $W/wr/$R.sent ] || { say "plays shards $F to $L with $id, $(df -BG --output=avail $W | tail -1 | tr -d ' ') free"; t=$(date +%s); bash $SW/gen.sh $W $W/nets/$id.bin $F $L $G 9>&-; u=$(date +%s)
  for k in $(seq $F $L); do o=$W/out/$id.$k; s=$W/sp/$id.$k; [ -s $s.ok ] || die "self-play, shard $k: $(tail -1 $s.log)"
    [ -s $o.pack ] || { $PY $SW/pack.py $W pack $s $o.new > /dev/null && $PY $SW/pack.py $W unpack $o.new $s.back && cmp $s.rec $s.back.rec && cmp $s.rec.val $s.back.rec.val && mv $o.new $o.pack || die "packing, shard $k"; rm -f $s.rec $s.rec.val $s.back.rec $s.back.rec.val; }
    [ -e $o.sent ] || { python3 $H/store.py own:$W:$N send $o.pack $id.$k.$(sha256sum < $o.pack | cut -c1-16) && touch $o.sent || die "sending, shard $k"; }; done
  touch $W/wr/$R.sent; say "$K shards played in $((u - t)) s and sent"; }
# learn
if [ $N = 1 ] && [ ! -s $W/nets/wr$R.bin ]; then D=$W/wr/got; mkdir -p $D $W/in; n=0
  while :; do for f in $(python3 $H/store.py own:$W:1 names); do k=${f#$id.}; k=${k%%.*}; case $f in $id.*) [ $k -gt $((20000 + 1000 * R + BASE)) ] && [ $k -le $((20000 + 1000 * R + BASE + K * M)) ] && [ ! -s $D/$id.$k.pack ] && python3 $H/store.py own:$W:1 take $f $D/$id.$k.pack;; esac; done
    for k in $(seq $F $L); do ln -f $W/out/$id.$k.pack $D/$id.$k.pack; done; n=$(ls $D/$id.*.pack | awk -F. -v a=$((20000 + 1000 * R + BASE)) -v b=$((K * M)) '$(NF-1) > a && $(NF-1) <= a + b' | wc -l); [ $n = $((K * M)) ] && break; sleep 60; done
  un() { [ -e $W/in/$1.ok ] || { $PY $SW/pack.py $W unpack $W/wr/got/$1.pack $W/in/$1 && touch $W/in/$1.ok; }; }; export -f un; seq $((20000 + 1000 * R + BASE + 1)) $((20000 + 1000 * R + BASE + K * M)) | sed "s/^/$id./" > $W/wr/$R.shards.txt
  say "learns, ${STEPS:-12000} steps from $id, $n shards"; xargs -P 3 -I{} bash -c 'un {}' < $W/wr/$R.shards.txt > $W/logs/wr$R.unpack 2>&1 || die "unpacking: $(tail -1 $W/logs/wr$R.unpack)"
  rm -f $W/sp/wr.*; i=0; while read x; do i=$((i + 1)); for e in .rec .rec.val; do ln -s $W/in/$x$e $W/sp/wr.$i$e; done; done < $W/wr/$R.shards.txt
  $PY $SW/apart.py $W $W/nets/wr$R --init $W/nets/$id.bin --net big:128:3:4 --files wr.{} --shards 1:$n --parts 1 --mine 0 --procs 4 --local ${STEPS:-12000} --every ${EVERY:-500} --seed $((20 + R)) --port 29541 >> $W/logs/wr$R.log 2>&1 9>&- || die "training: $(tail -1 $W/logs/wr$R.log)"; rm -rf $W/in; fi
[ $N = 1 ] && { cp $W/logs/wr$R.log $W/train.wr$R.log; sha256sum $(sed "s|^|$W/wr/got/|; s|$|.pack|" $W/wr/$R.shards.txt) | sed "s|  .*/|  |" > $W/shards.wr$R.txt; touch $W/keep/taken.txt; python3 $H/store.py own:$W:1 names | grep "^$id\." >> $W/keep/taken.txt      # learned from: the makers take them off their branches with their next shard
  hub put $W/nets/wr$R.bin $W/train.wr$R.log $W/shards.wr$R.txt; say "network $(sum $W/nets/wr$R.bin) is there"; }
# match
[ $N = 1 ] || { say "waits for the network"; hub get ${PRE}1 wr$R.bin $W/nets/wr$R.new; mv $W/nets/wr$R.new $W/nets/wr$R.bin; }; new=$(sum $W/nets/wr$R.bin); [ $R = 1 ] && old=$id || old=$st; Q=steps=48:mine=14:theirs=14:inner=5:floor=1; o=$W/wr.$R.match.$N.txt
[ -s $o ] || { say "match, $new against $old"; (cd $W/sal/salamence; echo "$new $old seed $((55000 + 1000 * R + BASE + N))"; target/release/arena sal:$W/nets/wr$R.bin:$Q sal:$W/nets/$old.bin:$Q ${PAIRS:-1000} 4 $((55000 + 1000 * R + BASE + N)) teams/dev.txt same) > $o.tmp 2>&1 9>&- && grep -q ' ± ' $o.tmp && mv $o.tmp $o || die "match: $(tail -1 $o.tmp)"; }; hub put $o; say "ALL DONE"
