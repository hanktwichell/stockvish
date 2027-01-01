#!/bin/bash
# Salamence a8775b4bb with the preview time patch as Dragonite v1.16s mover: the caller sets SAL_SET
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
