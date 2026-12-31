#!/bin/bash
# run.sh REPO W NETS: do g3 and g4 play the same games as bar 2's victim? REPO: a checkout in which ../bar2/setup.sh has made the bench (its lab/w/mg); it is only read. W: a folder that doesn't exist yet. Rule and expected result: README.md.
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$1" && pwd); mkdir "$2"; W=$(cd "$2" && pwd); export NETS=$(cd "$3" && pwd); T=$R/candidate/lab/w/mg/metagross/teams/dev.txt; P=$H/../../build/g4.patch
# the copies are hard links: a file is parted from its original before it is changed, and only a file inside W is changed (lab/w can be a link to a bench elsewhere)
change() { case $(realpath "$1") in $(realpath $W)/*) cp "$1" "$1.new" && mv -f "$1.new" "$1";; *) echo "not in W: $(realpath "$1")"; exit 1;; esac; }
whole() { (cd $R/candidate/lab && find -L w/mg/engine/src w/mg/salamence/src w/mg/metagross/src src -type f | sort | xargs sha256sum | sha256sum); }; before=$(whole)
for x in g3 g4 trap; do mkdir -p $W/$x/candidate/final; mkdir -p $W/$x/candidate/lab/w; cp -al $(find $R/candidate/lab -mindepth 1 -maxdepth 1 ! -name w) $W/$x/candidate/lab/; cp -al $(realpath $R/candidate/lab/w/mg) $W/$x/candidate/lab/w/mg; cp -r $H/../bar2 $H $W/$x/candidate/final/; cd $W/$x/candidate/lab
  # no clock in a preview, in all three alike: 40 searches of 40 steps
  f=w/mg/salamence/src/preview.rs; change $f; [ "$(grep -c 'while t0.elapsed() < time {' $f)" = 1 ]; sed -i 's/while t0.elapsed() < time {/while refined < 40 {/' $f; change src/student.rs
  for f in src/student.rs ../final/bar2/src/reader.rs; do [ "$(grep -c 'from_millis(200)' $f)" = 1 ]; sed -i 's/from_millis(200)/from_secs(3600)/' $f; done; f=w/mg/engine/src/position.rs; change $f
  # g4: every changed line of its patch in this file, outside the tests
  if [ $x = g4 ]; then sed -n '/^diff --git a\/engine\/src\/position.rs/,/^diff --git a\/salamence/p' $P | sed '$d' | awk '/^@@/{t = /mod tests/} !t' > $W/position.patch; patch -s -p1 -d w/mg < $W/position.patch; fi
  [ $x != trap ] || python3 $H/trap.py $f
  cd ../final/twobuilds; RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/$x/target cargo build --release > $W/build.$x.txt 2>&1 || { tail -5 $W/build.$x.txt; exit 1; }; done
[ "$(whole)" = "$before" ] || { echo "THE ORIGINAL BENCH HAS CHANGED"; exit 1; }
for x in g4 trap; do diff -rq $W/g3/candidate $W/$x/candidate | sed "s,$W/,,g" || true; done
for x in g3 g4 trap; do $W/$x/target/release/twobuilds $T 24 4 300 > $W/$x.txt 2> $W/$x.err || { echo "$x stopped: $(grep -m1 REACHED $W/$x.err || tail -1 $W/$x.err)"; echo "NOT SHOWN"; exit 1; }; echo "$x: $(tail -1 $W/$x.txt)"; done
$W/g3/target/release/twobuilds $T 24 4 304 > $W/control.txt; echo "g3 with 304 steps instead of 300: $(tail -1 $W/control.txt)"
if cmp $W/g3.txt $W/g4.txt && cmp $W/g3.txt $W/trap.txt && ! cmp -s $W/g3.txt $W/control.txt; then echo "SAME GAMES, and the control differs"; else echo "NOT SHOWN"; fi
