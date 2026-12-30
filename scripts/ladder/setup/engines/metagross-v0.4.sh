#!/bin/bash
# Metagross v0.4 (ef59aac25) with the closed-sheet settings its project gave: v0.3's, and pk=0.5: previews expect what ladder opponents tend to lead and bring
D=$(cd "$(dirname "$0")" && pwd)
export MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:pk=0.5 MG_BOOK=$D/engine/data/teams_md.json
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
