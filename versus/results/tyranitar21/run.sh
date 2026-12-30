#!/bin/bash
# Dragonite v1.13 against Tyranitar v1.12 (fb5280ef) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d113=<c361431 in full> s14=<a2f1621 in full> t112=<fb5280e in full>.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-tyranitar21.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d113/engine B=$W/t112/engine A_KEY=dragonite B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Dragonite's referee puts the natures on the sheets, as the ladder does. TYR_TRUST: what Tyranitar expects of a player, as on the best-of-three ladder
export ROUNDS=9 SETS=3 SPLIT=2 TYR_TRUST=0.3/0.05/0.5/0.95
# Dragonite v1.13 is Dragonite's team preview and memory with Salamence v1.4's moves (mv=, ms=), so it needs a processor with AMX (lscpu | grep amx_tile).
export A_SPEC="eng:2000:ots:pv=8000:rc=3:pm=0,0,1@$N/salamence_net.bin:lk=0.3/$N/look_v111.bin:mr=4/0.5/1:mw=0.9/4/0.35:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:bk:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1:mv=$W/s14/salamence/target/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5"
export B_SPEC="eng:2000:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$W/book/book.json:path=$W/t112/tyranitar/ladder/target/release/tyranitar-engine"
# Nothing sets TYR_TURN: v1.12 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN TYR_LADDER
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
