#!/bin/bash
# pairs.sh W MYBRANCH FIRST LAST: helper machine. Plays pairs FIRST..LAST of the full-time run of the switches (../queue/switches2.sh: seed 7013, one second a move). Rule: LOG.md, "The full-time run on five machines".
# First the whole setup for making training games too (setup.sh, check.sh), then 200 pairs of the first run at 400 steps, which must be the same games, at a speed this run has already seen (speed.py). Start it again after a stop: finished pairs are skipped. Never prints a score.
W=$1; ME=$2; F=$3; L=$4; H=$(cd "$(dirname "$0")" && pwd); LAB=$(dirname $H); ROOT=$(git -C "$H" rev-parse --show-toplevel); mkdir -p $W/{x,keep,logs}
exec 9> $W/lock; flock -w 30 9 || { echo "already running"; exit; }; hub() { python3 $H/hub.py $W $ROOT $ME $ME "$@"; }; die() { hub status "pairs: FAILED, $1: $(tail -4 $2 | tr '\n' ' ' | cut -c1-600)"; exit 1; }
rm -f $W/hub.index.lock; hub status "pairs: start $F to $L, up since $(uptime -s), $(lscpu | grep -m1 'Model name' | tr -s ' ')"
bash $H/setup.sh $W > $W/logs/setup.log 2>&1 || die setup $W/logs/setup.log
[ -s $W/check.txt ] || { bash $H/check.sh $W > $W/check.tmp 2> $W/logs/check.log && mv $W/check.tmp $W/check.txt; }; cmp -s $W/check.txt $H/reference.txt || die "NOT THE SAME PLAY as reference.txt" $W/check.txt
export CARGO_TARGET_DIR=$W/target RUSTFLAGS="-C target-cpu=native"; [ -e $LAB/w/mg/salamence/nets/habit.json ] || { mkdir -p $W/labw; [ -e $LAB/w ] || ln -s $W/labw $LAB/w; bash $LAB/setup.sh > $W/logs/lab.txt 2>&1; [ -e $LAB/w/mg/salamence/nets/habit.json ] || die lab $W/logs/lab.txt; }
cd $LAB; cargo build --release --bin many > $W/logs/build.txt 2>&1 || die build $W/logs/build.txt
D=w/mg/metagross/teams/dev.txt; N="$W/nets/b64.bin $W/nets/a64.bin w/mg/salamence/nets/ladder.bin"; B=$W/target/release/many
# `many` skips pairs that already have a line: every pair outside the range gets an empty one ("7 .")
only() { [ -s $3 ] || python3 -c "print('\n'.join(f'{g} .' for g in range($2 + 1) if g < $1))" > $3; }
if [ ! -s $W/speed.ok ]; then only 1000 1199 $W/speed.txt; $B 400 $D $W/speed.txt 1200 4 7012 $N > $W/logs/speed.log 2>&1 || die speed $W/logs/speed.log
  python3 $H/speed.py $LAB/../results/phase1/switches/run400.txt.xz $W/speed.txt > $W/speed.out 2>&1; r=$?; hub status "pairs: $(tail -1 $W/speed.out)"; [ $r = 0 ] || die "NOT THE SAME PLAY OR SPEED" $W/speed.out; cp $W/speed.out $W/speed.ok; fi
O=$W/part.$F.txt; only $F $L $O; (while sleep 3600; do hub status "pairs: $(($(grep -c ' \.$' $O) - F)) of $((L - F + 1)) played, $(wc -l < $W/slow.$F.txt) slow"; done) 9>&- & T=$!; trap "kill $T" EXIT
ARMS=00004500:0,00204500:00004500 MS=1000 $B 100 $D $O $((L + 1)) 4 7013 $N 2>> $W/slow.$F.txt > $W/logs/run.log || die run $W/slow.$F.txt
[ $(awk -v f=$F -v l=$L 'NF == 10 && $10 == "." && $1 >= f && $1 <= l' $O | wc -l) = $((L - F + 1)) ] || die "pairs missing" $W/logs/run.log
awk 'NF == 10' $O > $W/pairs.$F.txt; hub put $W/pairs.$F.txt $W/slow.$F.txt; hub status "pairs: ALL DONE, $F to $L, $(wc -l < $W/slow.$F.txt) slow"
