# judge5.py FILE[,FILE..] NET P [NET P ...] (P: `32b` for a larger network of big.py with pairs 32): losses of networks (name in sp/, width of the pairs) on files of games, each position counted once; differences from the first with 95% ranges over 200 blocks of about seven games
import sys; sys.path.insert(0,'/home/user/vgc-engine/ditto/singles/train')
import train as T, big, torch, numpy as np, torch.nn.functional as F
torch.set_num_threads(4); S='/home/user/cache/sin/sp/'; fs=[S+x for x in sys.argv[1].split(',')]
a=np.concatenate([np.fromfile(f+'.bin',T.REC) for f in fs]); r=T.Both(a,np.concatenate([np.fromfile(f+'.pr',T.EXT) for f in fs]))[np.arange(len(a))]; R={}
for n,P in zip(sys.argv[2::2],sys.argv[3::2]):
    w=torch.load(S+n+'.pt'); T.P=int(P.rstrip('b')); net=big.Big(w['place'].shape[1],1+max(int(k.split('.')[1]) for k in w if k.startswith('bl.')),4,0.,0,T.P) if P[-1]=='b' else T.Net(); net.load_state_dict(w); net.eval(); L=[];Q=[]
    for i in range(0,len(a),4096):
        b=r[i:i+4096]
        with torch.no_grad():
            x,k,sh,v,z=T.batch(b,np.zeros(len(b),bool)); p,q,sw=net(*x); L.append(F.binary_cross_entropy_with_logits(p,z,reduction='none').numpy())
            lp=F.log_softmax(net.policy(q,sw,k),-1); tot=sh.sum(-1); ok=(tot>0)&((k!=65535).sum(-1)>1); pol=-(sh/tot.clamp(min=1e-6)[...,None]*lp.masked_fill(k==65535,0)).sum(-1); Q.append(np.where(ok.numpy(),pol.numpy(),np.nan))
    R[n]=(np.concatenate(L),np.concatenate(Q)); print(f"{n}: result {R[n][0].mean():.4f} policy {np.nanmean(R[n][1]):.4f} result+0.3 policy {R[n][0].mean()+.3*np.nanmean(R[n][1]):.4f}")
B=len(a)//200; h=lambda x:np.array([np.nanmean(x[i*B:(i+1)*B]) for i in range(200)]); f0=sys.argv[2]
for n in sys.argv[4::2]:
    d=[h(R[n][j]-R[f0][j]) for j in (0,1)]; d.append(d[0]+.3*d[1]); print(n,'less',f0,', '.join(f"{w} {x.mean():+.4f} +- {1.96*x.std()/200**.5:.4f}" for w,x in zip(('result','policy','sum'),d)))
