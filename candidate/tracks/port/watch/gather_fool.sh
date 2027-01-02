#!/bin/bash
# gather_fool.sh STAGE DIR: the ten parts of a test against fooling (../fool/; STAGE copy or student) from their branches, unopened; prints commits, last status lines and line counts. Shows no score.
set -e; G=${1:?}; D=${2:?}; mkdir -p $D; D=$(cd $D && pwd); cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; bad=0; read -r _ R T _ _ < <(grep "^$G " candidate/tracks/port/fool/size.txt); [ -n "$T" ]; W=$((R / 10 * T))
for k in 0 1 2 3 4 5 6 7 8 9; do case $k in 0) b=track-1 p=candidate/tracks/1/raw/fool;; 9) b=track-6 p=candidate/tracks/1/raw/fool;; *) b=helper-$k p=swarm;; esac
  git fetch -q ${FROM:-origin} claude/garchomp-$b 2>/dev/null || { echo "part $k: $b can't be fetched"; bad=1; continue; }; c=$(git rev-parse FETCH_HEAD); l=$(git show $c:$p/fool.$G.$k.status 2>/dev/null | tail -1); [[ $l = *"ALL DONE $G part $k" ]] || { echo "part $k $b ${c:0:10} not done: ${l:-nothing}"; bad=1; continue; }
  for a in twin read; do git show $c:$p/fool.$G.$k.$a.txt.xz > $D/fool.$G.$k.$a.txt.xz; n=$(xz -dc $D/fool.$G.$k.$a.txt.xz | wc -l); [ $n = $W ] || { echo "  part $k $a: $n games, wanted $W"; bad=1; }; done; echo "part $k $b ${c:0:10}: $W games in both arms"; done
[ $bad = 0 ] && echo "all ten parts: commit them, then look once" || { echo "NOT COMPLETE: no look"; exit 1; }
