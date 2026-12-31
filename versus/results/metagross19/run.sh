#!/bin/bash
# Metagross v0.4 against Tyranitar v1.14 with closed team sheets, as on the normal ladder: every ordered pairing of the 15 teams, 10 games each, all of them
# played (2,250 games), with hidden teams in Showdown's simulator and each side playing through its own harness.
# run.sh W, where W was made by ../../setup.sh W m04=ef59aac25bc7c9cde8746a5eeb0a266ff4448a85 t114=fa6ba893b16a32d5bfe69de4699812d5dc7b65bd.
# Two games at a time, as each keeps two cores busy: one process for every other team of Tyranitar's. MINUTES: stop starting games after that long; run it again to go on.
cd "$(dirname "$0")" || exit 1
W=$1; N=data/candidates
exec 9>/tmp/versus-metagross19.lock; flock -n 9 || { echo "already running"; exit 1; }
export SHOWDOWN_DIR=$W/sd/pokemon-showdown A=$W/m04/engine B=$W/t114/engine A_KEY=metagross B_KEY=tyranitar TEAMS=../teams.txt OUT=${OUT:-.}
# Those that remember the opponent do so for the whole match, one memory for each half of the pairings
# TYR_TRUST: what Tyranitar expects of a player it doesn't know (tyranitar/docs/PLAYER.md)
export ROUNDS=10 SPLIT=2 TYR_TRUST=0.65/0.05/0.2/0.95
# Nothing sets TYR_TURN: v1.14 needs it on the ladder only (tyranitar/docs/PLAYER.md).
unset TYR_TURN TYR_LADDER
export A_SPEC="eng:2000:cts:pv=8000:ad:mem=MEM:bk:own:tp=$W/book/book.json:path=$W/metagross.sh"
export B_SPEC="eng:2000:cts:pv=7500:ad:mem=MEM:mw=0.9/4:own:op:tp=$W/book/book.json:path=$W/t114/tyranitar/ladder/target/release/tyranitar-engine"
# Metagross v0.4 remembers returning opponents with closed sheets (past, own, recall; mem=, bk, own), with the settings of the ladder.
# pk=0.5, new in v0.4: at team preview it expects, for half, what ladder opponents tend to bring (metagross/nets/picks.json, found by itself).
# Metagross takes its settings from the environment: a wrapper gives them to its program alone. Its book is the match's, without our 15 teams.
printf '#!/bin/bash\nexport MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:pk=0.5 MG_BOOK=%s\nexec %s "$@"\n' "$W/book/book.json" "$W/m04/metagross/target/release/metagross-engine" > "$W/metagross.sh"; chmod +x "$W/metagross.sh"
# Without AMX, as the ladder's machine has none: these turn it off. Metagross's preview has the full 8 s.
export MG_NOTILES=1
[ -n "$MINUTES" ] && export UNTIL=$(($(date +%s) + MINUTES * 60))
echo ${PARTS:-0 1} | xargs -P 2 -n 1 node ../../ladder/match.js   # PARTS=0 plays only the first half
