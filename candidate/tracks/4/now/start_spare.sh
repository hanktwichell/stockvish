#!/bin/bash
# start_spare.sh ["4564 4720"]: the spare jobs of switcher2 not sent yet, detached; the same command again after a restart. Then the hourly copies. TRAIL as in save.sh.
cd "$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"; export J=${1:-4564 4720}
setsid nohup bash -c 'CHUNK=32 bash /root/hand/candidate/tracks/port/spare.sh /root/t1/candidate/tracks/port switcher2 $J /root/spare' >> /root/spare3.txt 2>&1 < /dev/null &
git fetch -q origin claude/youthful-thompson-ap1qo2; git show 1d5d3fa2d89a848d946aab1a79e577b88e560e07:candidate/tracks/port/hourly.sh > /root/hourly.sh; rm -f /root/hourly.stop
setsid nohup bash /root/hourly.sh track:4 "/root/spare/spare/switcher2.${J/ /-}.*.txt" /root/spare3.txt >> /root/hourly.txt 2>&1 < /dev/null &
