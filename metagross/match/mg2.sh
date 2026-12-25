#!/bin/sh
# The second Metagross of a match (side B, `mg2` in mg.sh): the build MG2_REAL (default: this folder's) with its own settings and network,
# MG2_SET (unset: plain), MG2_NET (unset: MG_NET's) and MG2_BELIEF (unset: none; side B's MG_BELIEF). Use it as MG2_BIN.
if [ -n "${MG2_BELIEF-}" ]; then export MG_BELIEF="$MG2_BELIEF"; else unset MG_BELIEF; fi
MG_SET="${MG2_SET-}" MG_NET="${MG2_NET:-$MG_NET}" exec "${MG2_REAL:-$(dirname "$0")/../target/release/metagross-engine}" "$@"
