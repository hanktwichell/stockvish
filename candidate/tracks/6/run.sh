#!/bin/bash
# run.sh W: the ceiling test and the two-previews count, in the folder W (outside the repository). Resumable: start it again after a stop.
set -e; W=$1; H=$(cd "$(dirname "$0")" && pwd); R=$(git -C "$H" rev-parse --show-toplevel); B=8b0896f8ad117529aa256e08ba48906280168b40
mkdir -p $W; [ -d $W/v16 ] || { git -C "$R" cat-file -e $B 2>/dev/null || git -C "$R" fetch -q --depth 1 origin $B; git -C "$R" worktree add -q --detach $W/v16 $B; git -C $W/v16 apply "$R/candidate/build/garchomp.patch"; }
[ -s $W/r8.bin ] || gh api "repos/hanktwichell/vgc-engine/contents/swarm/r8.bin?ref=claude/garchomp-helper-1" -H "Accept: application/vnd.github.raw" > $W/r8.bin
[ "$(sha256sum < $W/r8.bin | cut -c1-8)" = dcc70495 ]
cp $H/deep.rs $W/v16/salamence/src/bin/; cd $W/v16/salamence; [ "$(sha256sum nets/v15-preview.bin | cut -c1-8)" = aff47bdc ]
RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/tgt cargo build -q --release --bin deep; D=$W/tgt/release/deep
$D play $W/r8.bin teams/dev.txt 960001 $W/ceiling.txt 4 100 400 40 1822 0 1999
$D same $W/r8.bin teams/dev.txt 960002 $W/same40.txt 4 100 40 0 499
$D same $W/r8.bin teams/dev.txt 960003 $W/same400.txt 4 100 400 0 199
echo ALL DONE
