#!/bin/bash
# build.sh DIR: our build in the worktree DIR: Salamence's v1.6 candidate (823bb98dc: v1.5 with the repair of wrongly remembered locks, the check of single replacements, and the tracker that tells a disguised Zoroark from its double) plus garchomp.patch.
# The patch adds one setting, off unless asked for: `reply=1`. Networks come from outside: SAL_NET=FILE (battle), SAL_SET=...:pvnet=FILE (preview). Not a version: nothing here has passed a test of strength.
set -e; H=$(cd "$(dirname "$0")" && pwd); R=$(git -C "$H" rev-parse --show-toplevel); D=$1; BASE=823bb98dc4e6752181c7dc8db5abe5149ef83323
grep -q amx_tile /proc/cpuinfo || { echo "no AMX here: the wide network at preview would be too slow" >&2; exit 3; }
[ -d "$D" ] || { git -C "$R" cat-file -e $BASE 2>/dev/null || git -C "$R" fetch -q --depth 1 origin $BASE; git -C "$R" worktree add -q --detach "$D" $BASE; git -C "$D" apply "$H/garchomp.patch"; }
cmp -s <(git -C "$D" diff) "$H/garchomp.patch" || { echo "$D is not the base with garchomp.patch" >&2; exit 2; }
[ -d "$D/engine/harness/node_modules" ] || (cd "$D/engine/harness" && npm ci --silent > /dev/null)
cd "$D/salamence"; export RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR="$D/salamence/target"; cargo build --release --bin salamence-engine; cargo test --release --bin salamence-engine; sha256sum target/release/salamence-engine
