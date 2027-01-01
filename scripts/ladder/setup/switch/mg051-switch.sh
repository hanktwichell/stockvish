#!/usr/bin/env bash
# Metagross moves to v0.5.1 on the normal ladder between two games; best of three stays on v0.2
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishmetagross; [ -x $S/metagross-v0.5.1/engine.sh ] || exit 2
touch $S/STOP-$B
while pgrep -f "^bash $S/ace.sh $B" >/dev/null; do touch $S/STOP-$B; sleep 2; done
mv $S/STOP-$B $S/used-stop-$B-051
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
flock $S/publish.lock mv $S/ace-next.mg051.js $S/ace-next.js
flock $S/publish.lock node $S/mg051-setup.js && flock $S/publish.lock node $S/ace-next.js $B || { echo "not switched"; exit 1; }
setsid nohup bash $S/ace.sh $B >> $S/ladder-$B.log 2>&1 < /dev/null &
sleep 1; echo "SWITCHED $(date -u +%T)"
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
