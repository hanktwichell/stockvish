#!/usr/bin/env bash
# ditto-move.sh   Waits for StockvishDitto's bot rank, then moves Ditto there from Stockvish Bot: its games end first. (The owner, Dec 25: the account is "for whenever it is ready".)
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; L=$S/ladder-stockvishbot-random.log; end=$(( $(date +%s) + ${1:-7000} ))
until curl -s -m 20 https://pokemonshowdown.com/users/stockvishditto.json | grep -q '"group":"\?10\b'; do [ $(date +%s) -lt $end ] || { echo "no rank yet"; exit 0; }; sleep 300; done
echo "StockvishDitto has the bot rank"; touch $S/STOP-ditto
for _ in $(seq 180); do pgrep -f "^bash $S/ditto.sh" >/dev/null || break; sleep 10; done
pgrep -f "^bash $S/ditto.sh" >/dev/null && { echo "Ditto has not stopped after 30 minutes"; exit 1; }
echo stockvishditto > $S/ditto/account; mv $S/STOP-ditto $S/ditto/STOP-used
(CONC=3 setsid nohup bash $S/ditto.sh >> $L 2>&1 < /dev/null & disown); sleep 60; tail -5 $L | cut -c1-200
