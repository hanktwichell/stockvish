#!/bin/bash
# Dragonite v1.17 against Metagross v0.6 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d117=9b7b26e77246327a5d2e0a39c9cb89cd0479aa80 s17e=a8775b4bbb6901786c6681964bb8af6df2a9ae80+176bfa5873ad36b7cb98d5c6538432e20885bb7f:engine/patches/salamence_v16_preview_time.patch m06=5a9042b779cb57531cf09c2cba50c1db8cd3869d.
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross31.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d117/engine B=$W/m06/engine A_KEY=dragonite B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2
# Dragonite v1.17 is v1.16 with lshare=0.6 instead of 0.3 (how much its own look counts at team preview): Dragonite's opponent memory around a mover of its own (s17e; mv=, ms=), Salamence v1.7's program (a8775b4bb, w8=battle) with a time limit for previews. It chooses the team preview too (mb).
export A_SPEC="eng:2000:cts:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:um:mb:mv=$W/s17e/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5,w8=battle,pgames=6,pmost=0.9,pvnet=own,pvgrid=1,pn=35,look=$W/d117/engine/$N/look_v114.bin,lshare=0.6"
export B_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:bk:own:op:tp=$W/book/book.json:path=$W/metagross.sh"
# Metagross v0.6 remembers returning opponents with closed sheets (past, own, recall; mem=, bk, own), with the settings of the ladder.
# New in v0.6: the network nets/q900.bin, named in MG_NET (without it an old one plays, silently). As in v0.5.1, open=1 with the player option op: on turn 1 it partly expects what a returning opponent did from the same leads in earlier games.
# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:open=1 MG_BOOK=%s MG_NET=%s\nexec %s "$@"\n' "$W/book/book.json" "$W/m06/metagross/nets/q900.bin" "$W/m06/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
# Without AMX, as in all our matches so far, so the scores compare (the ladder's machine has had AMX since December 31, 2026): these turn it off. pn=35 stops a preview of Salamence's program at 35 searches, a little under what that machine usually manages. Metagross's preview has the full 8 s.
export SAL_NOTILES=1 MG_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
