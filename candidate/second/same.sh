#!/bin/bash
# same.sh REPO W NETS TOP: does the simulator's program with the second opinion's lines play the same whole games as without them, when no network is given for it, and when one is given without a share and menus? REPO: a checkout in which ../final/bar2/setup.sh has made the bench (its lab/w/mg); it is only read. W: a folder that doesn't exist yet. NETS: r8.bin and c128.bin. TOP: the second opinion's network.
# 240 games, 24 runs of 10 as in ../final/twobuilds: every preview and every choice of both players, no clock, 300 steps a move, 40 searches of 40 steps a preview. g4: the bench with g4's lines of position.rs, as played there. off: the same and bench.patch (search.rs as in ../build/g6.patch, the bench's own extras apart). none: the same program with TOP, tw=0:tm=0. on: with tw=0.25; it must play others, or the check would prove nothing.
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$(cd "$1" && pwd); mkdir "$2"; W=$(cd "$2" && pwd); export NETS=$(cd "$3" && pwd); TOP=$(realpath $4); T=$R/candidate/lab/w/mg/metagross/teams/dev.txt; F=$H/../final; J=${THREADS:-4}
# hard links, as in twobuilds/run.sh: a file is parted from its original before it is changed
change() { case $(realpath "$1") in $(realpath $W)/*) cp "$1" "$1.new" && mv -f "$1.new" "$1";; *) echo "not in W: $(realpath "$1")"; exit 1;; esac; }
whole() { (cd $R/candidate/lab && find -L w/mg/engine/src w/mg/salamence/src w/mg/metagross/src src -type f | sort | xargs sha256sum | sha256sum); }; before=$(whole)
for x in g4 g6; do mkdir -p $W/$x/candidate/final; mkdir -p $W/$x/candidate/lab/w; cp -al $(find $R/candidate/lab -mindepth 1 -maxdepth 1 ! -name w) $W/$x/candidate/lab/; cp -al $(realpath $R/candidate/lab/w/mg) $W/$x/candidate/lab/w/mg; cp -r $F/bar2 $F/twobuilds $W/$x/candidate/final/; cd $W/$x/candidate/lab
  f=w/mg/salamence/src/preview.rs; change $f; [ "$(grep -c 'while t0.elapsed() < time {' $f)" = 1 ]; sed -i 's/while t0.elapsed() < time {/while refined < 40 {/' $f; change src/student.rs
  for f in src/student.rs ../final/bar2/src/reader.rs; do [ "$(grep -c 'from_millis(200)' $f)" = 1 ]; sed -i 's/from_millis(200)/from_secs(3600)/' $f; done; change w/mg/engine/src/position.rs
  sed -n '/^diff --git a\/engine\/src\/position.rs/,/^diff --git a\/salamence/p' $H/../build/g4.patch | sed '$d' | awk '/^@@/{t = /mod tests/} !t' > $W/position.patch; patch -s -p1 -d w/mg < $W/position.patch
  if [ $x = g6 ]; then for f in search player; do change w/mg/salamence/src/$f.rs; done; patch -s -p1 -d w/mg < $H/bench.patch; python3 - ../final/bar2/src/reader.rs <<'P'
import sys; f = sys.argv[1]; t = open(f).read()
for a, b in (('"sw:{net}:{time}:{set}{see}"), seed)', '"sw:{net}:{time}:{set}{see}{}", std::env::var("MORE").unwrap_or_default()), seed)'), ('{ z.people = Some((*n, st)) } if !past.games', '{ z.people = Some((*n, st)) } if let Some((n, st)) = s.top.as_mut() { z.top = Some((*n, st)) } if !past.games')): assert t.count(a) == 1, a; t = t.replace(a, b)
open(f, 'w').write(t)
P
  fi
  cd ../final/twobuilds; RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/$x/target cargo build --release > $W/build.$x.txt 2>&1 || { grep -m3 -A6 ^error $W/build.$x.txt; exit 1; }; done
[ "$(whole)" = "$before" ] || { echo "THE ORIGINAL BENCH HAS CHANGED"; exit 1; }; diff -rq $W/g4/candidate $W/g6/candidate | sed "s,$W/,,g" || true
play() { MORE=$3 $W/$2/target/release/twobuilds $T 24 $J 300 > $W/$1.txt 2> $W/$1.err || { echo "$1 stopped: $(tail -1 $W/$1.err)"; echo "NOT SHOWN"; exit 1; }; echo "$1: $(tail -1 $W/$1.txt)"; }
play g4 g4; play off g6; play none g6 ":top=$TOP:tw=0:tm=0"; play on g6 ":top=$TOP:tw=0.25"
if cmp $W/g4.txt $W/off.txt && cmp $W/g4.txt $W/none.txt && ! cmp -s $W/g4.txt $W/on.txt; then echo "SAME GAMES, and the real setting plays others"; else echo "NOT SHOWN"; fi
