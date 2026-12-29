#!/bin/bash
# README.md's trial, from metagross/ after building it: exp/distil/run.sh. Every finished stage is skipped. Four cores, nothing else beside it.
set -e
cd "$(dirname "$0")/../.."
W=data/distil; mkdir -p $W; T=data/train_teams.txt; N=nets/metagross.bin; X=steps=100:floor=1
say() { echo "$(date -u +%H:%M:%S) $*" | tee -a $W/log.txt; }
[ -s $T ] || python3 exp/hard/teams.py $T
for i in 1 2 3 4 5 6; do [ -s $W/g$i.rec ] || { target/release/gen $N $T $W/g.tmp 15000 4 $((710+i)) steps=32 full=1 td=0 open=3 openp=0.5 hnet=panel2/nets/human.bin > $W/g$i.txt 2>/dev/null; mv $W/g.tmp $W/g$i.rec; say "g$i: $(cat $W/g$i.txt)"; }; done
[ -s $W/n122.pt ] || python3 panel2/bin2pt.py $N $W/n122.pt
fit() { [ -s $W/$1.bin ] || { python3 train/train.py $W/$1.new 4000 $W/g?.rec --seed 1 --init $W/n122.pt --lr 5e-4 --lam $2 > $W/$1.train.txt; mv $W/$1.new.pt $W/$1.pt; mv $W/$1.new.bin $W/$1.bin; say "$1: $(tail -1 $W/$1.train.txt)"; }; }
fit search 0; fit result 1
m() { [ -s $W/m-$1.txt ] || { target/release/arena mg:$2:$X mg:$3:$X $4 4 $5 teams/dev.txt same > $W/m.tmp 2>/dev/null; mv $W/m.tmp $W/m-$1.txt; say "$1: $(tail -1 $W/m-$1.txt)"; }; }
m search-n122 $W/search.bin $N 2000 801; m search-result $W/search.bin $W/result.bin 2000 802
say done
