#!/usr/bin/env bash
# guard.sh LOG [STOPFILE]   the Garchomp test build stops at any fault (its hand-over page): a stand-in move, a timeout, a crash, a move over 3 s or a preview over 8 s. Only its client writes "slowest move".
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; L=${1:-$S/ladder-stockvishbot.log}; X=${2:-$S/STOP-stockvishbot}
tail -n 0 -F "$L" 2>/dev/null | grep --line-buffered -a 'slowest move' | while read -r l; do
  if [[ $l =~ decided\ ([0-9]+)/([0-9]+),\ fallbacks\ ([0-9]+),\ timeouts\ ([0-9]+),\ crashes\ ([0-9]+),\ slowest\ move\ ([0-9]+)\ ms,\ slowest\ preview\ ([0-9]+) ]]; then b=("${BASH_REMATCH[@]}")
    if [ "${b[1]}" != "${b[2]}" ] || [ $((b[3]+b[4]+b[5])) -gt 0 ] || [ "${b[6]}" -gt 3000 ] || [ "${b[7]}" -gt 8000 ]; then touch "$X"; echo "$(date -u +%T) FAULT, stopping: $l"; fi
  fi; done
