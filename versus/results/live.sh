#!/bin/bash
# Every five minutes: the running match's new games into ../site, committed and pushed to this branch, where the
# live page reads them. Stops by itself when the match is complete.
cd "$(dirname "$0")/.." || exit 1
LIVE=https://raw.githubusercontent.com/hanktwichell/stockvish/claude/optimistic-fermi-8y2jab/versus/site/
while :; do
  t=$(date +%s); python3 viz/export.py results/games.jsonl site --site --planned 2250 --live $LIVE || echo "export failed"
  n=$(grep -c '}$' results/games.jsonl)
  git add site && git commit -q -m "Versus: $n of 2,250 games

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21WvDnHApJk7EsvzbvR" -- site
  for w in 2 4 8 16; do git push -q origin claude/optimistic-fermi-8y2jab 2>/dev/null && break; echo "push failed, again in $w s"; sleep $w; done
  [ "$n" -ge 2250 ] && { echo "all games in"; exit; }
  sleep $((300 - ($(date +%s) - t) % 300))
done
