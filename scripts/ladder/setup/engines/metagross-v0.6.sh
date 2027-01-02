#!/bin/bash
# Metagross v0.6 (5a9042b77): v0.5.1's program and closed-sheet settings with the network trained on 900,000 of its own games
D=$(cd "$(dirname "$0")" && pwd)
export MG_NET=$D/metagross/nets/q900.bin MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:open=1 MG_BOOK=$D/engine/data/teams_md.json
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
