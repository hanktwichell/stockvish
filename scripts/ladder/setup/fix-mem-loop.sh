#!/usr/bin/env bash
# every 3 hours: fix-mem.sh, until the bots play versions with the fix built in. Stop: touch $S/STOP-fix-mem
S=/tmp/claude-0/s/101101452924/scratchpad/ladder
while [ ! -e $S/STOP-fix-mem ]; do sleep 10800; [ -e $S/STOP-fix-mem ] || bash $S/fix-mem.sh >> $S/fix-mem.log 2>&1; done
