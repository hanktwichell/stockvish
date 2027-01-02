#!/bin/bash
# gather.sh DIR WHO...: the deciding match's raw files from the machines' branches, unopened (WHO: helper:K or track:N, as in decide.sh). Prints commits, each machine's last status line, and which of the 160 runs are short, missing or on two branches. Shows no score. DIR must be empty.
set -e; D=${1:?}; shift; mkdir -p $D; D=$(cd $D && pwd); [ -z "$(ls $D)" ] || { echo "$D isn't empty"; exit 1; }; cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; bad=0
for w in "$@"; do n=${w#*:}; case $w in track:*) b=claude/garchomp-track-$n p=candidate/tracks/$n/raw/decide;; helper:*) b=claude/garchomp-helper-$n p=swarm;; *) exit 1;; esac
  git fetch -q origin $b 2>/dev/null; c=$(git rev-parse FETCH_HEAD); l=$(git show $c:$p/status.${w/:/}.txt 2>/dev/null | tail -1); echo "$w ${c:0:10}: $l"; [[ $l = *"ALL DONE"* ]] || bad=1
  for f in $(git ls-tree --name-only $c $p/ | sed 's,.*/,,' | grep -E '^(dra|tyr)\.'); do case $f in *.err.txt.xz) git show $c:$p/$f > $D/${w/:/}.$f;; *) [ ! -e $D/$f ] || { echo "  $f is on two branches"; bad=1; }; git show $c:$p/$f > $D/$f;; esac; done; done
for e in dra tyr; do for r in $(seq 0 79); do for a in twin read; do x=$(xz -dc $D/$e.$a.$r.jsonl.xz 2>/dev/null | wc -l); [ $x = 100 ] || { echo "  $e $a run $r: $x games"; bad=1; }; done; done; done
[ $bad = 0 ] && echo "all 160 runs in both arms, 32000 games: commit them, then look once" || { echo "NOT COMPLETE: no look"; exit 1; }
