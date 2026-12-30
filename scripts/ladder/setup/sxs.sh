#!/usr/bin/env bash
# sxs.sh   StockvishSalamence: Salamence v1.4 and v1.6 side by side, 250 games each (sxs-setup.js wrote sxs.json). ace.sh waits meanwhile (PAUSE-stockvishsalamence) and goes on when this ends.
# Safe to restart: counts come from the game files. Stop: touch $S/STOP-stockvishsalamence (then ace.sh stops too)
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; BOT=stockvishsalamence; CONC=${CONC:-5}; export SHOWDOWN_DIR=$S/ps
while :; do
  [ ! -e $S/STOP-$BOT ] || { echo "=== stop file"; exit 0; }
  node $S/combos-json.js $S/sxs.json $S/games none > $S/combos-sxs.json || { sleep 30; continue; }
  n=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1])).reduce((a,c)=>a+c.left,0))' $S/combos-sxs.json)
  if [ "$n" -le 0 ]; then
    flock $S/publish.lock bash $S/publish-now.sh; mv $S/PAUSE-$BOT $S/used-PAUSE-$BOT; echo "=== salamence side by side: all matches played at $(date -u +%H:%M:%S)"; exit 0; fi
  echo "=== $BOT side by side: $n games left at $(date -u +%H:%M:%S)"; t0=$(date +%s)
  VERSION=1.9 COMBOS_FILE=$S/combos-stockvishsalamence-sxs.json
  cp $S/combos-sxs.json $COMBOS_FILE; export VERSION COMBOS_FILE; CONC=$CONC bash $S/run-ladder.sh $BOT $n
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
