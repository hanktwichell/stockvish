#!/bin/bash
# What panel/src/searchx.rs adds to metagross/src/search.rs (it must be the tree's shape and nothing else).
cd "$(dirname "$0")/.." && diff <(sed 's/metagross::/crate::/g' src/searchx.rs) ../src/search.rs
