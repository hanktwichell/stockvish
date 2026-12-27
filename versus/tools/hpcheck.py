import json,sys,re,collections
n=bad=0; ex=collections.Counter(); g=0
for l in open(sys.argv[1]):
    try: r=json.loads(l)
    except ValueError: continue
    g+=1; act={}; hp={}; stt={}
    for st in r['steps']:
        for e in st['log']:
            f=e.split('|'); m=re.match(r'p([12])([ab]): (.*)',f[2] if len(f)>2 else '')
            if not m: continue
            s=(int(m[1])-1,m[2])
            if f[1]=='switch': act[s]=m[3]
            if f[1]=='-mega':
                for k in list(hp):
                    if k[0]==s[0] and k[1]==act.get(s): hp[s[0],f[3]]=hp.pop(k)
                act[s]=f[3]
            if f[1]=='swap': a,b=(s[0],'a'),(s[0],'b'); act[a],act[b]=act.get(b),act.get(a)
            if f[1]=='faint': hp[s[0],act[s]]=0
            if f[1] in('switch','-damage','-heal'): h=re.match(r'\d+',f[3]); hp[s[0],act[s]]=int(h[0])
        for sd,S in enumerate(st['state']['sides']):
            for sl,a in enumerate(S['active']):
                if a<0: continue
                m=S['mons'][a]; n+=1
                if act.get((sd,'ab'[sl]))!=m[0]: bad+=1; ex['who',m[0],act.get((sd,'ab'[sl]))]+=1
                elif hp[sd,m[0]]!=m[1]: bad+=1; ex['hp',m[0],m[1]-hp[sd,m[0]]]+=1
print(g,'games',n,'checks',bad,'off',ex.most_common(8))
