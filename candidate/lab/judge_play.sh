#!/bin/bash
# judge_play.sh STAGE W CL: lever 2's games for Salamence, with the judges `judge_sal.sh` left in W and `cl` at CL. Development teams, own previews (1 s of searches), open sheets with the back two
# hidden, six worlds, and one second on the clock for every move on both sides: each side gets the depth it reaches in that time, with four games at once on four cores. (No fixed number of steps stands
# for a second: it is 1,350 steps on the first turns and 36,000 near the end.) Resumable (run it again); nothing else may run meanwhile. Stages, in this order:
#   choice             J0 against J0.5, 600 games, seeds 751-754
#   kill J0 or J0.5    that judge against Salamence as it is, 1,800 games, seeds 761-772; one look, over all 900 pairs
set -e; st=$1; W=$2; CL=$3; cd "$(dirname "$0")"
P=sw:w/mg/salamence/nets/salamence.bin:ms=1000:people=ladder:ph=0.6:pe=0:ps=0:cap=0.5:learn=1:pfloor=1:pv=1000:sets=1:back=0:worlds=6
run() { local o=$1; rm -rf "$o/taken"; local p=(); for c in 0 1 2 3; do bash work.sh $c "$CL" 75 0 "$o" "$o/jobs" >> "$o/worker.$c.log" 2>> "$o/turns.$c.err" & p+=($!); done; for x in "${p[@]}"; do wait "$x"; done; }
mkdir -p "$W/$st"; date -u; export STEPS=1      # every whole turn: steps, ms, Pokemon standing, and whether the side has a second network
case $st in
choice) for s in 751 752 753 754; do echo "c$s|$P:val=$W/J0.bin|$P:val=$W/J0.5.bin|own|75|$s"; done > "$W/choice/jobs"
  run "$W/choice"; echo "J0 against J0.5: $(python3 score.py --pool 300 "$W"/choice/c*.txt)" > "$W/choice.result";;
kill) J=$4; [ -s "$W/$J.bin" ] || exit 2; for s in $(seq 761 772); do echo "k$s|$P:val=$W/$J.bin|$P|own|75|$s"; done > "$W/kill/jobs"
  run "$W/kill"; echo "$J against Salamence as it is: $(python3 score.py --pool 900 "$W"/kill/k*.txt)" > "$W/kill.result";;
esac
# what each side reached, without the scores
cat "$W/$st"/turns.*.err | python3 turns.py; if grep -v "^turn " "$W/$st"/turns.*.err | head; then :; fi
grep -h "steps," "$W/$st"/*.out; date -u
