#!/bin/bash
# prove.sh DIR: do the tests for the sealed moves notice the fault? Runs them on our build (DIR, from build.sh), then on the same source with v1.6's repair taken out, which must fail them, and puts the source back.
D=$1/salamence; M=$D/src/main.rs; export RUSTFLAGS="-C target-cpu=native" CARGO_TARGET_DIR=$D/target; cd $D || exit 1; t() { cargo test --release --bin salamence-engine the_request_overrules 2>&1 | grep -E '^test |test result|^error'; }
echo "with the repair:"; t; cp $M /tmp/main.rs.kept
python3 - $M <<'P' || exit 1
import sys, re
p = sys.argv[1]; s = open(p).read(); a = s.index("        if mended {\n"); b = s.index("        let b = v[0].1.battle;", a); assert "unseal" in s[a:b]
open(p, 'w').write(s[:a] + "        if mended { for q in &mut v { relock(&mut q.1.battle, me, &opts) } }\n" + s[b:])
P
echo "without it:"; t; cp /tmp/main.rs.kept $M; cargo build --release --bin salamence-engine 2>&1 | tail -1; sha256sum target/release/salamence-engine | cut -c1-16
