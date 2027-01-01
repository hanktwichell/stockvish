#!/bin/bash
# tryall.wait.sh: waits for "ALL TRIED", the end of tryall.sh or 115 minutes; shows tryall.txt only (no score in it) and the free disk
end=$(( $(date +%s) + 6900 )); L=/root/final/tryall.txt; Q='^bash /root/final.wt/candidate/final/tryall.sh'
while [ $(date +%s) -lt $end ] && pgrep -f "$Q" > /dev/null && ! grep -q "ALL TRIED" $L 2>/dev/null; do sleep 15; done
date -u; pgrep -f "$Q" > /dev/null && echo "tryall runs" || echo "tryall ended"; cat $L; df -h /root | tail -1
