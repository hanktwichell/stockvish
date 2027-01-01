#!/bin/bash
# Salamence v1.4 as Dragonite v1.13s mover: the caller sets SAL_SET
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
