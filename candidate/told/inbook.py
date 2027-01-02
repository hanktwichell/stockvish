# inbook.py BOOK.json IMP.txt: in how many of seal.js's first 90 games does our book of teams already hold the sealing Pokemon's very set? (90 of 90: why the test of Jan 2, 11:22, showed nothing)
import json,re,collections,sys
B=json.load(open(sys.argv[1])); s=open(sys.argv[2]).read(); T=[x for x in re.split(r'(?m)^(?==== )',s) if x.strip()]; norm=lambda x: re.sub(r'[^a-z0-9]','',x.lower())
def team(t):
    o=[]
    for b in re.split(r'\n\s*\n',t.split('\n',1)[1].strip()):
        l=b.strip().split('\n'); n=l[0].split(' @ ')[0].strip(); n=re.sub(r' \([MF]\)$','',n); o.append((norm(n),sorted(norm(x[2:]) for x in l if x.startswith('- '))))
    return o
by=collections.defaultdict(list)
for t in B['teams']: by[tuple(sorted(B['pokemon'][B['sets'][i][0]] for i in t[:6]))].append(t)
use=[t for t in map(team,T) if any('imprison' in m and ('protect' in m or 'trickroom' in m) for n,m in t)]; six=exact=0; n=set(); miss=0
for g in range(90):
    t=use[(g*5)%len(use)]; u=next(x for x in t if 'imprison' in x[1]); L=by.get(tuple(sorted(a for a,_ in t)),[]); sets=[tuple(sorted(B['moves'][k] for k in B['sets'][i][4:8])) for q in L for i in q[:6] if B['pokemon'][B['sets'][i][0]]==u[0]]
    six+=bool(L); exact+=tuple(u[1]) in sets; n.add(tuple(a for a,_ in t))
print(len(use),'teams;',len(n),'in 90 games; six in the book',six,'of 90; that very set of the sealing Pokemon among them',exact,'of 90')
