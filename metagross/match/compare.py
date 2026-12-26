# compare.py A_DIR B_DIR: A minus B over the same pairs, in points of score, with a 95% interval
import json,glob,sys,math
def load(d):
    r={}
    for f in glob.glob(d+'/games*.jsonl'):
        for l in open(f):
            g=json.loads(l); w=g['winner']; r[(g['pair'],g['g'])]=(tuple(g['teams']),1 if w=='metagross' else 0 if w else .5)
    return r
a,b=load(sys.argv[1]),load(sys.argv[2]); ks=set(a)&set(b)
assert all(a[k][0]==b[k][0] for k in ks),'teams differ'
ps=[p for p in {k[0] for k in ks} if (p,0) in ks and (p,1) in ks]
d=[sum(a[p,g][1]-b[p,g][1] for g in (0,1))/2 for p in ps]; n=len(d); m=sum(d)/n
s=math.sqrt(sum((x-m)**2 for x in d)/(n-1)/n)
print(f'{n} pairs: A {sum(a[p,g][1] for p in ps for g in (0,1)):g}, B {sum(b[p,g][1] for p in ps for g in (0,1)):g}; A-B {100*m:+.1f} [{100*(m-1.96*s):+.1f}, {100*(m+1.96*s):+.1f}] points')
