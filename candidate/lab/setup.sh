#!/bin/bash
# setup.sh: checks out the engines the bench measures with into w/ (not in the repository) and adds the measuring hooks.
cd "$(dirname "$0")" && mkdir -p w && R=$(git rev-parse --show-toplevel)
git -C "$R" fetch -q origin claude/project-thread-2b542r && git -C "$R" worktree add -q --detach "$PWD/w/mg" 5e12f1177 && git -C w/mg apply "$PWD/metagross.patch"
# v1.4's model of what ladder opponents pick, for `bin/leads.rs`
for f in src/habit.rs nets/habit.json; do git -C "$R" show a2f16218ebb81e5ff4bb64bca4cd28a1c6978c7e:salamence/$f > w/mg/salamence/$f; done
RUSTFLAGS="-C target-cpu=native" cargo build --release
