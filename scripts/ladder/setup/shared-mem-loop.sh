#!/usr/bin/env bash
# Every half hour: the shared memory learns from the new closed-sheet games of all our bots (v1.9's code; only v1.9 writes to the file). Stop: touch $S/STOP-shared-mem
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; export SHOWDOWN_DIR=$S/ps; cd $S/v1.9/engine || exit 1
while [ ! -e $S/STOP-shared-mem ]; do
  echo "=== $(date -u +%F\ %T)"; node $S/shared-links.js $S/games $S/shared/games && nice -n 19 node harness/opp_memory.js build $S/shared/mem-shared.json $S/shared/games --teams=$S/teamfiles 2>&1 | grep -v "^  no team"
  sleep 1800
done
