#!/bin/bash
# Dragonite v1.9 against Metagross v0.2 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W d19=1d1c9eba4656e7d620798c23b54cafa4b4b3e822 m02=7c52c5f27a45ffd695d1154cf33d42232298de5c (Metagross needs a processor with AMX: lscpu | grep amx_tile).
# Two games at a time, as each keeps two cores busy: one process for every other team of Metagross's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross4.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/d19/engine B=$W/m02/engine A_KEY=dragonite B_KEY=metagross TEAMS=../teams.txt OUT=${OUT:-.}
# Dragonite's closed-ladder settings: the same as v1.8's, as its session asked; its weights for the memory shared by the ladder bots don't fit a match.
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
export ROUNDS=10 SPLIT=2
export A_SPEC="eng:2000:cts:pv=8000:rc=6:rh=$N/human_policy_v14.json:mr=4/0.5/1:mw=0.9/4:w=$N/vnet_v16.json:h=$N/human_policy_v16.json:ad:mem=MEM:pick=max:style=greedy:te=5:path=ENGINE:op:hb:tp=$W/book/book.json:own:rp=$N/reply_v17.json:ag=1"
export B_SPEC="eng:2000:cts:pv=8000:ad:tp=$W/book/book.json:path=$W/metagross.sh"
# Metagross v0.2 keeps no memory of opponents; its settings are the ladder's (from the integrator).
# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3 MG_BOOK=%s\nexec %s "$@"\n' "$W/book/book.json" "$W/m02/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
