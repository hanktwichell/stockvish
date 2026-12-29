#!/bin/bash
# build.sh DIR: our build in the worktree DIR: Salamence v1.6 (8b0896f8a, since Dec 29; before that its candidate 823bb98dc, which gives an illegal answer when a guessed Imprison seals all our moves) plus garchomp.patch.
# The patch adds two settings, off unless asked for: `reply=1` (engine) and `again=MS` (harness: time for asking again after Showdown refused a choice for something hidden). Networks come from outside: SAL_NET=FILE (battle), SAL_SET=...:pvnet=FILE (preview). Not a version: nothing here has passed a test of strength.
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$(git -C "$H" rev-parse --show-toplevel); D=$1; BASE=8b0896f8ad117529aa256e08ba48906280168b40
grep -q amx_tile /proc/cpuinfo || { echo "no AMX here: the wide network at preview would be too slow" >&2; exit 3; }
[ -d "$D" ] || { git -C "$R" cat-file -e $BASE 2>/dev/null || git -C "$R" fetch -q --depth 1 origin $BASE; git -C "$R" worktree add -q --detach "$D" $BASE; git -C "$D" apply "$H/garchomp.patch"; }
[ "$(git -C "$D" rev-parse HEAD)" = $BASE ] && cmp -s <(git -C "$D" diff | grep -v '^index ') <(grep -v '^index ' "$H/garchomp.patch") || { echo "$D is not the base with garchomp.patch" >&2; exit 2; }
[ -d "$D/engine/harness/node_modules" ] || (cd "$D/engine/harness" && npm ci --silent > /dev/null)
cd "$D/salamence"; export RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR="$D/salamence/target"; cargo build --release --bin salamence-engine; cargo test --release --bin salamence-engine; sha256sum target/release/salamence-engine
