#!/usr/bin/env bash
# Dragonite v1.16 takes over best of three from v1.14.1 between two matches.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishdragonite
grep -q '"bo3-4"' $S/bo3/$B.json || { echo "not v1.14.1s round"; exit 1; }
touch $S/STOP-$B-bo3; while pgrep -f "^bash $S/bo3.sh $B" >/dev/null; do sleep 2; done
mv $S/STOP-$B-bo3 $S/used-stop-$B-bo3
cp $S/bo3/mem-v1.8.json $S/bo3/mem-v1.8.before-v1.16.json; cp $S/bo3/$B.json $S/bo3/$B.before-d116.json
flock $S/publish.lock node $S/d116-bo3-setup.js || echo "not switched: going on with v1.14.1"
CONC=1 setsid nohup bash $S/bo3.sh $B >> $S/ladder-$B-bo3.log 2>&1 < /dev/null &
sleep 2; flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1; echo "SWITCHED $(date -u +%T)"
