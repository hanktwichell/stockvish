#!/bin/bash
# off.sh G6 G4 WORK NET PVNET TOP REC...: does g6 without its second opinion play as g4, and does a second opinion without share and menus change nothing? G6, G4: two worktrees of ../build/build.sh; REC: folders with what the harness told a program in real Showdown games (../match/record.sh).
# As ../tracks/port/real/first.sh: copies of both sources get one line, a fixed number of steps in place of the clock, and a fixed seed. Previews end by the clock and are left out (the 240 simulator games of same.sh have them). Lines of the reader's recordings that only that build knows are taken out. Every line of every answer is compared. At the end the real setting must play differently, or the check would prove nothing.
set -e; G6=$1; G4=$2; W=$3; export SAL_NET=$4; PV=$5; TOP=$6; shift 6; mkdir -p $W/in $W/out; export SAL_SEED=5 SAL_STEPS=${STEPS:-60} RUSTFLAGS="-C target-cpu=${CPU:-x86-64-v3}"
B=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=$PV:w8=1
for v in g6 g4; do [ $v = g6 ] && D=$G6 || D=$G4; rm -rf $W/$v; mkdir -p $W/$v; tar -C $D --exclude=target --exclude=node_modules -cf - engine salamence | tar -C $W/$v -xf -
  python3 - $W/$v/salamence/src/main.rs <<'P'
import sys; f = sys.argv[1]; t = open(f).read(); a = "        let ok = |c: &Choice| open.contains(c);\n"; assert t.count(a) == 1
open(f, 'w').write(t.replace(a, a + '        p.steps = std::env::var("SAL_STEPS").unwrap().parse().unwrap(); p.time = Duration::from_secs(600);\n'))
P
  (cd $W/$v/salamence; CARGO_TARGET_DIR=$W/target.$v cargo build --release --bin salamence-engine 2>&1 | grep -E "^error|Finished"); done
n=0; for d in "$@"; do for f in $d/*.txt; do n=$((n + 1)); grep -v '^teampreview\|^reply ' $f | sed -E 's/ read [^ ]+$//' > $W/in/$n.txt; done; done; echo "$n recordings, $(cat $W/in/*.txt | grep -c '^go ') decisions, $SAL_STEPS steps"
one() { local i=$1 m=$2 p=g6 s=$B; case $m in g4) p=g4;; off) ;; none) s=$B:top=$TOP:t8=1:tw=0:tm=0;; on) s=$B:top=$TOP:t8=1:tw=0.25;; esac; SAL_SET=$s $W/target.$p/release/salamence-engine < $W/in/$i.txt > $W/out/$i.$m 2> $W/out/$i.$m.err; }
export -f one; export W B TOP; for m in g4 off none on; do seq 1 $n | xargs -P ${P:-4} -I{} bash -c "one {} $m"; done
c() { local i b=0; for i in $(seq 1 $n); do cmp -s $W/out/$i.g4 $W/out/$i.$1 || b=$((b + 1)); done; echo $b; }
echo "lines compared $(cat $(seq -f "$W/out/%.0f.g4" 1 $n) | wc -l), choices $(cat $(seq -f "$W/out/%.0f.g4" 1 $n) | grep -c ^bestmove)"; echo "recordings with a difference: without the second opinion $(c off), with it but no share and no menus $(c none); with the real setting $(c on)"
[ "$(c off)$(c none)" = 00 ] && [ "$(c on)" != 0 ] && echo "SAME PLAY AS g4 WITHOUT IT" || { echo "NOT SHOWN"; exit 1; }
