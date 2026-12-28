#!/bin/bash
# copy2.sh W MYBRANCH FIRST LAST: helper machine, after copy.sh or pairs.sh. Second step of the exploiter against drawing: pairs FIRST..LAST of 4,000, victim 400 steps with drawing always on, exploiter 1,600 steps and six questions, seed 7602. Steps and not a clock, so every machine plays the same games. Rule: LOG.md, "The exploiter against drawing, with the manager's changes". Start it again after a stop: finished pairs are skipped. Never prints a score.
W=$1; ME=$2; F=$3; L=$4; H=$(cd "$(dirname "$0")" && pwd); LAB=$(dirname $H); ROOT=$(git -C "$H" rev-parse --show-toplevel); hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "copy2: FAILED, $1: $(tail -4 $2 | tr '\n' ' ' | cut -c1-600)"; exit 1; }
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; mkdir -p $W/logs; rm -f $W/hub.index.lock; hub status "copy2: start $F to $L"; export CARGO_TARGET_DIR=$W/target RUSTFLAGS="-C target-cpu=native"; cd $LAB
[ -e w/mg/salamence/nets/habit.json ] || { echo "no lab folder" > $W/logs/copy2.build.txt; die lab $W/logs/copy2.build.txt; }; cargo build --release --bin many > $W/logs/copy2.build.txt 2>&1 || die build $W/logs/copy2.build.txt
O=$W/copy2.part.$F.txt; [ -s $O ] || python3 -c "print('\n'.join(f'{g} .' for g in range($F)))" > $O
(while sleep 3600; do hub status "copy2: $(awk 'NF == 10' $O | wc -l) of $((L - F + 1)) played"; done) 9>&- & T=$!; trap "kill $T" EXIT
COPY=6 DRAW=1 OWN=1600 $W/target/release/many 400 w/mg/metagross/teams/dev.txt $O $((L + 1)) 4 7602 $W/nets/b64.bin $W/nets/a64.bin w/mg/salamence/nets/ladder.bin > $W/logs/copy2.log 2>&1 || die run $W/logs/copy2.log
[ $(awk -v f=$F -v l=$L 'NF == 10 && $10 == "." && $1 >= f && $1 <= l' $O | wc -l) = $((L - F + 1)) ] || die "pairs missing" $W/logs/copy2.log
awk 'NF == 10' $O > $W/copy2.$F.txt; hub put $W/copy2.$F.txt; hub status "copy2: ALL DONE, $F to $L"
