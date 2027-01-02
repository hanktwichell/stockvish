#!/bin/bash
# Metagross v0.5.1 (8b60c72b8) with the closed-sheet settings its project gave: v0.5's, and open=1 (turn 1 as a returning opponent played it before; needs the client's op)
D=$(cd "$(dirname "$0")" && pwd)
export MG_NET=$D/metagross/nets/q128.bin MG_SET=belief=1:blind=0.3:past=1:own=1:recall=1:open=1 MG_BOOK=$D/engine/data/teams_md.json
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
