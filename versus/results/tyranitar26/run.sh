#!/bin/bash
# Dragonite v1.14 against Tyranitar v1.12 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d114=57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0 s15d=79534031ba5b90f95b16ff3258eecec47d0f8799+57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0:engine/patches/salamence_v15_look.patch t112=fb5280ef8c84b9f03cd882c9067837fdb8edb90e.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-tyranitar26.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d114/engine B=$W/t112/engine A_KEY=dragonite B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Dragonite's settings are those its session sent for matches (no book of openings, memories that start empty). Tyranitar's closed-ladder settings; TYR_TRUST is what it expects of a player it doesn't know (tyranitar/docs/PLAYER.md).
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2 TYR_TRUST=0.65/0.05/0.2/0.95
# Dragonite v1.14 is Dragonite's opponent memory around Salamence v1.5 with a patch of its own (s15d; mv=, ms=), which chooses its team preview too (mb).
# So it needs a processor with AMX (lscpu | grep amx_tile).
export A_SPEC="eng:2000:cts:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:um:mb:mv=$W/s15d/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5,pgames=6,pmost=0.9,pvnet=own,look=$W/d114/engine/$N/look_v114.bin,lshare=0.3"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/t112/tyranitar/ladder/target/release/tyranitar-engine"
# Nothing sets TYR_TURN: v1.12 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN TYR_LADDER
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
