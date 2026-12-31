#!/bin/bash
# engine.sh: how g3 starts on the ladder. ENGINE: the program; R8: the battle network; REC: a folder for what the harness tells it, one file a start (../ladder/reads.sh reads them; they stay on this machine).
# The program itself is the unchanged one: a copy of its input is written beside it. If that copy can't be written, it plays on.
export SAL_NOTILES=1 SAL_NET=${R8:?}
export SAL_SET=floor=1:pfloor=1:learn=1:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:habit=ladder:wont=0.5:pgames=6:pmost=0.9:pvnet=own:w8=1
# REC has to be set, so that nobody plays a round without the recording by mistake; empty (REC=) means on purpose without it.
[ -n "${REC?set it to a folder outside the repository, or to nothing for no recording}" ] || exec "${ENGINE:?}" "$@"
[ -d "$REC" ] && [ -w "$REC" ] || echo "engine.sh: NOT RECORDED, no folder to write to: $REC" >&2
exec "${ENGINE:?}" "$@" < <(exec tee -a "$REC/$(date +%s%N).$$.txt" 2> /dev/null)
