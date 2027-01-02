#!/bin/bash
# same17.sh DIR NETS: do g4 and Salamence's v1.7 candidate (a8775b4bb) choose the same? (docs/SALAMENCE_17.md)
# Builds both from git in the empty folder DIR, with one line changed in each: STEPS sets the steps of a move, which the shipped programs always end by the clock. Both answer
# results/phase1/same17/turns.txt.xz (944 choices recorded from our own engines' games on Dec 29, movetime raised to 60 s, previews and each game's first turn left out) with r8 (NETS/r8.bin), 300 steps.
# Leaves DIR/NAME.txt (choice, value, probabilities, one line a choice) and prints how many differ. About ten minutes on four cores.
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$(git -C "$H" rev-parse --show-toplevel); D=$1; N=$(cd "$2" && pwd)/r8.bin; mkdir "$D"; D=$(cd "$D" && pwd)
echo "dcc704956d2e2880a12dd88f2e7b560e964c76914449b9a733aefa9880032311  $N" | sha256sum -c - > /dev/null
tree() { git -C "$R" cat-file -e $2 2>/dev/null || git -C "$R" fetch -q --depth 1 origin $2; mkdir "$D/$1"; git -C "$R" archive $2 engine salamence | tar x -C "$D/$1"; }
tree g4 8b0896f8ad117529aa256e08ba48906280168b40; (cd "$D/g4" && git init -q . && git apply "$H/../build/g4.patch"); tree v17 a8775b4bbb6901786c6681964bb8af6df2a9ae80
for x in g4 v17; do f=$D/$x/salamence/src/main.rs; [ "$(grep -c 'p\.steps = 0;' $f)" = 1 ]; sed -i 's/p\.steps = 0;/p.steps = std::env::var("STEPS").map_or(0, |x| x.parse().unwrap());/' $f
  (cd "$D/$x/salamence" && RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR="$D/t" cargo build -q --release --bin salamence-engine); cp "$D/t/release/salamence-engine" "$D/$x.eng"; done
Q=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own
run() { xz -dc "$H/../results/phase1/same17/turns.txt.xz" | env SAL_NET="$N" SAL_SET=$Q:$2 STEPS=300 SAL_SEED=$3 "$D/$1.eng" 2>/dev/null | awk '/^info/{v="-"; if(match($0,/value -?[0-9.]+/)) v=substr($0,RSTART+6,RLENGTH-6)} /^bestmove/{if(b!="") print b"\t"o"\t"p; b=substr($0,10); o=v; p="-"; v="-"} /^policy/{p=$0} END{print b"\t"o"\t"p}' > "$D/$4.txt"; }
run g4 w8=1 5 g4 & run g4 w8=1 5 g4.again & run v17 w8=1 5 v17.w8=1 & run v17 w8=battle 5 v17 & wait; run g4 w8=1 6 g4.seed6
for x in g4.again v17.w8=1 v17 g4.seed6; do paste "$D/g4.txt" "$D/$x.txt" | awk -F'\t' -v x=$x '{n++; if($1!=$4) c++; if($0!=$1"\t"$2"\t"$3"\t"$1"\t"$2"\t"$3) a++; if($2!="-"&&$5!="-") {m++; s+=($2>$5?$2-$5:$5-$2)}} END{printf "%-9s against g4: %d of %d choices differ; %d lines differ in anything; value %.4f apart on average (%d lines with a search)\n",x,c,n,a,s/m,m}'; done
