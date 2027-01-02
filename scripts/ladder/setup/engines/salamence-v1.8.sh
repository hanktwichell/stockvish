#!/bin/bash
# Salamence v1.8 candidate (1a6589c98): v1.7 settings plus top=wide:t8=1:tw=0.25
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:pvgrid=1:w8=battle:top=wide:t8=1:tw=0.25
unset SAL_NET
D=$(cd "$(dirname "$0")" && pwd)
exec "$(/tmp/claude-0/s/101101452924/scratchpad/ladder/pick-engine.sh "$D" salamence-engine)" "$@"
