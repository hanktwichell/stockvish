#!/bin/bash
# Garchomp test build g3 (candidate/docs/LADDER_HANDOVER.md, cbc8fc22c): the three folders its own engine.sh asks for
export ENGINE=/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-test/g3/salamence/target/release/salamence-engine R8=/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-test/r8.bin REC=${REC-/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-test/rec}
exec /tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-test/kit/candidate/ladder/engine.sh "$@"
