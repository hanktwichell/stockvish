#!/bin/bash
# run.sh W: the ceiling test of track 2 in the folder W (r8.bin in it), after `bash candidate/lab/setup.sh`. Fixed steps, no clock; no AMX needed. Can be started again after a stop only by hand (see truth2.rs: OUT.raw must keep step with OUT).
set -e; W=$1; H=$(cd "$(dirname "$0")" && pwd); L=$H/../../lab; M=$L/w/mg; N=$M/salamence/nets/salamence.bin; D=$M/metagross/teams/dev.txt; O=$W/out; mkdir -p $O
echo "dcc704956d2e2880a12dd88f2e7b560e964c76914449b9a733aefa9880032311  $W/r8.bin" | sha256sum -c --quiet
git -C $M apply --reverse --check $H/megafacts.patch 2>/dev/null || git -C $M apply $H/megafacts.patch
(cd $H/bench && RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$W/t cargo build --release 2>&1 | tail -1); B=$W/t/release
# A: the 3,000 positions of seed 23 again (their games to the end are in results/phase1/truth/t23.txt). SAL_EMU: the matrix unit's arithmetic, so that the games come out the same; the old network's value of every position proves it
date -u; SAL_EMU=1 $B/truth2 sal:$N:steps=100 $D $O/a.txt 3000 4 23 0 $N; $B/megas $O/a.txt.raw $W/r8.bin $O/a.m
# B: 10,000 new positions, four games each to the end, g3's network on both sides
date -u; $B/truth2 sal:$W/r8.bin:steps=100 $D $O/b.txt 10000 4 920001 4 $W/r8.bin; $B/megas $O/b.txt.raw $W/r8.bin $O/b.m; date -u
