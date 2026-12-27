import sys   # putin.py REPORT NOTES HEADING OUT
r,n,h,o=sys.argv[1:]; t=open(r).read(); assert t.count(h+'\n')==1; open(o,'w').write(t.replace(h+'\n',open(n).read()+h+'\n'))
g=open('.gitignore').read(); d=o.split('/')[1]; g=g.replace(f'/results/{d}/games*.jsonl',f'/results/{d}/games.logs.jsonl\n/results/{d}/games.replays.jsonl'); open('.gitignore','w').write(g)
