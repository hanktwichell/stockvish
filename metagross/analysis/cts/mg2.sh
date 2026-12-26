#!/bin/sh
# side B of a mirror: the same build with its own settings
MG_SET="$MG2_SET" MG_BELIEF="${MG2_BELIEF:-}" exec /home/user/stockvish/metagross/target/release/metagross-engine "$@"
