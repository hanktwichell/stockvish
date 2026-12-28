# ratio.py MS N: lines, depth and answers of f2 and h1 in the same recorded positions (local server games v16), in turn, four pairs at once; N positions a game
import select,json,glob,subprocess,sys,re,threading,statistics as st
ms=int(sys.argv[1]); C='/home/user/cache/sin/'; S='mcts:steer=0.25:even=1:read=1:again=1:net='+C+'sp/%s.bin:ms='+str(ms)
fs=sorted(glob.glob(C+'local/v16/dittok/*.json'))[:4]; R={'f2':[],'h1':[]}; A=[0,0]; D={'f2':[],'h1':[]}; lock=threading.Lock()
def game(f):
    g=json.load(open(f)); raw=g['raw']; P={n:subprocess.Popen([C+'play16',S%n],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,cwd=C) for n in R}
    for p in P.values(): p.stdin.write('>new\n')
    req=None; k=0
    def ask():
        nonlocal req,k
        r=json.loads(req[9:]); 
        if r.get('wait') or r.get('teamPreview'): req=None; return
        out={}
        for n in (('f2','h1') if k%2 else ('h1','f2')):
            p=P[n]; p.stdin.write(req+'\n>go\n>why\n'); p.stdin.flush(); a=p.stdout.readline().strip(); w=p.stderr.readline() if select.select([p.stderr],[],[],.3)[0] else ''; m=re.search(r'(\d+) lines.*depth ([\d.]+)',w); out[n]=(a,m)
        k+=1; req=None
        if all(o[1] for o in out.values()):
            with lock:
                for n in R: R[n].append(int(out[n][1][1])); D[n].append(float(out[n][1][2]))
                A[0]+=1; A[1]+=out['f2'][0]==out['h1'][0]
    buf=[]
    for l in raw:
        if l.startswith('|request|'):
            if len(l)>9 and l[9]=='{':
                req=l; ask()
        else:
            for p in P.values(): p.stdin.write(l+'\n')
        if k>=int(sys.argv[2]): break
    for p in P.values(): p.kill()
T=[threading.Thread(target=game,args=(f,)) for f in fs]; [t.start() for t in T]; [t.join() for t in T]
q=[b/a for a,b in zip(R['f2'],R['h1'])]
if q: print(f"{ms} ms, {len(q)} positions: f2 {st.median(R['f2'])} lines depth {st.median(D['f2'])}, h1 {st.median(R['h1'])} depth {st.median(D['h1'])}; ratio median {st.median(q):.3f} (quarters {[round(x,3) for x in st.quantiles(q)]}), same answer {A[1]}")
else: print('none', A)
