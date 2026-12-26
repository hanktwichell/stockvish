#!/bin/bash
# loop.sh FROM TO GAMES STEPS: self-play rounds. Round r plays with nets r(r-1), trains from its weights on the last WINDOW rounds and people's games.
. /home/user/cache/rand/denv.sh; W=${WINDOW:-4}; P=/home/user/cache/rand/sp; mkdir -p $P; C=${CORES:-4}
for r in $(seq $1 $2); do p=$((r-1)); [ -e $N/stop ] && exit
  [ -s $P/r$r.ok ] || { $N/bin/gen2 $N/r$p.bin $R/teams_b.txt $P/r$r.rec $3 $C $((1000+r)) other=$N/h0.bin full=0.3 ${GEN} > $N/gen$r.log 2>&1 && echo ok > $P/r$r.ok; } || exit 1
  d=""; for k in $(seq $((r>W ? r-W+1 : 1)) $r); do d="$d $P/r$k.rec:4 $P/r$k.rec.v"; done
  python3 train/train.py $N/tables.json $N/r$r --init $N/r$p.pt --data $d --td ${TD:?} --steps $4 --bs 2048 --threads $C --seed $r ${TRAIN} 2>&1 | grep -v c10d > $N/train$r.log || exit 1
  cp $N/r$r.bin $N/r$r.pt $R/
  o=$((r-W)); [ $o -ge 1 ] && rm -f $P/r$o.rec $P/r$o.rec.v
  S="steps=48:mine=14:theirs=14:inner=5"
  { echo "round $r: $(tail -1 $N/gen$r.log)"; tail -1 $N/train$r.log | cut -c1-500
    $N/bin/arena dit:$N/r$r.bin:$S dit:$N/r$p.bin:$S 200 $C $r $R/teams_a.txt
    $N/bin/arena dit:$N/r$r.bin:$S human 200 $C 52 $R/teams_a.txt; } >> $N/rounds.txt 2>&1
done
