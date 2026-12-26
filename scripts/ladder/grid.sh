#!/usr/bin/env bash
# The best team × play style search on Stockvishy (grid-next.js), after the Tyranitar trial. Safe to restart: counts come from the game files, the round from grid.json.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; BOT=${BOT:-stockvishy}; CONC=${CONC:-10}; MEM=$S/mem-v1.5.json; export SHOWDOWN_DIR=$S/ps
next() { flock $S/publish.lock bash $S/publish-now.sh; flock $S/publish.lock node $S/grid-next.js; flock $S/publish.lock bash $S/publish-now.sh; }
while pgrep -f "^bash $S/tyr.sh trial" >/dev/null || pgrep -f "^bash $S/run-ladder.sh $BOT " >/dev/null; do sleep 5; done
[ ! -e $S/STOP-$BOT ] || { echo "=== stop file"; exit 0; }
grep -q "=== tyranitar trial done" $S/ladder-combo-vishy.log || { echo "=== tyranitar trial ended early: the search has not started"; exit 1; }
[ -f $S/grid.json ] || next 2>&1 | grep -v "^remote"
[ -f $S/grid.json ] || { echo "=== search setup failed"; exit 1; }
while :; do
  [ ! -e $S/STOP-$BOT ] || { echo "=== stop file"; exit 0; }
  while [ -e $S/PAUSE-$BOT ]; do sleep 30; done
  node $S/combos-json.js $S/grid.json $S/games $MEM > $S/combos-grid.json || { sleep 30; continue; }
  n=$(node -e 'console.log(JSON.parse(require("fs").readFileSync(process.argv[1])).reduce((a,c)=>a+c.left,0))' $S/combos-grid.json)
  if [ "$n" -le 0 ]; then r=$(next 2>&1); echo "=== search: $(echo "$r" | grep "^round\|^done" || echo "next round failed: $r")"; echo "$r" | grep -q "^done" && break; echo "$r" | grep -q "^round" || exit 1; continue; fi
  echo "=== search: $n games left in this round at $(date -u +%H:%M:%S)"
  t0=$(date +%s)
  VERSION=1.5 COMBOS_FILE=$S/combos-grid.json CONC=$CONC bash $S/run-ladder.sh $BOT $n
  # a lost connection: back quickly, games may be waiting for us; slower when it ended soon after starting
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
echo "=== search done at $(date -u +%H:%M:%S)"
