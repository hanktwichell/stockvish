#!/bin/bash
# setup.sh TARGET NETS: the bench (../../lab/setup.sh, unless it stands), g3's two memory settings (pgames=6, pmost=0.9 instead of 12 and 0.75), the networks, and this program into TARGET.
cd "$(dirname "$0")"; H=$PWD; L=$H/../../lab; T=$1; N=$2; mkdir -p $N
get() { [ "$(sha256sum $N/$4 2>/dev/null | cut -c1-8)" = $3 ] || gh api "repos/hanktwichell/vgc-engine/contents/$1?ref=$2" -H "Accept: application/vnd.github.raw" > $N/$4; [ "$(sha256sum $N/$4 | cut -c1-8)" = $3 ] || { echo "network $4"; exit 1; }; }
get swarm/r8.bin claude/garchomp-helper-1 dcc70495 r8.bin; get salamence/nets/v15-preview.bin 8b0896f8a aff47bdc c128.bin; get metagross/nets/metagross.bin 242be4308 18508c49 n76.bin; get salamence/nets/round10/a64.bin 5a3d13118 9f3730f8 a64.bin
M=$L/w/mg; C=5e12f1177; FILES="$(sed -n 's,^+++ b/,,p' $L/metagross.patch | tr '\n' ' ')salamence/src/habit.rs salamence/nets/habit.json"
# the bench must be the one of the ceiling, whatever this machine measured before: checked by the contents of every changed file (as in candidate/final/bar2/setup.sh)
right() { [ "$(cd $M 2>/dev/null && cat $FILES 2>/dev/null | sha256sum | cut -c1-16)" = 1a9d346ce507d609 ] && [ "$(git -C $M rev-parse --short=9 HEAD)" = $C ]; }
if ! right; then git fetch -q origin claude/project-thread-2b542r; mkdir -p $L/w; git worktree prune; [ -d $M ] || git worktree add -q --detach $M $C; [ "$(git -C $M rev-parse --short=9 HEAD)" = $C ] || { echo "bench: another commit"; exit 1; }
  git -C $M checkout -q $C -- $(sed -n 's,^+++ b/,,p' $L/metagross.patch); git -C $M apply $(cd $L && pwd)/metagross.patch; rm -f $M/salamence/src/habit.rs $M/salamence/nets/habit.json; fi
A=a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e; for f in src/habit.rs nets/habit.json; do [ -s $L/w/mg/salamence/$f ] || gh api "repos/hanktwichell/vgc-engine/contents/salamence/$f?ref=$A" -H "Accept: application/vnd.github.raw" > $L/w/mg/salamence/$f; done   # a shallow clone doesn't hold that commit
sed -i 's/^const TRUST: f32 = 12.0;/const TRUST: f32 = 6.0;/; s/(self.n + TRUST)).min(0.75)/(self.n + TRUST)).min(0.9)/' $L/w/mg/salamence/src/past.rs; [ $(grep -c "TRUST: f32 = 6.0\|TRUST)).min(0.9)" $L/w/mg/salamence/src/past.rs) = 2 ] || { echo "past.rs"; exit 1; }
right || { echo "bench: not the one of the ceiling, even when made again"; exit 1; }
RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$T cargo build --release --manifest-path $H/Cargo.toml 2>&1 | grep -E "^error|^warning: unused|Finished" -A9
