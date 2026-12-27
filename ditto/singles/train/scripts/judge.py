import sys; sys.path.insert(0,'/home/user/vgc-engine/ditto/singles/train')
import train as T, torch, numpy as np, torch.nn.functional as F
torch.set_num_threads(1); S='/home/user/cache/sin/sp/'; res={}
fs=[S+f'g4-{i}' for i in range(1,9)]
def ev(n,P):
    T.P=P; net=T.Net(); net.load_state_dict(torch.load(S+n+'.pt')); net.eval(); L=[];Pn=[];G=[];off=0
    for f in fs:
        a=np.fromfile(f+'.bin',T.REC,16000); r=T.Both(a,np.fromfile(f+'.pr',T.EXT,16000))[np.arange(16000)]
        # games: a new one starts when all twelve Pokemon stand again at turn 1 -> result or count jumps; use blocks by change of z or of set species
        key=np.sort(r['mon'][:,0,:,0],1); 
        for i in range(0,16000,2000):
            b=r[i:i+2000]; x,k,sh,v,z=T.batch(b,np.zeros(2000,bool))
            with torch.no_grad(): p,q,sw=net(*x); l=F.binary_cross_entropy_with_logits(p,z,reduction='none'); lp=F.log_softmax(net.policy(q,sw,k),-1); tot=sh.sum(-1); ok=(tot>0)&((k!=65535).sum(-1)>1); pol=-(sh/tot.clamp(min=1e-6)[...,None]*lp.masked_fill(k==65535,0)).sum(-1)
            L.append(l.numpy()); Pn.append((float(pol[ok].sum()),int(ok.sum())))
    return np.concatenate(L), sum(a for a,_ in Pn)/sum(b for _,b in Pn)
R={n:ev(n,P) for n,P in (('r3',0),('f0',0),('f1',32))}
B=lambda x:x.reshape(-1,40).mean(1)  # blocks of about a game
for n in R: print(n,'result %.4f policy %.4f'%(R[n][0].mean(),R[n][1]))
for a,b in (('r3','f1'),('f0','f1')): d=B(R[a][0]-R[b][0]); print(a,'-',b,'%.4f +- %.4f'%(d.mean(),1.96*d.std()/len(d)**.5*1.4))
