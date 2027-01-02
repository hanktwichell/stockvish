#!/bin/bash
# gather.sh DIR [JOB UNITS]: the raw files of the match (default second1, 80 units) from the four tracks' branches, unopened, into the empty folder DIR; prints each branch's commit and units and what is missing or there twice. Shows no score. WHO.md says who plays what; a unit may have moved to another track (1 to 6), so all six are asked.
set -e; D=${1:?}; J=${2:-second1}; U=${3:-80}; mkdir -p $D; D=$(cd $D && pwd); [ -z "$(ls $D)" ] || { echo "$D isn't empty"; exit 1; }; cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; bad=0
for n in 1 2 3 4 5 6; do p=candidate/tracks/$n/raw/$J; git fetch -q ${FROM:-origin} claude/garchomp-track-$n 2>/dev/null || { echo "track $n: can't be fetched"; bad=1; continue; }; c=$(git rev-parse FETCH_HEAD); L=$(git ls-tree --name-only $c $p/ | sed 's,.*/,,' | grep -E "^$J\.[0-9]+\.txz$" | sort -t. -k2n) || true
  [ -z "$L" ] || echo "track $n ${c:0:10}: $(echo "$L" | wc -l) units, $(echo "$L" | cut -d. -f2 | paste -sd' ')"
  for f in $L; do [ ! -e $D/$f ] || { echo "  $f is on two branches"; bad=1; continue; }; git show $c:$p/$f > $D/$f; done; done
for u in $(seq $U); do [ -s $D/$J.$u.txz ] || { m="$m $u"; bad=1; }; done; [ -z "$m" ] || echo "missing:$m"
[ "$(ls $D | wc -l)" = $U ] || { echo "$(ls $D | wc -l) files, expected $U"; bad=1; }
[ $bad = 0 ] && echo "all $U units: commit them, then look once" || { echo "NOT COMPLETE: no look"; exit 1; }
