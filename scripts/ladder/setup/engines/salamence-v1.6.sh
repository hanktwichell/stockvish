#!/bin/bash
# Salamence v1.6 with the settings it was tested with
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1
unset SAL_NET
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
