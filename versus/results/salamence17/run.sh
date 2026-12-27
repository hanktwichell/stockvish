#!/bin/bash
# Dragonite v1.9 against Salamence v1.2 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d19=1d1c9eba4656e7d620798c23b54cafa4b4b3e822 s12=975289046a0cd40dec4df01e518f55f2ff977da2 (Salamence needs a processor with AMX: lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Salamence's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-salamence17.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d19/engine B=$W/s12/engine A_KEY=dragonite B_KEY=salamence TEAMS=../teams.txt OUT=${OUT:-.}
# Dragonite's closed-ladder settings: the same as v1.8's, as its session asked; its weights for the memory shared by the ladder bots don't fit a match. Salamence's settings are those of its salamence/docs/HANDOFF.md, with its new memory of the opponent.
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2
export A_SPEC="eng:2000:cts:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:mw=0.9/4:own:op:bk:tp=$W/book/book.json:path=$W/s12/salamence/target/release/salamence-engine"
export SAL_SET=floor=1:pfloor=1:learn=1   # what v1.2 needs (salamence/docs/HANDOFF.md)
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
