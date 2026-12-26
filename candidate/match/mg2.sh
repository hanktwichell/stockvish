#!/bin/sh
# Metagross with its own settings, for a match against itself (player m02b in base.sh): MG2_SET instead of MG_SET
MG_SET="${MG2_SET-}" exec "${MG2_REAL:?}" "$@"
