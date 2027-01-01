#!/usr/bin/env bash
# start-all.sh   after a container restart: starts everything that should be playing or saving, unless it runs already. First check that every engine works on this processor (quick.py in the scratchpad).
# Idle on purpose since Dec 31: Stockvishy (vishy.sh), until the owner chooses what it plays. Stockvish Bot plays the Garchomp test build, with guard.sh, which stops it at any fault.
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; SP=$(dirname $S)
go() { local log=$1 c=$2; shift 2; pgrep -f "^bash $*" >/dev/null && { echo "runs already: $*"; return; }; CONC=$c setsid nohup bash "$@" >> $log 2>&1 < /dev/null & }
go $S/sync-main.log '' $S/sync-main.sh loop; go $S/fix-mem.log '' $S/fix-mem-loop.sh; go $S/shared-mem.log '' $S/shared-mem-loop.sh
for b in stockvishdragonite stockvishtyranitar stockvishsalamence stockvishmetagross; do go $S/ladder-$b.log '' $S/ace.sh $b; go $S/ladder-$b-bo3.log 1 $S/bo3.sh $b; done
go $S/garchomp-guard.log '' $S/garchomp-test/guard.sh; go $S/ladder-stockvishbot.log 3 $S/ace.sh stockvishbot
go $S/ladder-stockvishbot-random.log 3 $S/ditto.sh; go $S/ladder-stockvishditto-singles.log 2 $S/ditto-singles.sh
go /dev/null '' $SP/lowchrome2.sh; go /dev/null '' $SP/sampler2.sh; sleep 1; echo "running: $(pgrep -fc "^bash $S/")"
