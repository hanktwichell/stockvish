#!/bin/bash
# setup.sh W: the bench, g3's memory settings, the networks and this program, on any of our machines (AMX needed). Run again: skips what is done.
set -e; cd "$(dirname "$0")"; H=$PWD; L=$H/../../lab; W=$1; mkdir -p $W/nets $W/logs; R=$(git rev-parse --show-toplevel); [ "$(grep -c -m1 amx_bf16 /proc/cpuinfo)" = 1 ] || { echo "NO AMX"; exit 1; }
get() { [ "$(sha256sum $W/nets/$4 2>/dev/null | cut -c1-8)" = $3 ] || gh api "repos/hanktwichell/vgc-engine/contents/$1?ref=$2" -H "Accept: application/vnd.github.raw" > $W/nets/$4; [ "$(sha256sum $W/nets/$4 | cut -c1-8)" = $3 ] || { echo "network $4"; exit 1; }; }
get swarm/r8.bin claude/garchomp-helper-1 dcc70495 r8.bin; get salamence/nets/v15-preview.bin 8b0896f8ad117529aa256e08ba48906280168b40 aff47bdc c128.bin
M=$L/w/mg; mkdir -p $L/w; C=5e12f1177; FILES="$(sed -n 's,^+++ b/,,p' $L/metagross.patch | tr '\n' ' ')salamence/src/habit.rs salamence/nets/habit.json"
# The bench must be Metagross at $C with TODAY's metagross.patch: a machine that measured something earlier still has an older one, and it is made again. Checked by the contents of every changed file.
right() { [ "$(cd $M 2>/dev/null && cat $FILES 2>/dev/null | sha256sum | cut -c1-16)" = 1a9d346ce507d609 ] && { [ -e $M/.bench ] || { [ "$(git -C $M rev-parse --short=9 HEAD)" = $C ] && [ "$(git -C $M status --porcelain | wc -l)" = 11 ]; }; }; }
right || { [ ! -e $M/.bench ] || { echo "bench: not today's"; exit 1; }; git fetch -q origin claude/project-thread-2b542r; git worktree prune; [ -d $M ] || git worktree add -q --detach $M $C
  [ "$(git -C $M rev-parse --short=9 HEAD)" = $C ] || { echo "bench: another commit"; exit 1; }; git -C $M checkout -q $C -- $(sed -n 's,^+++ b/,,p' $L/metagross.patch); git -C $M apply $L/metagross.patch
  for f in src/habit.rs nets/habit.json; do gh api "repos/hanktwichell/vgc-engine/contents/salamence/$f?ref=a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e" -H "Accept: application/vnd.github.raw" > $M/salamence/$f; done
  sed -i 's/^const TRUST: f32 = 12.0;/const TRUST: f32 = 6.0;/; s/(self.n + TRUST)).min(0.75)/(self.n + TRUST)).min(0.9)/' $M/salamence/src/past.rs; right || { echo "bench: not today's, even when made again"; exit 1; }; echo "bench made again"; }
sha256sum $M/metagross/nets/metagross.bin $M/salamence/nets/salamence.bin | cut -c1-8 | tr '\n' ' ' | grep -q "7995213d 718ef566" || { echo "networks of the bench"; exit 1; }
RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/bar2target cargo build --release > $W/logs/bar2.build.txt 2>&1 || { tail -5 $W/logs/bar2.build.txt; exit 1; }; echo "bar2 ready: $(sha256sum $W/bar2target/release/bar2 | cut -c1-8)"
