#!/usr/bin/env bash
# ditto.sh          Stockvish Ditto on Showdown's random doubles ladder, on Stockvish Bot (the owner, Dec 24: "yes, put randbats on stockvish bot. different engine."). Since Dec 25 it has an account of its own, StockvishDitto ($S/ditto/account), used once that has the bot rank.
# The version that plays: $S/ditto/current.json ({version, client (the folder its client runs in), spec}). Showdown deals the teams, so there is no team or style to pick.
# Stop: touch $S/STOP-ditto (it finishes its games first). Safe to restart; a new version takes over at the next restart.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; C=$S/ditto/current.json; BOT=$(cat $S/ditto/account 2>/dev/null || echo stockvishbot); mkdir -p $S/ditto/games
[ -f $C ] || { echo "=== no version to play ($C)"; exit 1; }
set -a; . $S/credentials-$BOT.env; set +a
export SHOWDOWN_DIR=$S/ps24 SHOWDOWN_LIVE=1 NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_NO_WARNINGS=1
while :; do
  [ ! -e $S/STOP-ditto ] || { echo "=== stop file"; exit 0; }
  while [ -e $S/PAUSE-ditto ]; do sleep 30; done
  cd "$(node -p "JSON.parse(require('fs').readFileSync('$C')).client")" || exit 1
  echo "=== Ditto v$(node -p "JSON.parse(require('fs').readFileSync('$C')).version") at $(date -u +%H:%M:%S)"
  t0=$(date +%s)
  node harness/ladder.js --main --live --search --format gen9championsrandomdoublesbattle --player "$(node -p "JSON.parse(require('fs').readFileSync('$C')).spec")" --think 1000-3000 --fast-obvious --ots reject --timer --save-replay \
    --concurrent ${CONC:-4} --games ${GAMES:-1000} --logs $S/ditto/games --stop-file $S/STOP-ditto --turn-file $S/ditto/search-turn --turn-ms 45000 --utm-lock $S/utm-$BOT
  [ -z "$ONCE" ] || exit 0
  # a lost connection: back quickly, games may be waiting for us; slower when it ended soon after starting
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
