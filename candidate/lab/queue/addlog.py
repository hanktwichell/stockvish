"""addlog.py < text: appends to the log; {NOW} becomes the clock's time (UTC)"""
import sys, datetime
p='/home/user/vgc-engine/candidate/docs/LOG.md'; now=datetime.datetime.now(datetime.timezone.utc).strftime('%H:%M')
open(p,'a').write('\n'+sys.stdin.read().replace('{NOW}',now))
