#!/bin/bash
# Salamence v1.2 with the settings it was tested with
export SAL_SET=floor=1:pfloor=1:learn=1
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
