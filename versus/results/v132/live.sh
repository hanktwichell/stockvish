#!/bin/bash
# Every five minutes: the running match's new games into ../../v132, committed and pushed to this branch, where the live page
# reads them; every hour also a copy of the games and the memories, to carry on from if this machine goes. Stops when the
# match is complete.
cd "$(dirname "$0")/../.." || exit 1
exec 9>/tmp/versus-live.lock; flock -n 9 || { echo "already running"; exit 1; }
LIVE=https://raw.githubusercontent.com/hanktwichell/stockvish/claude/optimistic-fermi-8y2jab/versus/v132/; R=results/v132; saved=0
while :; do
  t=$(date +%s); nice python3 viz/export.py $R/games.jsonl v132 --site --planned 2250 --live $LIVE || echo "export failed"
  n=$(grep -c '}$' $R/games.jsonl)
  if [ $((t - saved)) -ge 3500 ]; then mkdir -p $R/saved && cp $R/games.jsonl $R/mem/*.json $R/saved/ && saved=$t; fi
  git add v132 $R/saved && git commit -q -m "Versus: v1.3.2 against v1.3.1, $n of 2,250 games

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21WvDnHApJk7EsvzbvR" -- v132 $R/saved
  for w in 2 4 8 16; do git push -q origin claude/optimistic-fermi-8y2jab 2>/dev/null && break; echo "push failed, again in $w s"; sleep $w; done
  [ "$n" -ge 2250 ] && { echo "all games in"; exit; }
  sleep $((300 - ($(date +%s) - t) % 300))
done
