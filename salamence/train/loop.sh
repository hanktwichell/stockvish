#!/bin/bash
# Self-play rounds: loop.sh DIR FROM TO GAMES CORES "GEN SETTINGS" "TRAIN SETTINGS". DIR holds tables.json, train_all.txt, nets/, sp/, logs/.
# Round r plays with nets/r$((r-1)).bin, trains on the last WINDOW rounds from the previous weights, and scores itself
# against the round before, the human-like player and (if DRAG is set) a held-out opponent.
D=$1; FROM=$2; TO=$3; GAMES=$4; CORES=$5; GEN=$6; TRAIN=$7; WINDOW=${WINDOW:-4}; B=${B:?where the binaries are}; PY=${PY:?python}; HERE=$(cd "$(dirname "$0")" && pwd); DEV=$HERE/../teams/dev.txt
NC=$(echo $CORES | tr ',' '\n' | wc -l); cd "$D"; mkdir -p sp logs
for r in $(seq $FROM $TO); do
  p=$((r-1)); [ -e stop ] && exit
  [ -s sp/r$r.rec.ok ] || { taskset -c $CORES $B/gen nets/r$p.bin train_all.txt sp/r$r.rec $GAMES $NC $((1000+r)) other=nets/human.bin $GEN > logs/gen$r.log 2>&1 && echo ok > sp/r$r.rec.ok; }
  data=""; for k in $(seq $((r>WINDOW ? r-WINDOW+1 : 1)) $r); do data="$data sp/r$k.rec"; done
  taskset -c $CORES $PY $HERE/train.py tables.json nets/r$r --init nets/r$p.pt --data $data $TRAIN --threads $NC --seed $r > logs/train$r.log 2>&1 || exit 1
  [ -n "$KEEP" ] || { old=$((r-WINDOW)); [ $old -ge 1 ] && rm -f sp/r$old.rec; }
  { echo "round $r: $(tail -1 logs/gen$r.log)"; tail -1 logs/train$r.log | cut -c1-400
    S="steps=48:mine=14:theirs=14:inner=5:floor=1"
    taskset -c $CORES $B/arena sal:nets/r$r.bin:$S sal:nets/r$p.bin:$S ${EV:-150} $NC $r $DEV same
    taskset -c $CORES $B/arena sal:nets/r$r.bin:$S human ${EV:-150} $NC $r $DEV same
    [ -n "$DRAG" ] && taskset -c $CORES $B/arena sal:nets/r$r.bin:ms=${EMS:-60}:floor=1 "$DRAG" ${EV:-150} $NC $r $DEV same; } >> logs/rounds.txt 2>&1
done
