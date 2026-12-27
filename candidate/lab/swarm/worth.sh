#!/bin/bash
# worth.sh ROLE W MYBRANCH OTHERBRANCH: do eight times the games make a stronger player? `together` (320,000 games) against `alone` (40,000 games, the better of two lengths), 8,000 pairs of quick games a machine, seeds 7401 and 7402. `apart`'s machine trains `alone`; meanwhile the other packs one shard small and back (pack.py). Start it again after a stop: finished steps are skipped.
ROLE=$1; W=$2; ME=$3; OT=$4; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "worth: FAILED, $1: $(tail -2 ${2:-/dev/null} | tr '\n' ' ')"; exit 1; }
rm -f $W/hub.index.lock; hub status "worth: start $ROLE"; [ -s $W/nets/together.bin ] || die "no network together"
[ $ROLE = apart ] && { seed=7402; bash $H/alone.sh $W $ME || die "alone" $W/alone.txt; hub status "worth: alone trained"; } || { seed=7401; [ -s $W/pack.txt ] || { $W/venv/bin/python $H/pack.py $W test $W/sp/c64.101 ${GAMES:-10000} > $W/pack.tmp 2>&1; mv $W/pack.tmp $W/pack.txt; hub put $W/pack.txt; }; [ -s $W/nets/alone.bin ] || python3 $H/hub.py $W $ROOT $ME $ME get $OT alone.bin $W/nets/alone.bin; }
Q=steps=48:mine=14:theirs=14:inner=5:floor=1
[ -s $W/match.$seed.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/together.bin:$Q sal:$W/nets/alone.bin:$Q ${PAIRS:-8000} 4 $seed teams/dev.txt same) > $W/match.tmp 2>&1 && mv $W/match.tmp $W/match.$seed.txt || die "match" $W/match.tmp; }
hub put $W/match.$seed.txt; hub status "worth: ALL DONE"
