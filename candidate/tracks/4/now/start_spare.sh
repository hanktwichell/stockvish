#!/bin/bash
# start_spare.sh JOB...: spare jobs of switcher2 ("3652 3696" "1740 1784" ...: all that aren't sent yet, in this order), one after the other, detached, for after a restart; then the hourly copies. TRAIL as in save.sh. `start_spare.sh copies` starts only the hourly copies anew.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; [ $# -ge 1 ] || { echo "which jobs?"; exit 1; }
[ "$1" = copies ] || setsid nohup bash -c 'for j in "$@"; do CHUNK=48 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $j /root/spare || break; done' spare "$@" >> /root/spare4.txt 2>&1 < /dev/null &
git fetch -q origin claude/youthful-thompson-ap1qo2; git show 1d5d3fa2d89a848d946aab1a79e577b88e560e07:candidate/tracks/port/hourly.sh > /root/hourly.sh; touch /root/hourly.stop; until flock -n /root/hourly.lock true; do sleep 2; done; rm -f /root/hourly.stop
setsid nohup bash /root/hourly.sh track:4 "/root/spare/spare/switcher2.*.txt" /root/spare3.txt /root/spare4.txt >> /root/hourly.txt 2>&1 < /dev/null &
