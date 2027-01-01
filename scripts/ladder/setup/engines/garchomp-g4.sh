#!/bin/bash
# Garchomp test build 2, g4 (candidate/docs/LADDER_G4.md, 82bcfb8d6): the three folders its own engine.sh asks for
export ENGINE=/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-g4/g4/salamence/target/release/salamence-engine R8=/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-g4/r8.bin REC=${REC-/tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-g4/rec}
exec /tmp/claude-0/s/101101452924/scratchpad/ladder/garchomp-g4/kit/candidate/ladder/engine.sh "$@"
