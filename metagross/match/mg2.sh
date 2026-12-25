#!/bin/sh
# The second Metagross of a match (side B, `mg2` in mg.sh): the build MG2_REAL (default: this folder's) with its own settings and network,
# MG2_SET (unset: plain) and MG2_NET (unset: MG_NET's). Use it as MG2_BIN.
MG_SET="${MG2_SET-}" MG_NET="${MG2_NET:-$MG_NET}" exec "${MG2_REAL:-$(dirname "$0")/../target/release/metagross-engine}" "$@"
