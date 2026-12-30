#!/bin/bash
# Dragonite v1.15 against Metagross v0.4 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d115=30ceec1c2c858c2c729b51198ab9971f480eed33 s16e=8b0896f8ad117529aa256e08ba48906280168b40+30ceec1c2c858c2c729b51198ab9971f480eed33:engine/patches/salamence_v16_look.patch+30ceec1c2c858c2c729b51198ab9971f480eed33:engine/patches/salamence_v16_preview_time.patch m04=ef59aac25bc7c9cde8746a5eeb0a266ff4448a85.
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross15.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d115/engine B=$W/m04/engine A_KEY=dragonite B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2
# Dragonite v1.15 has its team preview chosen by Salamence v1.6 with two patches of its own (s16e; mv=, ms=, mo): the look at our ladder games and a time limit. It chooses every battle move itself.
export A_SPEC="eng:2000:cts:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=cautious:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:um:mo:mv=$W/s16e/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5,pgames=6,pmost=0.9,pvnet=own,pvgrid=1,pn=35,look=$W/d115/engine/$N/look_v114.bin,lshare=0.3"
export B_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:bk:own:tp=$W/book/book.json:path=$W/metagross.sh"
# Metagross v0.4 remembers returning opponents with closed sheets (past, own, recall; mem=, bk, own), with the settings of the ladder.
# pk=0.5, new in v0.4: at team preview it expects, for half, what ladder opponents tend to bring (metagross/nets/picks.json, found by itself).
# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:pk=0.5 MG_BOOK=%s\nexec %s "$@"\n' "$W/book/book.json" "$W/m04/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
# Without AMX, as the ladder's machine has none: these turn it off. pn=35 stops a preview of Salamence's program at 35 searches, a little under what that machine usually manages. Metagross's preview has the full 8 s.
export SAL_NOTILES=1 MG_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
