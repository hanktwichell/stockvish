#!/bin/bash
# build.sh: puts draw.rs into the bench (candidate/lab, set up by its setup.sh) and builds it. The binary: candidate/lab/target/release/t5draw.
set -e; H=$(cd "$(dirname "$0")" && pwd); L=$H/../../lab; cp "$H/draw.rs" "$L/src/bin/t5draw.rs"; cd "$L"; RUSTFLAGS="-C target-cpu=native" cargo build --release --bin t5draw 2>&1 | grep -E "^error|^warning: unused|-->|Finished" || true; rm "$L/src/bin/t5draw.rs"
