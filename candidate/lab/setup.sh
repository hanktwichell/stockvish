#!/bin/bash
# setup.sh: checks out the engines the bench measures with into w/ (not in the repository) and adds the measuring hooks.
cd "$(dirname "$0")" && mkdir -p w && R=$(git rev-parse --show-toplevel)
git -C "$R" fetch -q origin claude/project-thread-2b542r && git -C "$R" worktree add -q --detach "$PWD/w/mg" 5e12f1177 && git -C w/mg apply "$PWD/metagross.patch"
RUSTFLAGS="-C target-cpu=native" cargo build --release
