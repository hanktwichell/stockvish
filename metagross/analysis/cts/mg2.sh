#!/bin/sh
# side B of a mirror: the same build with its own settings
MG_SET="$MG2_SET" MG_BELIEF="${MG2_BELIEF:-}" exec "${MG2_EXE:-$(dirname "$0")/../../target/release/metagross-engine}" "$@"
