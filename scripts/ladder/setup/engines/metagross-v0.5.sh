#!/bin/bash
# Metagross v0.5 (0d18ce284) with the closed-sheet settings its project gave: a new network (nets/q128.bin), and no preview lean (pk)
D=$(cd "$(dirname "$0")" && pwd)
export MG_NET=$D/metagross/nets/q128.bin MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1 MG_BOOK=$D/engine/data/teams_md.json
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
