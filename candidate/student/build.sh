#!/bin/bash
# build.sh TARGET: builds bin/student of the bench (after ../lab/setup.sh) into TARGET.
cd "$(dirname "$0")/../lab" && RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$1 nice cargo build --release --bin student 2>&1 | grep -E "^error|Finished" -A9
