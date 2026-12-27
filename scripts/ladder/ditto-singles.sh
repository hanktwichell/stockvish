#!/usr/bin/env bash
# ditto-singles.sh   Ditto singles on Showdown's Gen 9 Random Battle ladder, on StockvishDitto beside its random doubles, with no limit (the owner, Dec 27: "yes, keep ditto singles playing with no limit"; before that, 100 games on Dec 26-27).
# Stop: touch $S/STOP-ditto-singles (it finishes its games first). Safe to restart.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; W=$S/ditto/ditto-singles-0.1; BOT=stockvishditto; mkdir -p $S/ditto/singles-games
set -a; . $S/credentials-$BOT.env; set +a
export SHOWDOWN_DIR=$S/ps24 SHOWDOWN_LIVE=1 NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_NO_WARNINGS=1 PILOTS_MODULE=$W/ditto/singles/tools/pilot.cjs
cd $W || exit 1
while :; do
  [ ! -e $S/STOP-ditto-singles ] || { echo "=== stop file"; exit 0; }
  echo "=== Ditto singles at $(date -u +%H:%M:%S)"
  t0=$(date +%s)
  node engine/harness/ladder.js --main --live --search --format gen9randombattle --player pilot:mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000 --ots reject --timer --save-replay \
    --concurrent ${CONC:-2} --games 1000 --logs $S/ditto/singles-games --stop-file $S/STOP-ditto-singles --utm-lock $S/utm-$BOT
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
