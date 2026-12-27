#!/usr/bin/env bash
# Ditto doubles 1.2 takes over from 1.1 after the open games (the owner, Dec 27: "replace the version of the bot playing each time a new bot is available"). 1.1's build and settings (previous.json) are kept.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; [ -x $S/ditto/ditto-v1.2/ditto/target/release/ditto ] || exit 2
touch $S/STOP-ditto
for i in $(seq 3600); do pgrep -f "bash $S/ditto.sh" >/dev/null || break; sleep 1; done
pgrep -f "bash $S/ditto.sh" >/dev/null && { echo "still running after an hour"; exit 1; }
mv $S/STOP-ditto $S/used-stop-ditto-12
cp $S/ditto/current.json $S/ditto/previous.json; cp $S/ditto/current-1.2.json $S/ditto/current.json.tmp && mv $S/ditto/current.json.tmp $S/ditto/current.json
CONC=3 setsid nohup bash $S/ditto.sh >> $S/ladder-stockvishbot-random.log 2>&1 < /dev/null &
sleep 3; echo "SWITCHED $(date -u +%T)"
