#!/bin/bash
# copies.sh: what the hourly copies (../hourly.sh) on the 14 branches hold: last push, names, line counts. Shows no score.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; for b in helper-1 helper-2 helper-3 helper-4 helper-5 helper-6 helper-7 helper-8 track-1 track-2 track-3 track-4 track-5 track-6; do case $b in helper*) p=swarm;; *) p=candidate/tracks/${b#track-}/raw/hourly;; esac
git fetch -q origin claude/garchomp-$b 2>/dev/null; c=$(git rev-parse FETCH_HEAD); echo "$b ${c:0:10} $(git log -1 --format=%cd --date=format:%H:%M $c) | $(git show $c:$p/hourly.sums 2>/dev/null | cut -d' ' -f2- | tr '\n' ';')"; done
