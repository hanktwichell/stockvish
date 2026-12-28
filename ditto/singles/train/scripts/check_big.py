import sys; sys.path.insert(0,'/home/user/vgc-engine/ditto/singles/train')
import train as T, big, torch, numpy as np, subprocess
T.P=int(sys.argv[5]); F=sys.argv[3]; N=int(sys.argv[4])
w=torch.load(sys.argv[1]); net=big.Big(w['place'].shape[1],1+max(int(k.split('.')[1]) for k in w if k.startswith('bl.')),4,0.,0,T.P); net.load_state_dict(w); net.eval(); torch.set_num_threads(2)
out=subprocess.run(['./tgt/release/net_check',sys.argv[2],F,str(N)],capture_output=True,text=True)
r=T.Both(np.fromfile(F,T.REC,N),np.fromfile(F[:-3]+'pr',T.EXT,N))[np.arange(N)]
x,k,_,_,_=T.batch(r,np.zeros(N,bool))
with torch.no_grad(): v,q,m=net(*x); v=torch.sigmoid(v).numpy(); p=net.policy(q,m,k).numpy()
bad=[]
for i,l in enumerate(out.stdout.splitlines()):
    y=[float(t) for t in l.split()]; w=p[i].ravel()[r['kind'][i].ravel()!=65535]; e=np.abs(np.array(y[1:])-w).max()
    if abs(y[0]-v[i])>1e-4 or e>1e-3: bad.append((i,round(abs(y[0]-v[i]),4),round(float(e),4)))
print(len(bad),'bad of',N,bad[:20])
for i,_,_ in bad[:0]:
    print(i,r['mon'][i][:, :,:].tolist()); print(r['num'][i][:,0].tolist()); print(r['act'][i].tolist()); print(r['best'][i].tolist(), r['fast'][i].tolist(), r['dmg'][i].tolist())
