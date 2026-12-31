#!/bin/bash
# Salamence v1.7 candidate (a8775b4bb): v1.6 settings plus w8=battle
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:w8=battle
unset SAL_NET
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
