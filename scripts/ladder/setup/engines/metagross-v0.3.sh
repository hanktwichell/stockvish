#!/bin/bash
# Metagross v0.3 (proposed; not on the ladder without the owner's yes) with the closed-sheet settings its project gave: memory of returning opponents on
D=$(cd "$(dirname "$0")" && pwd)
export MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1 MG_BOOK=$D/engine/data/teams_md.json
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
