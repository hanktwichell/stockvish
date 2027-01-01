import sys,math,random
R={}
for k in range(4):
  for l in open(f"{sys.argv[1]}/j{k}.txt"):
    w=l.split(); assert w[-1]==';'; g=int(w[0]); assert g not in R; R[g]=w
assert sorted(R)==list(range(2000)); 
X=[];Z=[];bad=0;tot=[0,0]
for g,w in sorted(R.items()):
  i=w.index('|'); mv=w[6:i]; best,M,a,b,K,c,d=[float(x) for x in w[i+1:i+8]]; best=int(best); seen=int(w[4])
  assert int(w[1])==g%2
  # chosen move really has the most quick wins among those fully played
  q=[(float(m.split(':')[3]),int(m.split(':')[4])) for m in mv]; mx=max(n for _,n in q)
  top=max(x for x,n in q if n==mx)
  if q[best][0]!=top: bad+=1
  if best: assert M==150; tot[0]+=a; tot[1]+=b
  else: assert M==0
  v=(b-a)/M*100*seen/2 if best else 0.; X.append(v)
n=len(X);m=sum(X)/n;s=math.sqrt(sum((x-m)**2 for x in X)/(n-1)/n)
print(n,sum(x!=0 for x in X),f"{m:+.2f} ± {1.96*s:.2f} [{m-1.96*s:+.2f},{m+1.96*s:+.2f}]",'odd picks',bad,'wins ours/other',tot)
r=random.Random(1);B=sorted(sum(r.choices(X,k=n))/n for _ in range(4000));print('boot',B[100],B[3899],'P>=7.2',sum(x>=7.2 for x in B)/4000)
print('biggest',sorted(X)[:3],sorted(X)[-3:]); print('mean swing per turn',100*(tot[1]-tot[0])/(150*sum(int(w[w.index('|')+1])>0 for w in R.values())))
