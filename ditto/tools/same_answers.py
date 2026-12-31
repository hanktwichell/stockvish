import json,subprocess,os,sys,concurrent.futures as cf
import glob
P=[json.loads(l[9:]) for f in sorted(glob.glob("/tmp/claude-0/s/722419194243/scratchpad/tee.*.txt")) for l in open(f) if l.startswith("position ")]
P=[p for p in P if p.get("options")][::4][:260]
def run(d):
    e=dict(os.environ,EQ_SEED='11'); p=subprocess.Popen(['nice','-n','5',f'/home/user/cache/wt/{d}/ditto/target/release/ditto'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,env=e)
    o=[]
    for i,s in enumerate(P):
        p.stdin.write('position '+json.dumps(s)+f'\ngo movetime 1000 game g{i}\n'); p.stdin.flush(); a=[]
        while True:
            l=p.stdout.readline()
            if not l: a.append('DEAD'); break
            a.append(l.strip())
            if l.startswith('bestmove'): break
        o.append(a)
    p.kill(); return o
D=["eqA","eqC"]
with cf.ThreadPoolExecutor(3) as x: R=dict(zip(D,x.map(run,D)))
import re
cl=lambda a:[re.sub(r'(time|nps|ms) \S+','',l) for l in a]
print(len(P),'positions; sample',R['eqA'][3])
for d in D[1:]:
    b=sum(R['eqA'][i][-1]!=R[d][i][-1] for i in range(len(P))); t=[i for i in range(len(P)) if cl(R['eqA'][i])!=cl(R[d][i])]
    print(d,'other best move',b,'any difference',len(t),t[:10])
json.dump(R,open('/tmp/claude-0/s/722419194243/scratchpad/eq2.json','w'))
