#!/bin/bash
# Dragonite v1.9 against Tyranitar v1.10 (c1970a17) in sets of three with open team sheets, as on the best-of-three ladder: every ordered
# pairing of the 15 teams, 3 sets each, all three games of a set always played (2,025 games), in Showdown's simulator, each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d19=<1d1c9eb in full> t110=<c1970a1 in full> t19=<a47ea9f in full>.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-tyranitar11.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d19/engine B=$W/t19/engine A_KEY=dragonite B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Each set both have a new name, so their memories (mw's third number: a game the opponent lost counts for less) are of the set's earlier games only.
# Dragonite's referee puts the natures on the sheets, as the ladder does. TYR_TRUST: what Tyranitar expects of a player, as on the best-of-three ladder
export ROUNDS=9 SETS=3 SPLIT=2 TYR_TRUST=0.3/0.05/0.5/0.95
export A_SPEC="eng:2000:ots:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4/0.35:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:ots:pv=7500:ad:mem=MEM:mw=0.9/4/0.35:own:op:tp=$W/book/book.json:path=$W/t110/tyranitar/ladder/target/release/tyranitar-engine"
# Tyranitar v1.10's program plays through v1.9's harness (t19): only its judge.net is v1.10's own; the harness of its commit has Dragonite v1.9's changes.
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
