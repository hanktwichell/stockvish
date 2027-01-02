#!/bin/bash
# coldstart.sh V NET OUT [TREE] [BIN]: one fresh cold start of our program with the harness that has no told.patch, and what follows. Rule and expectation: docs/LOG.md, Jan 2, "one fresh cold start", written before.
# Start 1: on a machine that has just booted and hasn't touched the files since. Start 2: the same again at once. Start 3: after our own files have been dropped from the page cache. Start 4: the same again at once.
# A start is two processes together, as in pairs.sh, closed sheets with the book, one pair each (two games) after the warm-up. Prints previews only; winners stay in OUT, which nobody pushes.
set -u; H=$(cd "$(dirname "$0")/../match" && pwd); D=$(cd "$(dirname "$0")" && pwd); V=${1:?}; NET=${2:?}; OUT=${3:?}; G=${4:-g3}; BIN=${5:-$V/$G/salamence/target/release/salamence-engine}
[ ! -e "$OUT" ] || { echo "$OUT exists"; exit 1; }; mkdir -p "$OUT"; X="$OUT/starts.txt"; say() { echo "$@" | tee -a "$X"; }
BASIC=$(grep -oE '^BASIC=[^;]*' $H/pairs.sh | cut -d= -f2-)
say "$(date -u '+%F %H:%M:%S') UTC, machine up $(cut -d' ' -f1 /proc/uptime) s, booted $(date -u -d @$(awk '/btime/{print $2}' /proc/stat) '+%H:%M:%S'), in the page cache $(awk '/^Cached/{print int($2/1024)}' /proc/meminfo) MB, tree $G"
start() { local o="$OUT/$1" k=cts s; mkdir -p "$o"; s=eng:2000:$k:pv=6800:ad:mem=MEM:mw=0.9/8@0.8:own:op:bk:tp=$V/book/book.json:again=700
  seq 0 1 | env NODE_OPTIONS="-r $D/slowread.js" NEW_NET=$NET OLD_NET=$NET NEW_SET=$BASIC:w8=1 OLD_SET=$BASIC:w8=1 NEW_BIN=$BIN OLD_BIN=$BIN A=$V/$G/engine B=$V/$G/engine A_KEY=new B_KEY=old SHOWDOWN_DIR=$V/sd/pokemon-showdown TEAMS=$V/m02/metagross/teams/dev.txt REF=$V/m02/engine PAIRS=2 BLOCK=50 SEED=cold$1 OUT="$o" \
    A_SPEC=$s:path=$H/new.sh B_SPEC=$s:path=$H/old.sh xargs -P 2 -I{} sh -c "node '$H/pairs.js' {} 2 2>> '$o/err.{}.log'" > "$o/out.txt" 2>&1
  for p in 0 1; do say "start $1 ($2), process $p: $(grep -h '^warm-up' "$o/err.$p.log"); next game's previews $(python3 -c "import json,sys; print(json.loads(open(sys.argv[1]).readline())['slowPv'])" "$o/games.$p.jsonl")"; sed "s/^/   process $p /" <(sed '/^warm-up/,$d' "$o/err.$p.log" | grep '^read:') >> "$X"; done; }
start 1 "nothing read before"; start 2 "the same again"
python3 - "$NET" "$BIN" $V/book $V/$G/engine $V/$G/salamence/nets $V/sd/pokemon-showdown/dist $V/sd/pokemon-showdown/node_modules "$(readlink -f "$(command -v node)")" $H <<'P' | tee -a "$X"
import os, sys
n = b = 0
for r in sys.argv[1:]:
    for f in [r] if os.path.isfile(r) else [os.path.join(d, f) for d, _, F in os.walk(r, followlinks=True) for f in F]:
        try: fd = os.open(f, os.O_RDONLY); os.fsync(fd); os.posix_fadvise(fd, 0, 0, os.POSIX_FADV_DONTNEED); b += os.fstat(fd).st_size; n += 1; os.close(fd)
        except OSError: pass
print(f'dropped from the page cache: {n} files, {b >> 20} MB')
P
start 3 "files dropped from the cache"; start 4 "the same again"
say "sums, taken afterwards: program $(sha256sum "$BIN" | cut -c1-8), network $(sha256sum "$NET" | cut -c1-8), harness $(python3 $H/harness.py "$V/$G/engine" 2>&1 | tr '\n' ' ')"; say DONE
