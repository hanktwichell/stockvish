#!/bin/bash
# price.sh W MYBRANCH FIRST LAST: helper machine, after copy.sh or pairs.sh. What the four kinds of drawing together cost in normal play: b64 with all four against b64 without, 400 steps each, pairs FIRST..LAST of 20,000, seed 7603. Steps and not a clock: every machine plays the same games. Rule: LOG.md, "The price of drawing". Resumable. Never prints a score.
W=$1; ME=$2; F=$3; L=$4; H=$(cd "$(dirname "$0")" && pwd); LAB=$(dirname $H); ROOT=$(git -C "$H" rev-parse --show-toplevel); hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "price: FAILED, $1: $(tail -4 $2 | tr '\n' ' ' | cut -c1-600)"; exit 1; }
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; mkdir -p $W/logs; rm -f $W/hub.index.lock; hub status "price: start $F to $L"; export CARGO_TARGET_DIR=$W/target RUSTFLAGS="-C target-cpu=native"; cd $LAB
[ -e w/mg/salamence/nets/habit.json ] || { echo "no lab folder" > $W/logs/price.build.txt; die lab $W/logs/price.build.txt; }; cargo build --release --bin many > $W/logs/price.build.txt 2>&1 || die build $W/logs/price.build.txt
O=$W/price.part.$F.txt; [ -s $O ] || python3 -c "print('\n'.join(f'{g} .' for g in range($F)))" > $O
ON=07800000 $W/target/release/many 400 w/mg/metagross/teams/dev.txt $O $((L + 1)) 4 7603 $W/nets/b64.bin $W/nets/a64.bin w/mg/salamence/nets/ladder.bin > $W/logs/price.log 2>&1 || die run $W/logs/price.log
[ $(awk -v f=$F -v l=$L 'NF == 10 && $10 == "." && $1 >= f && $1 <= l' $O | wc -l) = $((L - F + 1)) ] || die "pairs missing" $W/logs/price.log
awk 'NF == 10' $O > $W/price.$F.txt; hub put $W/price.$F.txt; hub status "price: ALL DONE, $F to $L"
