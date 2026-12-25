#!/bin/bash
# Self-play rounds: loop.sh FIRST LAST [GAMES] [STEPS]. Round N plays GAMES games with network n(N-1) into data/rN.rec, trains nN on the last
# WINDOW rounds starting from n(N-1), then plays nN against n(N-1) and against fixed opponents in the simulator. Results go to runs/loop.log.
# A round whose files exist is skipped, so a stopped loop carries on.
cd "$(dirname "$0")/.." || exit 1
GAMES=${3:-20000}; STEPS=${4:-3000}; WINDOW=${WINDOW:-4}; T=data/train_teams.txt; A=target/release/arena; SET=${SET:-steps=16:floor=0}
for n in $(seq "$1" "$2"); do
  p=$((n-1))
  [ -s data/r$n.done ] || { target/release/gen data/n$p.bin $T data/r$n.rec $GAMES 4 $((100+n)) steps=${GSTEPS:-16} full=${FULL:-0.5} > data/r$n.gen 2>/dev/null && cp data/r$n.gen data/r$n.done; }
  echo "round $n: $(cat data/r$n.gen)" >> runs/loop.log
  files=$(for k in $(seq $((n>WINDOW ? n-WINDOW+1 : 0)) $n); do echo data/r$k.rec; done)
  [ -s data/n$n.bin ] || python3 train/train.py data/n$n $STEPS $files --init data/n$p.pt --lam ${LAM:-0.6} > runs/train-n$n.log 2>&1
  echo "round $n: $(tail -1 runs/train-n$n.log)" >> runs/loop.log
  python3 train/check.py data/n$n.pt data/n$n.bin data/r$n.rec 200 >> runs/loop.log 2>&1
  $A mg:data/n$n.bin:$SET mg:data/n$p.bin:$SET 200 4 $n teams/dev.txt same 2>/dev/null >> runs/loop.log
  $A mg:data/n$n.bin:$SET mg:rules:$SET 100 4 $n teams/dev.txt same 2>/dev/null >> runs/loop.log
  $A mg:data/n$n.bin:$SET sh 100 4 $n teams/dev.txt same 2>/dev/null >> runs/loop.log
done
