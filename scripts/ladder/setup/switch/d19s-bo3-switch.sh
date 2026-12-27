#!/usr/bin/env bash
# Dragonite's best of three changes its team between two matches. The used stop file is kept under another name.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishdragonite
touch $S/STOP-$B-bo3
while pgrep -f "^bash $S/bo3.sh $B" >/dev/null; do sleep 2; done
mv $S/STOP-$B-bo3 $S/used-stop-$B-bo3
cp $S/bo3/$B.json $S/bo3/$B.before-d19s.json
flock $S/publish.lock node $S/d19s-bo3-setup.js || echo "not switched: going on with Team A"
CONC=1 setsid nohup bash $S/bo3.sh $B >> $S/ladder-$B-bo3.log 2>&1 < /dev/null &
sleep 2; flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1; echo "SWITCHED $(date -u +%T)"
