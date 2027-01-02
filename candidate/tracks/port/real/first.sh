#!/bin/bash
# first.sh RD G4 REC NET SET WORK: is a first meeting g4's play? RD, G4: the two worktrees; REC: folder with what the harness told the reading build's program (../../../match/record.sh). Both programs get a fixed number of steps in place of the clock (a line added to copies of their sources) and a fixed seed.
# Previews go by the clock and are left out. g4 gets the same lines without what it doesn't know (`read FILE`, `reply`). Compared: every line both say; the reading one's own `info read` lines are counted beside.
# Then once more with a file for every game that is broken (it must play as if there were none).
set -e; RD=$1; G4=$2; REC=$3; export SAL_NET=$4 SAL_SET=$5; W=$6; mkdir -p $W; export SAL_SEED=5 SAL_STEPS=${STEPS:-60} RUSTFLAGS="-C target-cpu=x86-64-v3"
for v in rd g4; do [ $v = rd ] && D=$RD || D=$G4; rm -rf $W/$v; mkdir -p $W/$v; tar -C $D --exclude=target --exclude=node_modules -cf - engine salamence $(cd $D; ls -d Cargo.toml 2>/dev/null) | tar -C $W/$v -xf -
  python3 - $W/$v/salamence/src/main.rs <<'P'
import sys; f = sys.argv[1]; t = open(f).read(); a = "        let ok = |c: &Choice| open.contains(c);\n"; assert t.count(a) == 1
open(f, 'w').write(t.replace(a, a + '        p.steps = std::env::var("SAL_STEPS").unwrap().parse().unwrap(); p.time = Duration::from_secs(600);\n'))
P
  (cd $W/$v/salamence; CARGO_TARGET_DIR=$W/target.$v cargo build --release --bin salamence-engine 2>&1 | grep -E "^error|Finished"); done
rm -rf $W/in $W/files; mkdir -p $W/in $W/files $W/out; n=0
for f in $REC/*.txt; do n=$((n + 1)); grep -v '^teampreview' $f > $W/in/$n.txt; done; echo "$n recordings, $(cat $W/in/*.txt | grep -c '^go ') decisions"
one() { local i=$1 m=$2; if [ $m = g4 ]; then sed -E 's/ read [^ ]+$//' $W/in/$i.txt | grep -v '^reply ' | $W/target.g4/release/salamence-engine 2>/dev/null > $W/out/$i.g4
  else sed -E "s, read [^ ]+/([0-9a-f]+\.read)$, read $W/files/$i.$m.\1," $W/in/$i.txt > $W/in/$i.$m; [ $m = broken ] && grep -oE "$W/files/[^ ]+" $W/in/$i.$m | sort -u | while read -r x; do head -c $((RANDOM + 9)) /dev/urandom > $x; done; $W/target.rd/release/salamence-engine < $W/in/$i.$m 2>$W/out/$i.$m.err > $W/out/$i.$m; fi; }
export -f one; export W; for m in g4 none broken; do seq 1 $n | xargs -P ${P:-3} -I{} bash -c "one {} $m"; done
bad=0; for i in $(seq 1 $n); do for m in none broken; do cmp -s $W/out/$i.g4 <(grep -v '^info read ' $W/out/$i.$m) || { bad=$((bad + 1)); echo "differs: $i $m"; }; done; done
echo "$n recordings each with no file and a broken one: $bad differ; lines compared $(cat $W/out/*.g4 | wc -l), choices $(cat $W/out/*.g4 | grep -c ^bestmove); moves that reading looked at $(cat $W/out/*.none | grep -c '^info read games'), of a game after the first $(cat $W/out/*.none | grep '^info read games' | grep -vc 'games 0 '); broken files refused $(cat $W/out/*.broken.err | grep -c "can't be used")"
