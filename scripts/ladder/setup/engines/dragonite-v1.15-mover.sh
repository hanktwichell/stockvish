#!/bin/bash
# Salamence v1.6 with the look and preview time patches as Dragonite v1.15s mover (preview only): the caller sets SAL_SET
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
