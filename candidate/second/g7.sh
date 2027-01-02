#!/bin/bash
# g7.sh G7 G6 G5 REC WORK NET PVNET TOP: is g7 exactly g6 and g5 put together? G7, G6, G5: worktrees of ../build/build.sh; REC: recordings of the reading build in real Showdown games (../match/record.sh: with `read FILE` at a decision and `reply` lines).
# As off.sh and ../tracks/port/real/first.sh: copies of the sources with a fixed number of steps in place of the clock, a fixed seed, previews left out. Every recording is played twice in a row with the same file of its own, so the second time the opponent is one met before, and it replies as it did then: the reading has all it can have.
# 1. g7 without `top=` is g5: every line of both meetings (what the reading says too) and the file it leaves.   2. g7 without the reader's lines is g6.   3. g7 with both, first meeting: g6's play (`info read` lines aside); second meeting: another play than g6's and than g5's, or the check would prove nothing.
set -e; G7=$1; G6=$2; G5=$3; REC=$4; W=$5; export SAL_NET=$6; PV=$7; TOP=$8; mkdir -p $W/in $W/out $W/files; [ -z "$(ls $W/files)" ] || { echo "$W/files isn't empty"; exit 1; }; export SAL_SEED=5 SAL_STEPS=${STEPS:-60} RUSTFLAGS="-C target-cpu=${CPU:-x86-64-v3}"
B=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=$PV:w8=1; T=$B:top=$TOP:t8=1:tw=0.25
for v in g7 g6 g5; do case $v in g7) D=$G7;; g6) D=$G6;; g5) D=$G5;; esac; rm -rf $W/$v; mkdir -p $W/$v; tar -C $D --exclude=target --exclude=node_modules -cf - engine salamence | tar -C $W/$v -xf -
  python3 - $W/$v/salamence/src/main.rs <<'P'
import sys; f = sys.argv[1]; t = open(f).read(); a = "        let ok = |c: &Choice| open.contains(c);\n"; assert t.count(a) == 1
open(f, 'w').write(t.replace(a, a + '        p.steps = std::env::var("SAL_STEPS").unwrap().parse().unwrap(); p.time = Duration::from_secs(600);\n'))
P
  (cd $W/$v/salamence; CARGO_TARGET_DIR=$W/target.$v cargo build --release --bin salamence-engine 2>&1 | grep -E "^error|Finished"); done
n=0; for f in $REC/*.txt; do n=$((n + 1)); grep -v '^teampreview' $f > $W/in/$n.txt; done; echo "$n recordings, $(cat $W/in/*.txt | grep -c '^go ') decisions, $SAL_STEPS steps"
one() { local i=$1 m=$2 p s r=1 k; case $m in g5) p=g5 s=$B;; off) p=g7 s=$B;; both) p=g7 s=$T;; g6) p=g6 s=$T r=0;; plain) p=g7 s=$T r=0;; esac
  for k in 1 2; do [ $r = 1 ] && sed -E "s, read [^ ]+/([0-9a-f]+\.read)$, read $W/files/$i.$m.\1," $W/in/$i.txt > $W/in/$i.$m || sed -E 's/ read [^ ]+$//' $W/in/$i.txt | grep -v '^reply ' > $W/in/$i.$m
    SAL_SET=$s $W/target.$p/release/salamence-engine < $W/in/$i.$m > $W/out/$i.$m.$k 2> $W/out/$i.$m.$k.err; [ $r = 1 ] || break; done; }
export -f one; export W B T; for m in g5 off g6 plain both; do seq 1 $n | xargs -P ${P:-4} -I{} bash -c "one {} $m"; done
said() { sed -E '/^info read /s/ (us|ms) [0-9]+( |$)/ /' $1; }   # all but the time the reading took
bare() { grep -v '^info read ' $1 || true; }; d() { local i b=0; for i in $(seq 1 $n); do cmp -s <($3 $W/out/$i.$1) <($3 $W/out/$i.$2) || b=$((b + 1)); done; echo $b; }; fd() { local b=0 f; for f in $W/files/*.g5.*; do cmp -s $f ${f/.g5./.off.} || b=$((b + 1)); done; echo $b; }
all() { cat $(seq -f "$W/out/%.0f.$1" 1 $n); }; echo "lines compared $(all g5.1 | wc -l) and $(all g5.2 | wc -l); files left $(ls $W/files/*.g5.* | wc -l); moves the reading looked at, first meeting $(all g5.1 | grep -c '^info read games'), second $(all g5.2 | grep -c '^info read games'), of these with a game behind them $(all g5.2 | grep '^info read games' | grep -vc 'games 0 ')"
a=$(d g5.1 off.1 said) b=$(d g5.2 off.2 said) c=$(fd) e=$(d g6.1 plain.1 cat) f=$(d g6.1 both.1 bare) g=$(d g6.1 both.2 bare) h=$(d g5.2 both.2 bare) q=$(d g5.1 g5.2 bare)
echo "recordings that differ: g7 without top from g5, first meeting $a, second $b, files $c; g7 without the reader from g6 $e; g7 with both in a first meeting from g6 $f"; echo "and must differ: g5's second meeting from its first $q; g7 with both in a second meeting from g6 $g, from g5 $h"
[ "$a$b$c$e$f" = 00000 ] && [ $g -gt 0 ] && [ $h -gt 0 ] && [ $q -gt 0 ] && echo "g7 IS g6 AND g5 TOGETHER" || { echo "NOT SHOWN"; exit 1; }
