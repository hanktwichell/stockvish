#!/usr/bin/env bash
# Salamence v1.7 takes v1.6's place on the normal ladder as soon as the side-by-side test of v1.4 and v1.6 has ended by itself (sxs.sh). Best of three stays with v1.6. The used stop file is kept under another name.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; B=stockvishsalamence; [ -x $S/salamence-v1.7/engine.sh ] && [ -x $S/v1.16/engine/target/release/engine ] || exit 2
grep -q 'salamence-1.7' $S/ace.sh && grep -qF '1\.[467]' $S/ace-next.js || { echo "ace.sh or ace-next.js not ready"; exit 2; }
until grep -q "side by side: all matches played" $S/ladder-$B.log && [ ! -e $S/PAUSE-$B ] && ! pgrep -f "^bash $S/sxs.sh" >/dev/null; do sleep 5; done
touch $S/STOP-$B
while pgrep -f "^bash $S/ace.sh $B" >/dev/null; do touch $S/STOP-$B; sleep 2; done
mv $S/STOP-$B $S/used-stop-$B
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
flock $S/publish.lock node $S/sal17-setup.js && flock $S/publish.lock node $S/ace-next.js $B || { echo "not switched"; exit 1; }
flock $S/publish.lock bash $S/publish-now.sh >/dev/null 2>&1
setsid nohup bash $S/ace.sh $B >> $S/ladder-$B.log 2>&1 < /dev/null &
echo "SWITCHED $(date -u +%T)"
