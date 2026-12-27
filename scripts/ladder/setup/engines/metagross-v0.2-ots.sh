#!/bin/bash
# Metagross v0.2 with the settings its project gave for open sheets (best of three)
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" metagross-engine)" "$@"
