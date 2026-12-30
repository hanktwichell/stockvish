#!/bin/bash
# run.sh D STEP: track 4's ceiling test in the folder D (g3 worktree in D/g3, built into D/target, r8 in D/nets). Started again it skips finished positions.
# STEP build | make | clock (nothing else may run) | long. Then read.py D/clock.out D/long.out D/long.out
set -e; D=$1; H=$(cd "$(dirname "$0")" && pwd); R=$(git -C "$H" rev-parse --show-toplevel); BASE=8b0896f8ad117529aa256e08ba48906280168b40; cd $D
grep -q amx_tile /proc/cpuinfo && grep -q avx512_vnni /proc/cpuinfo || { echo "another processor"; exit 3; }
S=sal:nets/r8.bin:floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1; Z=mine=999:theirs=999:every=256; A=target/release/away
case $2 in
 build) [ -d g3 ] || { git -C $R cat-file -e $BASE 2>/dev/null || git -C $R fetch -q --depth 1 origin $BASE; git -C $R worktree add -q --detach $D/g3 $BASE; git -C g3 apply $R/candidate/build/garchomp.patch; git -C g3 apply $H/away.patch; }; cd g3/salamence; RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$D/target cargo build --release --bin away;;
 make) $A make 600 4 940000 g3/salamence/teams/dev.txt all.pos $S:steps=1000:pv=600000:pn=30;;
 clock) c=$S:ms=1975; $A run all.pos clock.out 2 941000 0 600 B1@$c C1@$c:mine=999:theirs=999 S1@$c:same=1 B2@$c C2@$c:mine=999:theirs=999 S2@$c:same=1 B3@$c;;
 long) PICKS=clock.out $A run all.pos long.out 4 942000 0 600 L@$S:steps=120000:every=256 F@$S:steps=120000:$Z W/5-8@$S:steps=80000:$Z:inner=12 E/0-4@$S:steps=40000:$Z:inner=16:depth=30 J/5-8@$S:steps=100000:$Z:inner=12:probes=30000 J/0-4@$S:steps=50000:$Z:inner=16:depth=30:probes=20000;;
esac
