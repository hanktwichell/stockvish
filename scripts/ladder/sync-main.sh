#!/usr/bin/env bash
# sync-main.sh        takes in what others pushed to main, then pushes ours. Run it under: flock $S/publish.lock
# sync-main.sh loop   does that every minute, for the results updates of clients that started before others pushed to main too. Stop: touch $S/STOP-sync
S=${LAD:-/tmp/claude-0/s/101101452924/scratchpad/ladder}; cd /home/user/vgc-engine || exit 1
if [ "${1:-}" = loop ]; then while [ ! -e $S/STOP-sync ]; do flock $S/publish.lock bash $S/sync-main.sh; sleep 60; done; exit 0; fi
[ "$(git branch --show-current)" = main ] && [ ! -f .git/MERGE_HEAD ] || { echo "$(date -u +%T) not on main, or a merge is open"; exit 1; }
for try in 1 2 3; do
  git fetch -q origin main 2>/dev/null || { sleep 3; continue; }
  if [ "$(git rev-list --count HEAD..origin/main)" -gt 0 ]; then git merge -q --no-edit origin/main >/dev/null 2>&1 || { git merge --abort; echo "$(date -u +%T) CONFLICT with origin/main"; exit 1; }; fi
  [ "$(git rev-list --count origin/main..HEAD)" -gt 0 ] || exit 0
  git push -q origin HEAD:main 2>/dev/null && { git push -q origin HEAD:claude/gifted-goldberg-pftqj9 2>/dev/null; exit 0; }
  sleep 2
done
echo "$(date -u +%T) not pushed after 3 tries"; exit 1
