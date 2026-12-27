#!/usr/bin/env bash
# Waits until Dragonite v1.9 has played NEED (150) best-of-three matches with the new Team S (arm bo3-2), then v1.13 takes over between two matches.
# Safe to restart. Call it off: touch $S/STOP-d113-bo3. The used stop file is kept under another name.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishdragonite; NEED=${NEED:-150}
n() { find $S/bo3/games -name 'game-*.json' -newermt '2026-12-27 21:29 UTC' -print0 | xargs -0 -r grep -l '"arm": *"bo3-2"' | wc -l; }
grep -q '"bo3-2"' $S/bo3/$B.json || { echo "not v1.9's round"; exit 1; }
until [ "$(n)" -ge $NEED ]; do [ ! -e $S/STOP-d113-bo3 ] || { echo "called off"; exit 0; }; sleep 30; done
echo "$(n) matches at $(date -u +%T)"; touch $S/STOP-$B-bo3
while pgrep -f "^bash $S/bo3.sh $B" >/dev/null; do sleep 2; done
mv $S/STOP-$B-bo3 $S/used-stop-$B-bo3
cp $S/bo3/mem-v1.8.json $S/bo3/mem-v1.8.before-v1.13.json; cp $S/bo3/$B.json $S/bo3/$B.before-d113.json; cp $S/ace-queue.json $S/ace-queue.before-d113bo3.json
flock $S/publish.lock node $S/d113-bo3-setup.js || echo "not switched: going on with v1.9"
CONC=1 setsid nohup bash $S/bo3.sh $B >> $S/ladder-$B-bo3.log 2>&1 < /dev/null &
sleep 2; flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1; echo "SWITCHED $(date -u +%T)"
