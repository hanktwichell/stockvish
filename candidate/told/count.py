"""count.py: refusals for something hidden in all our games on real Showdown that are kept in candidate/results/phase1 (run from the repository's root): games, sides with a refusal, sides with more than one."""
import tarfile,json,glob,re,collections,lzma,os
tot=collections.Counter(); G=collections.Counter(); rep=[]
def row(src,x):
    if 'trouble' not in x: return
    d=src; G[d]+=1
    for s,t in x['trouble'].items():
        if t.get('trapped'):
            tot[d,'sides']+=1; tot[d,'refusals']+=t['trapped']
            if t['trapped']>1: tot[d,'repeat']+=1; rep.append((src,x.get('pair'),x.get('g'),s,t))
for f in sorted(glob.glob('candidate/results/phase1/**/*.txz',recursive=True)):
    if '.rec.' in f: continue
    try:
        with tarfile.open(f) as z:
            for n in z.getnames():
                if '/games.' in n and n.endswith('.jsonl'):
                    for l in z.extractfile(n).read().decode().splitlines(): row(f.split('/')[-2]+':'+os.path.basename(f).split('.')[0],json.loads(l))
    except Exception as e: print('skip',f,str(e)[:60])
for f in sorted(glob.glob('candidate/results/phase1/real/*.jsonl.xz')):
    for l in lzma.open(f,'rt'):
        try: row('real',json.loads(l))
        except Exception: break
for d in G: print(d,G[d],'games;',{k[1]:v for k,v in tot.items() if k[0]==d})
print(sum(G.values()),'games'); print(len(rep),'sides with more than one'); [print(r) for r in rep[:60]]
