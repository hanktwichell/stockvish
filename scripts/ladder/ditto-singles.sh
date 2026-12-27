#!/usr/bin/env bash
# ditto-singles.sh   Ditto singles on Showdown's Gen 9 Random Battle ladder, on StockvishDitto beside its random doubles: 100 games and no more (the owner, Dec 26: "yes, merge it and play the 100 ladder games").
# Counts every battle that was started, from this script's log, so a restart never goes past 100. Stop: touch $S/STOP-ditto-singles (it finishes its games first).
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; W=$S/ditto/ditto-singles-0.1; L=$S/ladder-stockvishditto-singles.log; BOT=stockvishditto; MAX=100; mkdir -p $S/ditto/singles-games
set -a; . $S/credentials-$BOT.env; set +a
export SHOWDOWN_DIR=$S/ps24 SHOWDOWN_LIVE=1 NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_NO_WARNINGS=1 PILOTS_MODULE=$W/ditto/singles/tools/pilot.cjs
cd $W || exit 1
while :; do
  [ ! -e $S/STOP-ditto-singles ] || { echo "=== stop file"; exit 0; }
  n=$(( MAX - $(grep -aoE '^\[battle-gen9randombattle-[^]]+\] p[12] vs ' $L | sort -u | wc -l) ))
  [ $n -gt 0 ] || { echo "=== all $MAX games played"; exit 0; }
  echo "=== Ditto singles: $n games left, at $(date -u +%H:%M:%S)"
  t0=$(date +%s)
  node engine/harness/ladder.js --main --live --search --format gen9randombattle --player pilot:mcts:steer=0.25:even=1:net=ditto/singles/data/net.bin:ms=2000 --ots reject --timer --save-replay \
    --concurrent ${CONC:-2} --games $n --logs $S/ditto/singles-games --stop-file $S/STOP-ditto-singles --utm-lock $S/utm-$BOT
  sleep $(( $(date +%s) - t0 > 300 ? 4 : 20 ))
done
