#!/bin/bash
# round 8's 40 files -> h4 trained and judged -> only if its result loss is below h3's with the whole range, and the engine reads it as the trainer does: the match
cd /home/user/cache/sin; S=/home/user/vgc-engine/ditto/singles/train/scripts
until [ $(ls sp/g8-*.pr 2>/dev/null | wc -l) -ge 40 ]; do pgrep -f gen8.sh >/dev/null || { sleep 60; [ $(ls sp/g8-*.pr | wc -l) -ge 40 ] || { echo "stopped: gen8 gone early"; exit 1; }; }; sleep 30; done
date -u; bash $S/trh4.sh | tee sp/h4.out; date -u
awk '/h4 less h3 result/{for(i=1;i<=NF;i++) if($i=="result"){r=$(i+1); e=$(i+3); sub(",","",e); ok=(r+e<0)}} END{exit !ok}' sp/h4.out || { echo "stopped: h4 fails the judge"; exit 0; }
c=$(/home/user/venv/bin/python $S/check_big.py sp/h4.pt sp/h4.bin sp/g8-40.bin 10000 32); echo "$c"; [[ $c == "0 bad of 10000"* ]] || { echo "stopped: the engine reads it otherwise"; exit 1; }
cp sp/h4.bin sp/h4.keep.bin; bash $S/mh4.sh; echo "stopped: all done"
