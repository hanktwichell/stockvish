import sys,collections
R={}
for p in sys.argv[1:]:
  for l in open(p):
    f=l.split();k=(int(f[0]),int(f[1]));assert k not in R;R[k]=(float(f[2]),f[4])
print(len(R),len({k[0] for k in R}))
def ci(v,z=1.96):
  n=len(v);m=sum(v)/n;return round(100*m,2),round(100*z*(sum((a-m)**2 for a in v)/(n-1)/n)**.5,2),n
P=[((R[r,g][0]+R[r,g+1][0])/2,R[r,g][1]) for r in range(10) for g in range(0,100,2)]
print(ci([a for a,_ in P]),*[(m,ci([a for a,b in P if b==m])) for m in 'oc'])
print([round(sum(R[r,g][0] for g in range(100))) for r in range(10)])
