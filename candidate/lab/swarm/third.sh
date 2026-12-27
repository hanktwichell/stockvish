#!/bin/bash
# third.sh ROLE W MYBRANCH OTHERBRANCH FADE: the separate test of training apart (log, "The separate test of training apart"), only if fade.sh missed its marks. FADE 1 if fading was clearly better on loss, else 0.
# `together`'s machine makes 60,000 new games by c64 that nobody learns from (shards 141 to 152), `apart`'s trains one part's games alone, 1,500 and 6,000 steps, and picks the better on the OLD held-out games. Then both train eight parts of 6,000 steps, an exchange every 250.
# Then each plays 8,000 pairs of quick games, apart against alone; `together`'s machine reads the loss on the new games. Start it again after a stop: finished steps are skipped.
ROLE=$1; W=$2; ME=$3; OT=$4; FADE=${5:?}; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; ST=${STEPS:-6000}; SH=${SHORT:-1500}; EV=${EVERY:-250}; PAIRS=${PAIRS:-8000}; G=${GAMES:-5000}
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "third: FAILED, $1: $(tail -2 ${2:-/dev/null} | tr '\n' ' ')"; exit 1; }
PY=$W/venv/bin/python; rm -f $W/hub.index.lock; hub status "third: start $ROLE, fade $FADE"; T="$H/apart.py $W"
if [ $ROLE = together ]; then
  bash $H/gen.sh $W $W/nets/c64.bin 141 152 $G; [ $(ls $W/sp/c64.1[45][0-9].ok | wc -l) = 12 ] || die "self-play"
  (cd $W/sp; for k in $(seq 141 152); do echo "$k $(cat c64.$k.ok)"; done) > $W/sums.third.txt; hub put $W/sums.third.txt; m=0,1,2,3; seed=7301
else
  i=0; for k in 101 109 117 125; do i=$((i + 1)); for e in .rec .rec.val; do ln -sf c64.$k$e $W/sp/one.$i$e; done; done
  for n in $SH $ST; do [ -s $W/nets/alone$n.pt ] || $PY $T $W/nets/alone$n --init $W/nets/a64.bin --files one.{} --shards 1:4 --parts 1 --mine 0 --procs 4 --local $n --every $EV --port ${PORT:-29533} >> $W/logs/alone$n.log 2>&1 || die "alone $n" $W/logs/alone$n.log; done
  [ -s $W/nets/alone.bin ] || { $PY $H/third.py $W pick $W/nets/alone$SH.bin $W/nets/alone$ST.bin > $W/alone.txt 2>&1 && cp $W/nets/alone$([ "$(tail -1 $W/alone.txt)" = 0 ] && echo $SH || echo $ST).bin $W/nets/alone.bin || die "pick" $W/alone.txt; }
  cat $W/logs/alone$SH.log $W/logs/alone$ST.log > $W/train.alone.log; hub put $W/alone.txt $W/nets/alone.bin $W/train.alone.log; m=4,5,6,7; seed=7302
fi; hub status "third: first half done"
[ -s $W/nets/long.pt ] || $PY $T $W/nets/long --init $W/nets/a64.bin --files c64.{} --shards 101:132 --parts 8 --mine $m --procs 1 --local $ST --every $EV --fade $FADE --port ${PORT:-29533} --hub "python3 $H/hub.py $W $ROOT $ME $ME,$OT" >> $W/logs/long.log 2>&1 || die "training" $W/logs/long.log
cp $W/logs/long.log $W/train.long.$ROLE.log; hub put $W/nets/long.bin $W/train.long.$ROLE.log; hub status "third: trained, $(sha256sum $W/nets/long.bin | cut -c1-16)"
[ -s $W/nets/alone.bin ] || python3 $H/hub.py $W $ROOT $ME $ME get $OT alone.bin $W/nets/alone.bin; Q=steps=48:mine=14:theirs=14:inner=5:floor=1
[ $ROLE = apart ] || [ -s $W/third.txt ] || { $PY $H/third.py $W read > $W/third.tmp 2>&1 && mv $W/third.tmp $W/third.txt || die "reading" $W/third.tmp; }
[ -s $W/match.$seed.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/long.bin:$Q sal:$W/nets/alone.bin:$Q $PAIRS 4 $seed teams/dev.txt same) > $W/match.tmp 2>&1 && mv $W/match.tmp $W/match.$seed.txt || die "match" $W/match.tmp; }
hub put $W/match.$seed.txt $(ls $W/third.txt $W/third.new.npz $W/third.old.npz 2>/dev/null); hub status "third: ALL DONE"
