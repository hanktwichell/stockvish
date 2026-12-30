#!/bin/bash
# setup.sh W: the bench, g3's memory settings, the networks and this program, on any of our machines (AMX needed). Run again: skips what is done.
set -e; cd "$(dirname "$0")"; H=$PWD; L=$H/../../lab; W=$1; mkdir -p $W/nets $W/logs; R=$(git rev-parse --show-toplevel); [ "$(grep -c -m1 amx_bf16 /proc/cpuinfo)" = 1 ] || { echo "NO AMX"; exit 1; }
get() { [ "$(sha256sum $W/nets/$4 2>/dev/null | cut -c1-8)" = $3 ] || gh api "repos/hanktwichell/vgc-engine/contents/$1?ref=$2" -H "Accept: application/vnd.github.raw" > $W/nets/$4; [ "$(sha256sum $W/nets/$4 | cut -c1-8)" = $3 ] || { echo "network $4"; exit 1; }; }
get swarm/r8.bin claude/garchomp-helper-1 dcc70495 r8.bin; get salamence/nets/v15-preview.bin 8b0896f8ad117529aa256e08ba48906280168b40 aff47bdc c128.bin
M=$L/w/mg; mkdir -p $L/w; [ -e $M/.bench ] || [ -s $M/salamence/nets/habit.json ] || { git fetch -q origin claude/project-thread-2b542r; git worktree prune; [ -d $M ] || git worktree add -q --detach $M 5e12f1177; git -C $M apply $L/metagross.patch
  for f in src/habit.rs nets/habit.json; do gh api "repos/hanktwichell/vgc-engine/contents/salamence/$f?ref=a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e" -H "Accept: application/vnd.github.raw" > $M/salamence/$f; done; }
sed -i 's/^const TRUST: f32 = 12.0;/const TRUST: f32 = 6.0;/; s/(self.n + TRUST)).min(0.75)/(self.n + TRUST)).min(0.9)/' $M/salamence/src/past.rs; [ $(grep -c "TRUST: f32 = 6.0\|TRUST)).min(0.9)" $M/salamence/src/past.rs) = 2 ] || { echo "past.rs"; exit 1; }
sha256sum $M/metagross/nets/metagross.bin $M/salamence/nets/salamence.bin | cut -c1-8 | tr '\n' ' ' | grep -q "7995213d 718ef566" || { echo "networks of the bench"; exit 1; }
RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/bar2target cargo build --release > $W/logs/bar2.build.txt 2>&1 || { tail -5 $W/logs/bar2.build.txt; exit 1; }; echo "bar2 ready: $(sha256sum $W/bar2target/release/bar2 | cut -c1-8)"
