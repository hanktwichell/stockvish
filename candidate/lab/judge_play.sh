#!/bin/bash
# judge_play.sh STAGE W CL: lever 2's games for Salamence, with the judges `judge_sal.sh` left in W and `cl` at CL. Development teams, own previews (1 s of searches), open sheets with the back two
# hidden, six worlds. Resumable (run it again); needs all four cores. Stages, in this order:
#   steps              how many search steps one second a move gives with four games at once, with and without a second network: written to W/steps
#   choice             J0 against J0.5, 600 games, seeds 751-754, both with the number for two networks
#   kill J0 or J0.5    that judge against Salamence as it is, 1,800 games, seeds 761-772, each side its own number; one look, over all 900 pairs
set -e; st=$1; W=$2; CL=$3; cd "$(dirname "$0")"
K=people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:pfloor=1:pv=1000:sets=1:back=0:worlds=6; N=w/mg/salamence/nets/salamence.bin
run() { local o=$1; rm -rf "$o/taken"; local p=(); for c in 0 1 2 3; do bash work.sh $c "$CL" 75 0 "$o" "$2" > "$o/worker.$c.log" 2>&1 & p+=($!); done; for x in "${p[@]}"; do wait "$x"; done; }
mkdir -p "$W/$st"
case $st in
steps) for s in 741 742 743 744; do echo "s$s|sw:$N:ms=1000:$K|sw:$N:ms=1000:$K:val=$W/J0.bin|own|10|$s"; done > "$W/steps/jobs"; run "$W/steps" "$W/steps/jobs"
  # the mean over the four, weighted alike; scores are not looked at
  for x in A B; do cat "$W"/steps/s*.out | sed -n "s/^  $x: \([0-9]*\) steps.*/\1/p" | awk '{s+=$1; n++} END {if (n != 4) exit 1; print int(s / n + 0.5)}'; done > "$W/steps.txt"
  echo "steps in a second: $(sed -n 1p "$W/steps.txt") alone, $(sed -n 2p "$W/steps.txt") with a second network"; grep -h "steps," "$W"/steps/s*.out;;
choice) two=$(sed -n 2p "$W/steps.txt"); for s in 751 752 753 754; do echo "c$s|sw:$N:steps=$two:$K:val=$W/J0.bin|sw:$N:steps=$two:$K:val=$W/J0.5.bin|own|75|$s"; done > "$W/choice/jobs"
  run "$W/choice" "$W/choice/jobs"; echo "J0 against J0.5: $(python3 score.py --pool 300 "$W"/choice/c*.txt)";;
kill) J=$4; [ -s "$W/$J.bin" ] || exit 2; one=$(sed -n 1p "$W/steps.txt"); two=$(sed -n 2p "$W/steps.txt")
  for s in $(seq 761 772); do echo "k$s|sw:$N:steps=$two:$K:val=$W/$J.bin|sw:$N:steps=$one:$K|own|75|$s"; done > "$W/kill/jobs"
  run "$W/kill" "$W/kill/jobs"; echo "$J against Salamence as it is: $(python3 score.py --pool 900 "$W"/kill/k*.txt)";;
esac
grep -h "steps," "$W/$st"/*.out | sort | uniq -c | sort -rn | head -30
