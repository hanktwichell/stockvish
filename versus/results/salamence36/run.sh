#!/bin/bash
# Dragonite v1.16 against Salamence v1.8 (1a6589c9) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d116=176bfa5873ad36b7cb98d5c6538432e20885bb7f s17e=a8775b4bbb6901786c6681964bb8af6df2a9ae80+176bfa5873ad36b7cb98d5c6538432e20885bb7f:engine/patches/salamence_v16_preview_time.patch s18=1a6589c9813421bed2e62a8bb2466cf81ac30fce.
# Two games at a time, as each keeps two cores busy: one process for every other team of Salamence's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-salamence36.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d116/engine B=$W/s18/engine A_KEY=dragonite B_KEY=salamence TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Dragonite's referee puts the natures on the sheets, as the ladder does
export ROUNDS=9 SETS=3 SPLIT=2
# Dragonite v1.16 is Dragonite's memory of the set around a mover of its own (s17e; mv=, ms=): Salamence v1.7's program (a8775b4bb, w8=battle) with a time limit for previews. It chooses the team preview too (mb).
# Without AMX, as in all our matches so far, so the scores compare (the ladder's machine has had AMX since December 31, 2026): SAL_NOTILES turns it off for every Salamence program, and pn=35 stops a preview at 35 searches, a little under what that machine usually manages.
export A_SPEC="eng:2000:ots:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4/0.35:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:mb:mv=$W/s17e/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5,w8=battle,pgames=6,pmost=0.9,pvnet=own,pvgrid=1,pn=35,look=$W/d116/engine/$N/look_v114.bin,lshare=0.3"
export B_SPEC="eng:2000:ots:pv=8000:ad:mem=MEM:mw=0.9/4/0.35:own:op:path=$W/s18/salamence/target/release/salamence-engine"
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:w8=battle:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:pn=35:top=wide:t8=1:tw=0.25; unset SAL_NET   # what v1.8 needs: v1.7's with top=wide:t8=1:tw=0.25, which bring in the network salamence/nets/v18-wide.bin
export SAL_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
