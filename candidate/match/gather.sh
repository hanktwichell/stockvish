#!/bin/bash
# gather.sh DIR JOB UNITS [FIRST]: the raw files of a job that the helpers play (strength2, strength2b and their trials), unopened, from the branches of helpers 1 to 8 into the empty folder DIR: units FIRST (default 1) to UNITS. Prints each branch's commit and units, and what is missing or stands on two branches (which would mean that two machines played one unit: no look, the manager is asked). Shows no score. For second1, played by the tracks: ../second/gather.sh.
set -e; D=${1:?}; J=${2:?}; U=${3:?}; F=${4:-1}; mkdir -p "$D"; D=$(cd "$D" && pwd); [ -z "$(ls "$D")" ] || { echo "$D isn't empty"; exit 1; }; cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; bad=0; m=
for n in 1 2 3 4 5 6 7 8; do git fetch -q ${FROM:-origin} claude/garchomp-helper-$n 2>/dev/null || { echo "helper $n: can't be fetched"; bad=1; continue; }; c=$(git rev-parse FETCH_HEAD); L=$(git ls-tree --name-only $c swarm/ | sed 's,.*/,,' | grep -E "^$J\.[0-9]+\.txz$" | sort -t. -k2n) || true; k=
  for f in $L; do u=${f#$J.}; u=${u%.txz}; [ $u -ge $F ] && [ $u -le $U ] || { [ $u -lt $F ] || { echo "  helper $n: $f is beyond unit $U"; bad=1; }; continue; }; k="$k $u"; [ ! -e "$D/$f" ] || { echo "  $f is on two branches"; bad=1; continue; }; git show $c:swarm/$f > "$D/$f"; done
  echo "helper $n ${c:0:10}:${k:- nothing}"; done
for u in $(seq $F $U); do [ -s "$D/$J.$u.txz" ] || { m="$m $u"; bad=1; }; done; [ -z "$m" ] || echo "missing:$m"
[ $bad = 0 ] && echo "all units $F to $U of $J: commit them, then look once" || { echo "NOT COMPLETE: no look"; exit 1; }
