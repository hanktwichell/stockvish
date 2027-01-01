#!/bin/bash
# watch_spare.sh DONE: ends when more than DONE jobs say ALL PLAYED, no job runs or waits any more, or after 88 minutes
c() { cat /root/spare[34].txt 2>/dev/null | grep -c "ALL PLAYED"; }
for i in $(seq 176); do [ $(c) -gt $1 ] && { sleep 15; break; }; pgrep -f "[s]pare.sh" > /dev/null || { echo "NOT RUNNING"; break; }; sleep 30; done
date -u; echo "jobs done: $(c)"; tail -n 8 /root/spare3.txt; echo; tail -n 12 /root/spare4.txt
