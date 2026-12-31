#!/bin/bash
# run.sh K W TRACK: part K (0 to 3) of the check in README.md, on a track's machine: 500 games. W: a folder of its own. Goes on after a stop. The raw file goes to the track's branch every hour, unread.
set -e; cd "$(dirname "$0")"; H=$PWD; K=${1:?}; W=${2:?}; T=${3:?}; L=$H/../lab; mkdir -p $W; [ $(nproc) -ge 4 ]; [ "$(git branch --show-current)" = claude/garchomp-track-$T ] || { echo "not on track $T's branch"; exit 1; }
bash ../final/bar2/setup.sh $W; RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/judgetarget cargo build --release > $W/judge.build.txt 2>&1 || { tail -5 $W/judge.build.txt; exit 1; }
export POOL=w/mg/engine/teams/ladder/regmd-bo3.txt.gz; J=$W/judgetarget/release/judge; Q=steps=24:mine=14:theirs=14:inner=5; cd $L; X="$W/nets/r8.bin w/mg/metagross/teams/dev.txt $Q"
# the same program? four games of the trial seed, as machine 0 played them (everything but the seconds)
C=$(mktemp -d $W/same.XXXX); $J $C/same.txt 0 4 4 1 $X 80 16 1 2; Y=$(sort -n $C/same.txt | awk '{$(NF-1)=""; print}' | sha256sum | cut -c1-16); [ "$Y" = "$(cat $H/same.sum)" ] || { echo "PLAYS DIFFERENTLY: $Y, wanted $(cat $H/same.sum)"; exit 1; }; echo "same program, starts $(date -u)"
O=$W/judge.$K.txt; R=candidate/tracks/$T/raw/judge; save() { cd $H/../..; mkdir -p $R; cp $O $R/; git add $R; git commit -qm "Track $T: raw games of the perfect-judge check, part $K, unread" || true; for i in 1 2 3 4; do git push -q origin HEAD && break; sleep $((2 ** i)); done; cd $L; }
$J $O $((500 * K)) $((500 * K + 500)) 4 95100 $X 2000 150 8 40 & P=$!
n=0; while kill -0 $P 2>/dev/null; do sleep 60; n=$((n + 1)); [ $((n % 60)) != 0 ] || save; done; wait $P || { echo "FAILED"; exit 1; }
save; echo "ALL DONE part $K: $(grep -c ';$' $O) games $(date -u)"
