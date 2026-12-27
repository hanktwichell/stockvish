#!/bin/bash
# fade.sh ROLE W MYBRANCH OTHERBRANCH: after test.sh is ALL DONE on both. Trains apart once more on the same games with the outer momentum fading to nothing, parts 0 to 3 on `together`'s machine, 4 to 7 on `apart`'s; then 4,000 pairs of quick games: on `together`'s machine fading against fixed, on `apart`'s fading against together; `together` also reads the share.
ROLE=$1; W=$2; ME=$3; OT=$4; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; ST=${STEPS:-1500}; PAIRS=${PAIRS:-4000}
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; PY=$W/venv/bin/python; rm -f $W/hub.index.lock; hub status "fade: start $ROLE"
[ $ROLE = together ] && { m=0,1,2,3; seed=7201; vs=apart; } || { m=4,5,6,7; seed=7202; vs=together; }
[ -s $W/nets/$vs.bin ] || { hub status "fade: FAILED, no network $vs"; exit 1; }
[ -s $W/nets/fade.pt ] || $PY $H/apart.py $W $W/nets/fade --init $W/nets/a64.bin --files c64.{} --shards 101:132 --parts 8 --mine $m --procs 1 --local $ST --every ${EVERY:-250} --fade 1 --port ${PORT:-29532} --hub "python3 $H/hub.py $W $ROOT $ME $ME,$OT" >> $W/logs/fade.log 2>&1 || { hub status "fade: TRAINING FAILED: $(tail -2 $W/logs/fade.log | tr '\n' ' ')"; exit 1; }
cp $W/logs/fade.log $W/train.fade.$ROLE.log; hub put $W/nets/fade.bin $W/train.fade.$ROLE.log; hub status "fade: trained, $(sha256sum $W/nets/fade.bin | cut -c1-16)"
Q=steps=48:mine=14:theirs=14:inner=5:floor=1
[ -s $W/match.$seed.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/fade.bin:$Q sal:$W/nets/$vs.bin:$Q $PAIRS 4 $seed teams/dev.txt same) > $W/match.tmp 2>&1 && mv $W/match.tmp $W/match.$seed.txt || { hub status "fade: MATCH FAILED"; exit 1; }; }
[ $ROLE = apart ] || $PY $H/share.py $W c64.{} 101:132 133:135 $W/nets/a64.bin $W/nets/together.bin $W/nets/apart.bin $W/nets/fade.bin > $W/share.fade.txt 2>&1
hub put $W/match.$seed.txt $(ls $W/share.fade.txt 2>/dev/null); hub status "fade: ALL DONE"
