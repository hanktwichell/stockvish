#!/bin/bash
# gather.sh STAGE DIR: the ten parts of a stage from their branches, unopened; prints commits and line counts, and which parts aren't done yet. Shows no score.
set -e; G=${1:?}; D=${2:?}; mkdir -p $D; D=$(cd $D && pwd); cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
for k in 0 1 2 3 4 5 6 7 8 9; do case $k in 0) b=track-1; p=candidate/tracks/1/raw/strangers;; 9) b=track-6; p=candidate/tracks/1/raw/strangers;; *) b=helper-$k; p=swarm;; esac
 git fetch -q origin claude/garchomp-$b 2>/dev/null; c=$(git rev-parse FETCH_HEAD); l=$(git show $c:$p/$G.$k.status 2>/dev/null | tail -1); [[ $l = *"ALL DONE"* ]] || { echo "part $k not done: $l"; continue; }
 for a in twin seen; do git show $c:$p/$G.$k.$a.txt.xz > $D/$G.$k.$a.txt.xz; done; echo "part $k $b ${c:0:10} $(xz -dc $D/$G.$k.twin.txt.xz | wc -l) $(xz -dc $D/$G.$k.seen.txt.xz | wc -l)"; done
