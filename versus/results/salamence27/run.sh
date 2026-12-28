#!/bin/bash
# Dragonite v1.14 against Salamence v1.5 (79534031) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d114=57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0 s15d=79534031ba5b90f95b16ff3258eecec47d0f8799+57d75356d5b52dc0c2b64a4deb4ed2cc31f5dcc0:engine/patches/salamence_v15_look.patch s15=<79534031 in full>. Salamence needs a processor with AMX (lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Salamence's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-salamence27.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d114/engine B=$W/s15/engine A_KEY=dragonite B_KEY=salamence TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Dragonite's referee puts the natures on the sheets, as the ladder does
export ROUNDS=9 SETS=3 SPLIT=2
# Dragonite v1.14 is Dragonite's opponent memory around Salamence v1.5 with a patch of its own (s15d; mv=, ms=), which chooses its team preview too (mb).
# So it needs a processor with AMX (lscpu | grep amx_tile).
export A_SPEC="eng:2000:ots:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4/0.35:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:mb:mv=$W/s15d/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5,pgames=6,pmost=0.9,pvnet=own,look=$W/d114/engine/$N/look_v114.bin,lshare=0.3"
export B_SPEC="eng:2000:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$W/s15/salamence/target/release/salamence-engine"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own; unset SAL_NET   # what v1.5 needs (salamence/docs/HANDOFF.md)
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
