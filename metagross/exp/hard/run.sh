#!/bin/bash
# The small trial of README.md, start to end; every stage is skipped if its file is there, so a stopped run is started again the same
# way. From metagross/, after building it and panel/: exp/hard/run.sh [OUT [D]]; D is added to every seed (the repeat: data/hard2 1000). Four cores, nothing else beside it.
set -e
cd "$(dirname "$0")/../.."
W=${1:-data/hard}; D=${2:-0}; mkdir -p $W; T=data/train_teams.txt; N=nets/metagross.bin; H=panel2/nets/human.bin
S=sal:../salamence/nets/salamence.bin:steps=100
[ -s $T ] || python3 exp/hard/teams.py $T
say() { echo "$(date -u +%H:%M:%S) $*" | tee -a $W/log.txt; }
# 1. positions where our hopes fell in games lost to Salamence v1.1's network and search (training teams only)
for i in 1 2 3 4; do [ -s $W/h$i.starts ] || (panel/target/release/hard mg:$N:steps=100:floor=1 $S 2000 1 $((100+i+D)) $T $W/h$i.tmp > $W/h$i.txt && mv $W/h$i.tmp $W/h$i.starts) & done; wait
cat $W/h?.starts > $W/all.starts; say "positions: $(cat $W/h?.txt | tr '\n' ' ')"
# 2. self-play of n122: p1 for both arms, p2 for the plain arm, a for the aimed arm (all its games begin at a kept position)
G="steps=32 full=0.25 td=0.8"; O="open=3 openp=0.5 hnet=$H"
gen() { [ -s $W/$1.rec ] || { target/release/gen $N $T $W/$1.tmp $2 4 $(($3+D)) $G ${@:4} > $W/$1.txt 2>/dev/null && mv $W/$1.tmp $W/$1.rec; say "$1: $(cat $W/$1.txt)"; }; }
gen p1 50000 201 $O; gen a 75000 203 starts=$W/all.starts startp=1; gen p2 50000 202 $O
# 3. the two networks, both from n122, same steps
[ -s $W/n122.pt ] || python3 panel2/bin2pt.py $N $W/n122.pt
fit() { [ -s $W/$1.bin ] || { python3 train/train.py $W/$1.new 2500 ${@:2} --seed $((1+D)) --init $W/n122.pt --lr 3e-4 --lam 1 > $W/$1.train.txt && mv $W/$1.new.pt $W/$1.pt && mv $W/$1.new.bin $W/$1.bin; say "$1: $(tail -1 $W/$1.train.txt)"; }; }
fit plain $W/p1.rec $W/p2.rec; fit aimed $W/p1.rec $W/a.rec
# 4. matches, development teams, likeliest move, 100 steps a move, same fours
X=steps=100:floor=1
m() { [ -s $W/m-$1.txt ] || { $2 $3 $4 $5 4 $(($6+D)) teams/dev.txt same > $W/m-$1.tmp 2>/dev/null && mv $W/m-$1.tmp $W/m-$1.txt; say "$1: $(tail -1 $W/m-$1.txt)"; }; }
A=target/release/arena; P=panel/target/release/panel
m aimed-plain $A mg:$W/aimed.bin:$X mg:$W/plain.bin:$X 2000 301
m aimed-n122 $A mg:$W/aimed.bin:$X mg:$N:$X 1000 302
m plain-n122 $A mg:$W/plain.bin:$X mg:$N:$X 1000 302
for x in aimed plain; do m $x-sal $P mg:$W/$x.bin:$X $S 1000 303; done; m n122-sal $P mg:$N:$X $S 1000 303
say done
