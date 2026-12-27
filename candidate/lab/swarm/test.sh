#!/bin/bash
# test.sh ROLE W MYBRANCH OTHERBRANCH: the two-helper test. ROLE together | apart. Both make the same 350,000 games by c64 (shards 101 to 135, 10,000 each; the last three only to measure), then train a64 on the first 320,000: `together` in one place, 12,000 steps; `apart` in eight parts of 1,500 steps
# with an exchange every 250, through real pushes. Then each plays 4,000 pairs of quick games between the two networks, on its own seed. Start it again after a stop: finished steps are skipped.
ROLE=$1; W=$2; ME=$3; OT=$4; H=$(cd "$(dirname "$0")" && pwd); ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; G=${GAMES:-10000}; ST=${STEPS:-1500}; PAIRS=${PAIRS:-4000}      # smaller only for a dry run
 mkdir -p $W/{x,keep,logs,sp,nets,pool}; exec 9> $W/lock; flock -n 9 || { echo "already running"; exit; }
hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; PY=$W/venv/bin/python
hub status "start $ROLE, up since $(uptime -s)"
bash $H/setup.sh $W > $W/logs/setup.log 2>&1 || { hub status "SETUP FAILED: $(tail -3 $W/logs/setup.log | tr '\n' ' ')"; exit 1; }
[ -s $W/check.txt ] || { bash $H/check.sh $W > $W/check.tmp && mv $W/check.tmp $W/check.txt; }; hub status "$(tail -2 $W/logs/setup.log | tr '\n' ' ') | $(cat $W/check.txt)"
cmp -s $W/check.txt $H/reference.txt || { hub status "NOT THE SAME PLAY as reference.txt: stopped"; exit 1; }
(while sleep 1800; do hub status "$(ls $W/sp/*.ok 2>/dev/null | wc -l) shards, $(df -BG --output=avail $W | tail -1) free, $(tail -qn1 $W/logs/train.log 2>/dev/null)"; done) 9>&- & S=$!; trap "kill $S" EXIT
t0=$(date +%s); bash $H/gen.sh $W $W/nets/c64.bin 101 135 $G; [ $(ls $W/sp/c64.1[0-3][0-9].ok | wc -l) = 35 ] || { hub status "SELF-PLAY FAILED"; exit 1; }
(cd $W/sp; for k in $(seq 101 135); do echo "$k $(cat c64.$k.ok)"; done) > $W/sums.txt; hub put $W/sums.txt; hub status "games done after $(($(date +%s) - t0)) s, $(du -sBM $W/sp | cut -f1)"
[ -s $W/nets/$ROLE.pt ] || { A="$H/apart.py $W $W/nets/$ROLE --init $W/nets/a64.bin --files c64.{} --shards 101:132"
  if [ $ROLE = together ]; then $PY $A --parts 1 --mine 0 --procs 4 --local $((8 * ST)) --every $((2 * ST)) --port ${PORT:-29531}; else $PY $A --parts 8 --procs 1 --local $ST --every ${EVERY:-250} --hub "python3 $H/hub.py $W $ROOT $ME $ME"; fi >> $W/logs/train.log 2>&1 || { hub status "TRAINING FAILED: $(tail -2 $W/logs/train.log | tr '\n' ' ')"; exit 1; }; }
rm -rf $W/keep/x; cp $W/logs/train.log $W/train.$ROLE.log; hub put $W/nets/$ROLE.bin $W/nets/$ROLE.pt $W/train.$ROLE.log; hub status "trained"
o=$([ $ROLE = together ] && echo apart || echo together); for e in bin; do [ -s $W/nets/$o.$e ] || python3 $H/hub.py $W $ROOT $ME $ME get $OT $o.$e $W/nets/$o.$e; done
Q=steps=48:mine=14:theirs=14:inner=5:floor=1; seed=$([ $ROLE = together ] && echo 7101 || echo 7102)
[ -s $W/match.$seed.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/apart.bin:$Q sal:$W/nets/together.bin:$Q $PAIRS 4 $seed teams/dev.txt same) > $W/match.tmp 2>&1; mv $W/match.tmp $W/match.$seed.txt; }
[ $ROLE = apart ] || $PY $H/share.py $W c64.{} 101:132 133:135 $W/nets/a64.bin $W/nets/together.bin $W/nets/apart.bin > $W/share.txt 2>&1
hub put $W/match.$seed.txt $(ls $W/share.txt 2>/dev/null); hub status "ALL DONE"
