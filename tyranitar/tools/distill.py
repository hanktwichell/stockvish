#!/usr/bin/env python3
"""One value network learns the average judgement of several, and the games' results:
distill.py OUT.net HELD.pos --teach A.net,B.net,... --init X.net [--lr 0.0007] [--epochs 3] [--cache DIR] FILE:ALPHA:REPEAT ...

Files are `strong`'s or train.py's. ALPHA: the share of the teachers in the target, the rest being the result; REPEAT: how often an epoch
sees the file. HELD: positions to test on. A running average of the weights is what is written. What the teachers say is kept in DIR.
The sizes of the networks are told from the files'. OUT has the size of X. THREADS and BLANK in the environment as in train.py."""
import sys,os,time,numpy as np,torch,torch.nn.functional as F
a=sys.argv[1:]; HERE=os.path.dirname(os.path.abspath(__file__))
def opt(k,d):
    if k in a: i=a.index(k); v=type(d)(a[i+1]); del a[i:i+2]; return v
    return d
teach=opt('--teach','').split(','); init=opt('--init',''); lr=opt('--lr',.0007); epochs=opt('--epochs',3); cache=opt('--cache','.'); bs=4096; out,heldf=a[:2]; spec=[x.split(':') for x in a[2:]]; TH=int(os.environ.get('THREADS',4))
def world(sizes):
    os.environ['SIZES']=sizes; src=open(HERE+'/train.py').read().split('net = Small() if small')[0]; sys.argv=['x','out',spec[0][0],'--held','0.0','--blank',os.environ.get('BLANK','0.1')]; g={'__file__':HERE+'/train.py'}; exec(src,g); return g
SZ={800512:'96,32,64,128,32',1845248:'192,64,128,192,32',85696:'96,32,64,128,32'}; W={}
def size_of(f): return os.environ.get('Z_'+os.path.basename(f).split('.')[0],'') or SZ[os.path.getsize(f)]
def netof(f):
    z=size_of(f); g=W.setdefault(z,None) or W.__setitem__(z,world(z)) or W[z]; return g,g['load'](g['Small']() if os.path.getsize(f)==85696 else g['Net'](),f)
torch.set_num_threads(TH); g0,student=netof(init); R=g0['R']; student.train()
def judged(pos,net):
    t=cache+'/'+os.path.basename(net)+'@'+os.path.basename(pos)+'.f16'; n=os.path.getsize(pos)//2//R
    if os.path.exists(t) and os.path.getsize(t)==2*n and os.path.getmtime(t)>os.path.getmtime(net): return np.fromfile(t,np.float16).astype(np.float32)
    g,m=netof(net); m.eval(); X=np.memmap(pos,np.int16,'r').reshape(-1,R)
    with torch.no_grad(): o=torch.cat([m(*g['batch'](np.array(X[i:i+8192]))[0]) for i in range(0,n,8192)]).numpy()
    o.astype(np.float16).tofile(t); return o
X=[np.memmap(s[0],np.int16,'r').reshape(-1,R) for s in spec]; t0=time.time(); T=[]
for s in spec: T.append(sum(judged(s[0],k) for k in teach)/len(teach) if teach!=[''] else np.zeros(os.path.getsize(s[0])//2//R,np.float32))
print('teachers read',round(time.time()-t0),'s',flush=True)
H=np.array(np.memmap(heldf,np.int16,'r').reshape(-1,R)); n=[len(x) for x in X]; ix=np.concatenate([np.stack([np.full(len(x)*int(s[2]),i,np.int32),np.tile(np.arange(len(x),dtype=np.int32),int(s[2]))]) for i,(x,s) in enumerate(zip(X,spec))],1).T; al=np.array([float(s[1]) for s in spec],np.float32)
def test(m):
    m.eval()
    with torch.no_grad():
        o,y=[],[]
        for i in range(0,len(H),8192): x,r,_=g0['batch'](H[i:i+8192]); o.append(m(*x)); y.append(r)
        o,y=torch.cat(o),torch.cat(y); l=[F.binary_cross_entropy_with_logits(o*k,y).item() for k in np.arange(.7,1.3,.05)]; z=F.binary_cross_entropy_with_logits(o,y).item()
    m.train(); return '%.4f, scaled by %.2f %.4f'%(z,.7+.05*int(np.argmin(l)),min(l))
import copy; ema=copy.deepcopy(student); steps=epochs*(len(ix)//bs); op=torch.optim.AdamW(student.parameters(),lr=lr,weight_decay=1e-4); sch=torch.optim.lr_scheduler.OneCycleLR(op,lr,total_steps=steps+1,pct_start=.1); rng=np.random.default_rng(3)
print(len(ix),'positions,',steps,'steps; before',test(student),flush=True); k=0; t0=time.time()
def save(m,f): np.concatenate([(p.T if g0['turned'](m,p) else p).detach().numpy().reshape(-1) for p in g0['order'](m)]).astype(np.float32).tofile(f)
for e in range(epochs):
    p=rng.permutation(len(ix)); tot=0.
    for b in range(len(ix)//bs):
        j=ix[p[b*bs:b*bs+bs]]; j=j[np.lexsort((j[:,1],j[:,0]))]; z=[];t=[]
        for i in np.unique(j[:,0]): q=j[j[:,0]==i,1]; z.append(X[i][q]); t.append(T[i][q])
        x,y,_=g0['batch'](np.concatenate(z)); w=torch.from_numpy(al[j[:,0]]); y=(1-w)*y+w*torch.sigmoid(torch.from_numpy(np.concatenate(t)))
        loss=F.binary_cross_entropy_with_logits(student(*x),y); op.zero_grad(); loss.backward(); op.step(); sch.step(); tot+=loss.item(); k+=1; d=min(.999,k/(k+10.))
        if k%4==0:
            with torch.no_grad():
                for u,v in zip(ema.parameters(),student.parameters()): u.lerp_(v,1-d**4)
        if k in (50,500): print(' ',k,'steps',round(time.time()-t0),'s of',round((time.time()-t0)/k*steps),flush=True)
    save(ema,out); print('epoch %d: train %.4f, held out now %s; averaged %s; %d s'%(e+1,tot/(len(ix)//bs),test(student),test(ema),time.time()-t0),flush=True)
