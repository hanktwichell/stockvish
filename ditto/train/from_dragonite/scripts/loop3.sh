#!/bin/bash
# loop3.sh FROM TO GAMES STEPS: self-play rounds with the larger network (big:128:3:4) and the corrected damage estimates; b(r-1) plays, b(r) learns
. /home/user/cache/rand/denv.sh; W=${WINDOW:-4}; P=$R/sp; C=4
while pgrep -f cache.d19q >/dev/null; do sleep 3; done
for r in $(seq $1 $2); do p=$((r-1)); [ -e $N/stop ] && exit
  [ -s $P/r$r.ok ] || { $N/bin/gen3 $N/b$p.bin $R/teams_b.txt $P/r$r.rec $3 $C $((1000+r)) other=$N/h0.bin full=0.3 > $N/genb$r.log 2>&1 && echo ok > $P/r$r.ok; } || exit 1
  d=""; for k in $(seq $((r>W ? r-W+1 : 1)) $r); do d="$d $P/r$k.rec:4 $P/r$k.rec.v"; done
  python3 -u train/train.py $N/tables.json $N/b$r --net big:128:3:4 --init $N/b$p.pt --data $d --td 0.8 --steps $4 --bs 2048 --threads $C --seed $r 2>&1 | grep --line-buffered -v c10d > $N/trainb$r.log || exit 1
  cp $N/b$r.bin $N/b$r.pt $R/
  o=$((r-W)); [ $o -ge 1 ] && rm -f $P/r$o.rec $P/r$o.rec.v
  { echo "round $r (larger): $(tail -1 $N/genb$r.log)"; tail -1 $N/trainb$r.log | cut -c1-900
    $N/bin/arena3 dit:$N/b$r.bin:ms=250 dit:$N/r4.bin:ms=250 200 $C $((400+r)) $R/teams_a.txt; } >> $N/roundsb.txt 2>&1
done
