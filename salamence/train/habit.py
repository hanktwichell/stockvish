# v14.fit.py RAW SPLIT OUT: how ladder opponents pick at team preview, from what the network makes of their options and which species they are
import sys,numpy as np,torch,json
import torch.nn.functional as F
torch.manual_seed(1); torch.set_num_threads(4)
W=1+12+4+270; R=np.fromfile(sys.argv[1],'<f4').reshape(-1,W); part=dict(l.split() for l in open(sys.argv[2])); P=np.array([part[str(int(g))] for g in R[:,0]])
opt=[(a,b,c,d) for a in range(6) for b in range(a+1,6) for c in range(6) for d in range(c+1,6) if len({a,b,c,d})==4]; O=torch.tensor(opt)
sp=torch.tensor(R[:,1:7]).long(); us=torch.tensor(R[:,7:13]).long(); four=torch.tensor(R[:,13:17]).long()
f=torch.tensor(R[:,17:]).view(-1,3,90)
X=torch.stack([torch.log(f[:,0]+1e-3), (f[:,1]-f[:,1].mean(1,keepdim=True))*20, (f[:,2]-f[:,2].mean(1,keepdim=True))*20],2)
# which options fit what was seen: the leads always, the back as far as known
fit=torch.zeros(len(R),90,dtype=torch.bool)
for j,(a,b,c,d) in enumerate(opt):
    lead=((four[:,0]==a)&(four[:,1]==b))|((four[:,0]==b)&(four[:,1]==a)); k=lambda x:(x==-1)|(x==c)|(x==d); fit[:,j]=lead&k(four[:,2])&k(four[:,3])
assert fit.any(1).all(); known=torch.unique(torch.cat([sp[torch.tensor(P=='train')].flatten(),us[torch.tensor(P=='train')].flatten()])); ANY=int(max(sp.max(),us.max()))+1; sp[~torch.isin(sp,known)]=ANY; us[~torch.isin(us,known)]=ANY; N=ANY+1
class M(torch.nn.Module):
    def __init__(s,d,inter=True):
        super().__init__(); s.w=torch.nn.Parameter(torch.tensor([.3,.3,.3])); s.lead=torch.nn.Embedding(N,1); s.back=torch.nn.Embedding(N,1); s.e=torch.nn.Embedding(N,d); s.q=torch.nn.Embedding(N,d); s.t=torch.nn.Embedding(N,2*d); s.o=torch.nn.Embedding(N,2*d); s.m=torch.nn.Embedding(N,2*d); s.inter=inter
        for m in (s.lead,s.back,s.e,s.q,s.t,s.o,s.m): torch.nn.init.normal_(m.weight,0,.05)
    def forward(s,sp,us,X):
        E,Q=s.e(sp),s.q(sp); L,B=s.lead(sp)[...,0],s.back(sp)[...,0]
        if s.inter:  # each of theirs beside our six and its own team, once for leading and once for the back
            c=s.o(us).mean(1)+s.m(sp).mean(1); z=s.t(sp)*c[:,None]; d=z.shape[-1]//2; L=L+4*z[...,:d].sum(-1); B=B+4*z[...,d:].sum(-1)
        a,b,c,d=O.T; return (X*s.w).sum(-1)+L[:,a]+L[:,b]+B[:,c]+B[:,d]+4*(E[:,a]*E[:,b]).sum(-1)+4*(Q[:,c]*Q[:,d]).sum(-1)
def ll(lp,ix): return torch.logsumexp(lp[ix].masked_fill(~fit[ix],-1e9),1)
def score(lp,ix):
    lead=lp.exp()[ix]; L=[[j for j,o in enumerate(opt) if o[:2]==p] for p in sorted({o[:2] for o in opt})]; q=torch.stack([lead[:,l].sum(1) for l in L],1); did=torch.stack([fit[ix][:,l].any(1) for l in L],1)
    return f'{-ll(lp,ix).mean():.3f}, leads {-torch.log((q*did).sum(1)+1e-9).mean():.3f}, first lead guess right {100*(did[torch.arange(len(q)),q.argmax(1)]).float().mean():.0f}%'
I={p:torch.tensor(np.flatnonzero(P==p)) for p in('train','late','new')}
base=torch.log(.4*f[:,0]+.5*torch.softmax(f[:,1]/.05,1)+.1/90)
for p in I: print(p,len(I[p]),'| blind',score(torch.full((len(R),90),-np.log(90.)).float(),I[p]),'| the game',score(torch.log(.9*f[:,0]+.1/90),I[p]),'| v1.3 guess',score(base,I[p]))
best=None
for d,wd,inter in((8,3e-2,False),(8,3e-2,True),(8,1e-1,True),(16,1e-1,True)):
    m=M(d,inter); o=torch.optim.AdamW(m.parameters(),lr=1e-2,weight_decay=wd); tr=I['train']; hist=[]
    for ep in range(16):
        for ix in tr[torch.randperm(len(tr))].split(256):
            sp_=sp[ix].clone(); hide=torch.rand(sp_.shape)<.05; sp_[hide]=ANY  # a species never seen counts as an average one
            lp=torch.log_softmax(m(sp_,us[ix],X[ix]),1); loss=-torch.logsumexp(lp.masked_fill(~fit[ix],-1e9),1).mean(); o.zero_grad(); loss.backward(); o.step()
        for g in o.param_groups: g['lr']*=.85
        with torch.no_grad(): lp=torch.log_softmax(m(sp,us,X),1)
        h=(-ll(lp,I['new']).mean()-ll(lp,I['late']).mean()).item()/2; hist.append(round(h,3))
        if best is None or h<best[0]: best=(h,d,wd,inter,ep,{k:v.clone() for k,v in m.state_dict().items()})
    print(d,wd,inter,'by epoch',hist)
h,d,wd,inter,ep,s=best; m=M(d,inter); m.load_state_dict(s)
with torch.no_grad(): lp=torch.log_softmax(m(sp,us,X),1)
print('best',best[:5],{p:score(lp,I[p]) for p in I}, 'weights',[round(x,2) for x in m.w.tolist()]); torch.save((d,inter,s),sys.argv[3])

# for the engine: numbers by species name; argv[4] lists the names by number
names=open(sys.argv[4]).read().split('\n')
row=lambda i:[round(float(x),4) for t in (s['lead.weight'],s['back.weight'],s['e.weight'],s['q.weight'],s['t.weight'],s['o.weight'],s['m.weight']) for x in (t[i]*(1 if inter or t is not s['t.weight'] else 0))]
json.dump({'d':d,'w':[round(x,4) for x in s['w'].tolist()],'any':row(ANY),'species':{names[i]:row(i) for i in known.tolist()}},open(sys.argv[3]+'.json','w'),separators=(',',':'))
print('species',len(known))
# two games to check the engine's numbers against
for g in (0,1): print('game',int(R[g,0]),[round(x,4) for x in lp[g].exp()[:8].tolist()])
