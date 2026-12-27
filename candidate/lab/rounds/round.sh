#!/bin/bash
# round.sh W MYBRANCH: after every four shards on the training machine (AFTER of make.sh). Brings in this machine's own shards and those in $STORE (deleted there once they are here), thin or whole ($KIND), and when $NEW new ones are together (60 = 600,000 games) plays one round: $ST steps from the newest player on the newest $WIN shards, then 2,000 quick games against its parent.
# If the interval's upper end is under 50 the parent plays on; twice in a row and everything stops. The player goes to the branch, where the others fetch it. A twentieth of the games, by game, is never trained on (apart.py). W/rounds.txt: one line a round. After round $LOOK one look for drift against c64, after round $ROUNDS the end.
W=$1; ME=$2; H=$(cd "$(dirname "$0")" && pwd); SW=$H/../swarm; ROOT=${HUBREPO:-$(git -C "$H" rev-parse --show-toplevel)}; PY=$W/venv/bin/python; NEW=${NEW:-60}; WIN=${WIN:-120}; ST=${STEPS:-12000}; mkdir -p $W/{in,got}; [ -s $W/store.txt ] && read STORE KIND < $W/store.txt; touch $W/have.txt $W/rounds.txt
hub() { python3 $SW/hub.py $W $ROOT $ME $ME "$@"; }; rm -f $W/hub.index.lock; [ -s $W/keep/player.bin ] || hub put $W/nets/player.bin $W/rounds.txt
into() { mv $1 $W/got/$2.pack; grep -qx "$2" $W/have.txt || echo $2 >> $W/have.txt; }      # have.txt: names in the order they came; the shards wait packed and are unpacked only for the training (120 whole ones are 34 GB)
for p in $W/out/*.pack; do n=$(basename $p .pack); [ -e $p ] && ! grep -qx "$n" $W/have.txt || continue; if [ "$KIND" = whole ]; then ln -f $p $W/got/$n.new; else $PY $SW/pack.py $W rethin $p $W/got/$n.new > /dev/null || continue; fi; into $W/got/$n.new $n; done
# shards of other machines: only once W/store.on exists, which is made when a round ends (or by hand before round 1), so nobody joins inside a round; only the newest player's games, and at most 8 shards a round of the one before it (those that were on the way)
now=$(sha256sum $W/nets/player.bin | cut -c1-8); old=$(grep -v ^halt $W/rounds.txt | awk -v n=$now '$4 != n {o = $4} END {print o}'); u=$(grep -v ^halt $W/rounds.txt | tail -n1 | cut -d' ' -f2)
[ -z "$STORE" ] || [ ! -e $W/store.on ] || for f in $(python3 $H/store.py $STORE names); do n=${f%.*}; id=${f%%.*}
  if ! grep -qx "$n" $W/have.txt; then late=$(tail -n +$((${u:-0} + 1)) $W/have.txt | grep -c "^${old:-none}\.")
    if [ $id = $now ] || { [ $id = "$old" ] && [ $late -lt 8 ]; }; then python3 $H/store.py $STORE take $f $W/got/$n.new && into $W/got/$n.new $n; rm -f $W/got/$n.new; else echo "$n" >> $W/refused.txt; python3 $H/store.py $STORE drop $f; fi; fi
  grep -qx "$n" $W/have.txt && python3 $H/store.py $STORE drop $f; done
grep -q ^halt $W/rounds.txt && { touch $W/make.stop; exit 0; }
k=$(($(wc -l < $W/rounds.txt) + 1)); used=$(tail -n1 $W/rounds.txt | cut -d' ' -f2); used=${used:-0}; all=$(wc -l < $W/have.txt)
if [ ! -s $W/round.now ]; then [ $((all - used)) -ge $NEW ] || exit 0; echo $all > $W/round.now; fi; all=$(cat $W/round.now)      # a round that was begun keeps its games
rm -f $W/sp/win.*; i=0; for n in $(head -n $all $W/have.txt | tail -n $WIN); do i=$((i + 1)); for e in .rec .rec.val; do ln -s $W/in/$n$e $W/sp/win.$i$e; done; done
hub status "round $k: $i shards, $((all - used)) of them new, $(cut -d. -f1 <(head -n $all $W/have.txt | tail -n $((all - used))) | sort | uniq -c | tr '\n' ' ')"
[ -s $W/nets/parent.$k.bin ] || cp $W/nets/player.bin $W/nets/parent.$k.bin
un() { [ -e $W/in/$1.ok ] || { $PY $SW/pack.py $W unpack $W/got/$1.pack $W/in/$1 && touch $W/in/$1.ok; }; }; export -f un; export W PY SW
[ -s $W/nets/r$k.pt ] || { head -n $all $W/have.txt | tail -n $WIN | xargs -P 3 -I{} bash -c 'un {}' || { hub status "round $k: UNPACKING FAILED, $(df -BG --output=avail $W | tail -1) free"; exit 1; }; }
[ -s $W/nets/r$k.pt ] || $PY $SW/apart.py $W $W/nets/r$k --init $W/nets/parent.$k.bin --files win.{} --shards 1:$i --parts 1 --mine 0 --procs 4 --local $ST --every ${EVERY:-500} --seed $k --port ${PORT:-29535} >> $W/logs/r$k.log 2>&1 || { hub status "round $k: TRAINING FAILED: $(tail -1 $W/logs/r$k.log)"; exit 1; }
rm -rf $W/in; Q=steps=48:mine=14:theirs=14:inner=5:floor=1
[ -s $W/match.r$k.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/r$k.bin:$Q sal:$W/nets/parent.$k.bin:$Q ${PAIRS:-1000} 4 $((50000 + k)) teams/dev.txt same) > $W/match.tmp 2>&1 && mv $W/match.tmp $W/match.r$k.txt || { hub status "round $k: MATCH FAILED"; exit 1; }; }
s=$(grep -o "[0-9.]*% ± [0-9.]*" $W/match.r$k.txt | head -1); v=$(python3 -c "import sys; a, b = sys.argv[1].split('% ± '); print('worse' if float(a) + float(b) < 50 else 'on')" "$s") || { hub status "round $k: MATCH NOT READABLE"; exit 1; }
[ $v = worse ] || cp $W/nets/r$k.bin $W/nets/player.tmp && [ $v = on ] && mv $W/nets/player.tmp $W/nets/player.bin
[ -s $W/store.txt ] && touch $W/store.on; echo "$k $all $i $(sha256sum $W/nets/parent.$k.bin | cut -c1-8) $(sha256sum $W/nets/r$k.bin | cut -c1-8) $s $v" >> $W/rounds.txt; rm -f $W/round.now $W/x/r$k.*
cp $W/logs/r$k.log $W/train.r$k.log; hub put $W/nets/player.bin $W/nets/r$k.bin $W/rounds.txt $W/match.r$k.txt $W/train.r$k.log; hub status "round $k: $(tail -n1 $W/rounds.txt)"
rm -rf $W/in; head -n $((all > WIN ? all - WIN : 0)) $W/have.txt | while read n; do rm -f $W/got/$n.pack; done      # out of the window for good
halt() { echo "halt $*" >> $W/rounds.txt; hub put $W/rounds.txt; hub status "ROUNDS ENDED: $*"; touch $W/make.stop; exit 0; }      # the other machines read it in rounds.txt
[ $(tail -n2 $W/rounds.txt | grep -c worse) = 2 ] && halt "two rounds in a row clearly worse than the parent"
if [ $k = ${LOOK:-5} ]; then      # one look for drift: 8,000 quick games of the player against c64; it can only stop the run
  [ -s $W/match.look.txt ] || { (cd $W/sal/salamence; target/release/arena sal:$W/nets/player.bin:$Q sal:$W/nets/c64.bin:$Q ${LPAIRS:-4000} 4 50100 teams/dev.txt same) > $W/match.tmp 2>&1 && mv $W/match.tmp $W/match.look.txt || { hub status "LOOK FAILED"; exit 1; }; }
  hub put $W/match.look.txt; s=$(grep -o "[0-9.]*% ± [0-9.]*" $W/match.look.txt | head -1); hub status "look after round $k, against c64: $s"; python3 -c "import sys; a, b = sys.argv[1].split('% ± '); sys.exit(float(a) + float(b) < 50.5)" "$s" || halt "the look after round $k: $s against c64"; fi
[ $k -ge ${ROUNDS:-10} ] && halt "all $k rounds played; the player is $(sha256sum $W/nets/player.bin | cut -c1-8)"; exit 0
