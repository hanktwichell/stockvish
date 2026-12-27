#!/bin/bash
# Metagross v0.2 with the settings its project gave for closed sheets
d=$(cd "$(dirname "$0")" && pwd)
export MG_SET=belief=1:blind=0.3 MG_BOOK=$d/engine/data/teams_md.json
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
