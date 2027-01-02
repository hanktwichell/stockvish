#!/bin/bash
# gather_real.sh DIR: the real test's raw files (../real/) from the ten branches, unopened; prints commits, each part's last status line and what is missing. Shows no score. DIR must be empty. Part K even: Metagross's search, odd: Salamence's; runs K/2*4 to +3. ZERO=3: part 0 was played by track 3.
set -e; D=${1:?}; mkdir -p $D; D=$(cd $D && pwd); [ -z "$(ls $D)" ] || { echo "$D isn't empty"; exit 1; }; cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; bad=0
for k in 0 1 2 3 4 5 6 7 8 9; do case $k in 0) b=track-${ZERO:-1} p=candidate/tracks/1/raw/real;; 9) b=track-6 p=candidate/tracks/1/raw/real;; *) b=helper-$k p=swarm;; esac; [ $((k % 2)) = 0 ] && g=mg || g=sal
  git fetch -q ${FROM:-origin} claude/garchomp-$b 2>/dev/null || { echo "part $k: $b can't be fetched"; bad=1; continue; }; c=$(git rev-parse FETCH_HEAD); l=$(git show $c:$p/$g.status.$k.txt 2>/dev/null | tail -1); echo "part $k $b ${c:0:10}: ${l:-nothing}"; [[ $l = *"ALL DONE $g part $k" ]] || { bad=1; continue; }
  for f in $(git ls-tree --name-only $c $p/ | sed 's,.*/,,' | grep -E "^$g\.(twin|read|begun|void|clock|status|err)\."); do [ ! -e $D/$f ] || { echo "  $f is on two branches"; bad=1; }; git show $c:$p/$f > $D/$f; done
  [ -s $D/$g.clock.$k.jsonl.xz ] || { echo "  no record of the clock"; bad=1; }
  for r in $(seq $((k / 2 * 4)) $((k / 2 * 4 + 3))); do for a in twin read; do x=$(xz -dc $D/$g.$a.$r.jsonl.xz 2>/dev/null | wc -l); [ $x = 100 ] || { echo "  $g $a run $r: $x games"; bad=1; }; [ -s $D/$g.begun.$a.$r.jsonl.xz ] || { echo "  $g $a run $r: no list of starts"; bad=1; }; done; done; done
[ $bad = 0 ] && echo "all 40 runs in both arms, 8000 games: commit them, then look once" || { echo "NOT COMPLETE: no look"; exit 1; }
