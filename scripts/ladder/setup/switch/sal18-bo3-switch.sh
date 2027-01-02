#!/usr/bin/env bash
# Salamence v1.8 takes over best of three from v1.7 between two matches.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishsalamence
grep -q '"bo3-3"' $S/bo3/$B.json || { echo "not v1.7s round"; exit 1; }
touch $S/STOP-$B-bo3; while pgrep -f "^bash $S/bo3.sh $B" >/dev/null; do sleep 2; done
mv $S/STOP-$B-bo3 $S/used-stop-$B-bo3
cp $S/bo3/$B.json $S/bo3/$B.before-s18.json
flock $S/publish.lock node $S/sal18-bo3-setup.js || echo "not switched: going on with v1.7"
CONC=1 setsid nohup bash $S/bo3.sh $B >> $S/ladder-$B-bo3.log 2>&1 < /dev/null &
sleep 2; flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1; echo "SWITCHED $(date -u +%T)"
