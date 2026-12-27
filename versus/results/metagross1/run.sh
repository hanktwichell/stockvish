#!/bin/bash
# Dragonite v1.9 against Metagross v0.2 (7c52c5f2) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d19=<1d1c9eb in full> m02=<7c52c5f2 in full>. Metagross needs a processor with AMX (lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross1.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d19/engine B=$W/m02/engine A_KEY=dragonite B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Dragonite's referee puts the natures on the sheets, as the ladder does
export ROUNDS=9 SETS=3 SPLIT=2
export A_SPEC="eng:2000:ots:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4/0.35:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:ots:pv=8000:ad:path=$W/m02/metagross/target/release/metagross-engine"
# Metagross v0.2 keeps no memory of opponents; its settings are the ladder's (from the integrator).
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
