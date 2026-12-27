#!/bin/bash
# copy.sh W MYBRANCH [PAIRS]: helper machine. The exploiter with an exact copy against b64 with and without drawing: sets up the lab beside W, builds, tries it, then PAIRS (10,000) pairs at 100 steps, seed 7601. Stop it by its process (kill): started again it plays what is missing. Rule: LOG.md, "The exploiter against drawing, with the manager's changes".
W=$1; ME=$2; P=${3:-10000}; H=$(cd "$(dirname "$0")" && pwd); LAB=$(dirname $H); ROOT=$(git -C "$H" rev-parse --show-toplevel); hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "copy: FAILED, $1: $(tail -4 $2 | tr '\n' ' ' | cut -c1-600)"; exit 1; }
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub status "copy: start"; B=$W/target/release/many; export CARGO_TARGET_DIR=$W/target RUSTFLAGS="-C target-cpu=native"
[ -e $LAB/w/mg/salamence/nets/habit.json ] || { mkdir -p $W/labw; [ -e $LAB/w ] || ln -s $W/labw $LAB/w; bash $LAB/setup.sh > $W/copy.setup.txt 2>&1; [ -e $LAB/w/mg/salamence/nets/habit.json ] || die setup $W/copy.setup.txt; }
(cd $LAB && cargo build --release --bin many) > $W/copy.build.txt 2>&1 || die build $W/copy.build.txt
cd $LAB; run() { COPY=6 OWN=400 $B 100 w/mg/metagross/teams/dev.txt $1 $2 4 $3 $W/nets/b64.bin $W/nets/a64.bin w/mg/salamence/nets/ladder.bin; }
[ -s $W/copy.try.txt ] || { run $W/copy.try.txt 40 9601 > $W/copy.try.log 2>&1 || die trial $W/copy.try.log; hub put $W/copy.try.txt $W/copy.try.log; hub status "copy: trial of 40 pairs done, $(tail -1 $W/copy.try.log)"; }
run $W/copy.txt $P 7601 > $W/copy.log 2>&1 || die run $W/copy.log; hub put $W/copy.txt; hub status "copy: ALL DONE, $(wc -l < $W/copy.txt) pairs"
