#!/bin/bash
# pick-engine.sh DIR NAME: prints the build of an engine this processor can run. The container may move to a machine with another processor (Dec 27: Salamence and Metagross, built for the old one, died at every move).
# DIR/bin/CPU/NAME, CPU being a hash of the processor's features; for a new processor each build is tried, the portable one last, and the first that starts is kept under its hash.
H=$(grep -m1 ^flags /proc/cpuinfo | md5sum | cut -c1-8); p=$1/bin/$H/$2
[ -x "$p" ] && { echo "$p"; exit; }
for b in $(ls -d "$1"/bin/*/ | grep -v portable) "$1/bin/portable/"; do
  [ -x "$b$2" ] || continue
  if printf '{}\n' | timeout 8 "$b$2" >/dev/null 2>&1; then mkdir -p "$1/bin/$H"; ln -sfn "$(readlink -f "$b$2")" "$1/bin/$H/$2"; echo "$b$2"; exit; fi
done
echo "$p"
