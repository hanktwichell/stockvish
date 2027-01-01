# spwatch.sh DONE: ends when more than DONE jobs say ALL PLAYED, the loop is gone, or after 88 minutes
for i in $(seq 88); do [ $(grep -c "ALL PLAYED" /root/spare3.txt) -gt $1 ] && { sleep 15; break; }; pgrep -f "port/[s]pare.sh" > /dev/null || { echo "NOT RUNNING"; break; }; sleep 60; done
date -u; tail -n 20 /root/spare3.txt; exit 0
