# every live game's own report of dead or silent engines, in all logs, from now on (two hours at most)
S=/tmp/claude-0/s/101101452924/scratchpad/ladder; cd $S; declare -A N; for l in ladder-stockvish*.log ladder-combo-vishy.log; do N[$l]=$(wc -l < $l); done; s0=$(date +%s)
while [ $(( $(date +%s) - s0 )) -lt 7000 ]; do for l in "${!N[@]}"; do x=$(tail -n +$(( N[$l] + 1 )) $l | grep -aE 'crashes [1-9]|fallbacks [2-9]|fallbacks [1-9][0-9]' | tail -2); [ -n "$x" ] && { echo "CRASHES $l: $x" | cut -c1-300; exit; }; done; sleep 30; done; echo "watch over, no crashes"
