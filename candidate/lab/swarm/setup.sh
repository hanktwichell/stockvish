#!/bin/bash
# setup.sh W: makes a fresh 4-core machine ready for self-play and training in the folder W (outside the repository): Salamence's code at a fixed commit, built; PyTorch; the tables; the team pools without locked or development sixes. Run again: skips what is done.
set -e; W=$1; HERE=$(cd "$(dirname "$0")" && pwd); ROOT=$(git -C "$HERE" rev-parse --show-toplevel); SAL=7fe4e8776fb753274929ee53d3e620367cf40dac; mkdir -p $W/pool $W/sp $W/nets $W/logs
grep -q amx_bf16 /proc/cpuinfo && grep -q amx_tile /proc/cpuinfo || { echo "NO AMX: this machine can't take part"; exit 1; }
# a step stopped halfway is started afresh (sal.ok, venv.ok)
[ -e $W/sal.ok ] || { [ -x $W/sal/salamence/target/release/arena ] || { git -C "$ROOT" worktree remove --force $W/sal 2>/dev/null || true; rm -rf $W/sal; git -C "$ROOT" worktree prune; git -C "$ROOT" fetch -q origin claude/determined-brown-qly6k4; git -C "$ROOT" worktree add -q --detach $W/sal $SAL; }; touch $W/sal.ok; }
[ "$(git -C $W/sal rev-parse HEAD)" = $SAL ]
$W/venv/bin/python -c "import torch, numpy" 2>/dev/null || { rm -rf $W/venv; python3 -m venv $W/venv; $W/venv/bin/pip install -q torch==2.16.0 numpy --extra-index-url https://download.pytorch.org/whl/cpu; }
(cd $W/sal/salamence && RUSTFLAGS="-C target-cpu=native" cargo build --release --bins 2>&1 | tail -1); B=$W/sal/salamence/target/release
[ -s $W/tables.json ] || (cd $W/sal/salamence && $B/tables $W/tables.json)
[ -s $W/pool/ok ] || { git -C "$ROOT" fetch -q origin main claude/nice-allen-92zq92; $W/venv/bin/python "$HERE/pool.py" "$ROOT" $W/sal $W/pool && echo ok > $W/pool/ok; }
for n in a64 b64 c64 c128; do cp -n $W/sal/salamence/nets/round10/$n.bin $W/nets/ || true; done
echo "ready; $(nproc) cores, $(free -g | awk '/Mem/{print $2}') GB of memory, $(df -BG --output=avail $W | tail -1) free"; rustc --version
