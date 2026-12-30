# cmpp.py PT BIN RECORDS P [SHAPE]: writes BIN from PT and holds the engine's figures against the trainer's (network with pairs)
import sys; sys.path.insert(0,'/home/user/vgc-engine/ditto/singles/train')
import train as T, torch, numpy as np, subprocess
T.P=int(sys.argv[4])
if len(sys.argv)>5: T.M,T.H1,T.H2,T.Q,T.PAIR=map(int,sys.argv[5].split(','))
net=T.Net(); net.load_state_dict(torch.load(sys.argv[1])); net.eval(); torch.set_num_threads(1); net.dump(sys.argv[2])
out=subprocess.run(['/home/user/cache/sin/tgt/release/net_check',sys.argv[2],sys.argv[3],'3000'],capture_output=True,text=True); print(out.stderr.strip()[-300:])
r=T.Both(np.fromfile(sys.argv[3],T.REC,3000),np.fromfile(sys.argv[3][:-3]+'pr',T.EXT,3000))[:][0:3000]
if isinstance(r,T.Both): r=r[np.arange(3000)]
x,k,_,_,_=T.batch(r,np.zeros(len(r),bool))
with torch.no_grad(): v,q,m=net(*x); v=torch.sigmoid(v).numpy(); p=net.policy(q,m,k).numpy()
d=[];e=[]
for i,l in enumerate(out.stdout.splitlines()):
    y=[float(t) for t in l.split()]; d.append(abs(y[0]-v[i])); w=p[i].ravel()[r['kind'][i].ravel()!=65535]; e.append(np.abs(np.array(y[1:])-w).max())
print(len(d),'positions, largest difference: value',max(d),'policy',max(e),'at',int(np.argmax(e)))
