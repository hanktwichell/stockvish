#!/bin/bash
# Dragonite v1.8 against Tyranitar v1.9 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d18=47d7aeb9d6e9f3bd6d0701ad46b700f07f3ea6a4 t19=a47ea9f045a007ec1902784da81d9dc81350bfe3.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-tyranitar10.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d18/engine B=$W/t19/engine A_KEY=dragonite B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Dragonite's closed-ladder settings, the same as v1.7's: with hidden teams v1.8 is meant to play like it. Tyranitar's closed-ladder settings; TYR_TRUST is what it expects of a player it doesn't know (tyranitar/docs/PLAYER.md).
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2 TYR_TRUST=0.65/0.05/0.2/0.95
export A_SPEC="eng:2000:cts:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/t19/tyranitar/ladder/target/release/tyranitar-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
