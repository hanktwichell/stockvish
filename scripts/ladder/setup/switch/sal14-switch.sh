#!/usr/bin/env bash
# Salamence v1.4 joins the normal ladder round, between two games.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishsalamence; [ -x $S/salamence-v1.4/engine.sh ] || exit 2
touch $S/STOP-$B
while pgrep -f "^bash $S/ace.sh $B" >/dev/null; do touch $S/STOP-$B; sleep 2; done
mv $S/STOP-$B $S/used-stop-$B
cp $S/ace-queue.json $S/ace-queue.before-sal14.json; cp $S/ace-stockvishsalamence.json $S/ace-stockvishsalamence.before-sal14.json; cp $S/ace-next.js $S/ace-next.js.before-sal14; cp $S/ace.sh $S/ace.sh.before-sal14
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
if flock $S/publish.lock node $S/sal14-setup.js; then flock $S/publish.lock mv $S/ace-next.js.new $S/ace-next.js; mv $S/ace.sh.new $S/ace.sh; else echo "not switched: the old round goes on"; fi
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
setsid nohup bash $S/ace.sh $B >> $S/ladder-$B.log 2>&1 < /dev/null &
sleep 1; echo "SWITCHED $(date -u +%T)"
