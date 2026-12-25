#!/bin/bash
# Dragonite v1.8 against Salamence v1.0 (c25e1e54) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d18=<47d7aeb in full> s1=<c25e1e54 in full>. Salamence needs a processor with AMX (lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Salamence's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-salamence3.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d18/engine B=$W/s1/engine A_KEY=dragonite B_KEY=salamence TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so Dragonite's memory (mw's third number: a game the opponent lost counts for less) is of the set's earlier games only.
# Salamence keeps nothing between games. Dragonite's referee puts the natures on the sheets, as the ladder does; Salamence v1.0 doesn't read them
export ROUNDS=9 SETS=3 SPLIT=2
export A_SPEC="eng:2000:ots:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4/0.35:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:ots:pv=8000:ad:path=$W/s1/salamence/target/release/salamence-engine"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
