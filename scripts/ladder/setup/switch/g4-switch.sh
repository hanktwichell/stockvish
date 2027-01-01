#!/usr/bin/env bash
# Stockvish Bot moves from the first Garchomp test build to the second between two games
SP=/tmp/claude-0/s/101101452924/scratchpad; S=$SP/ladder; B=stockvishbot; W=/home/user/vgc-engine; [ -x $S/garchomp-g4/engine.sh ] && [ -x $S/vgarchomp-g4/engine/target/release/engine ] || exit 2
touch $S/STOP-$B; while pgrep -f "^bash $S/ace.sh $B" >/dev/null; do touch $S/STOP-$B; sleep 2; done; mv $S/STOP-$B $S/used-stop-$B-g4
echo "last room of g3: $(grep -a 'slowest move' $S/ladder-$B.log | tail -1 | grep -o '2[0-9]\{9\}' | head -1), $(date -u +%T)"
( flock 9; bash $S/publish-now.sh >/dev/null 2>&1; cp $SP/g3dry/record.js $W/ladder/record.js; cp $SP/g3dry/combo-count.js $S/combo-count.js; node $S/g4-setup.js ) 9>$S/publish.lock || { echo "not switched"; exit 1; }
CONC=3 setsid nohup bash $S/ace.sh $B >> $S/ladder-$B.log 2>&1 < /dev/null &
sleep 1; echo "SWITCHED $(date -u +%T)"; flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
