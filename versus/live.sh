#!/bin/bash
# live.sh RESULTS PAGE NAME (e.g. results/tyranitar2 tyranitar2 "Dragonite v1.5 against Tyranitar"), run in versus/.
# Every five minutes: the running match's new games into PAGE, committed and pushed to this branch, where the live page
# reads them; every hour also a copy of the games and the memories, to carry on from if this machine goes. Stops when the
# match is complete (PLANNED games, 2250 if not given).
cd "$(dirname "$0")" || exit 1
exec 9>"/tmp/versus-live-$2.lock"; flock -n 9 || { echo "already running"; exit 1; }
B=$(git branch --show-current); LIVE=https://raw.githubusercontent.com/hanktwichell/stockvish/$B/versus/$2/; R=$1; P=$2; saved=0
while :; do
  t=$(date +%s); nice python3 viz/export.py $R/games.jsonl $P --site --planned ${PLANNED:-2250} --live $LIVE || echo "export failed"
  n=$(grep -c '}$' $R/games.jsonl)
  if [ $((t - saved)) -ge 3500 ]; then mkdir -p $R/saved && cp $R/games.jsonl $(ls $R/mem/*.json 2>/dev/null) $R/saved/ && saved=$t; fi
  git add $P $R/saved && git commit -q -m "Versus: $3, $n of ${PLANNED:-2250} games

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>
Claude-Session: https://claude.ai/code/session_012Cc21WvDnHApJk7EsvzbvR" -- $P $R/saved
  for w in 2 4 8 16; do git push -q origin "$B" 2>/dev/null && break; echo "push failed, again in $w s"; sleep $w; done
  [ "$n" -ge ${PLANNED:-2250} ] && { echo "all games in"; exit; }
  sleep $((300 - ($(date +%s) - t) % 300)) 9>&-   # not holding the lock
done
