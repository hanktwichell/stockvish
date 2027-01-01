# the list of current matches into every match.json and page
import json,re,glob
O,C=', open sheets',', closed sheets'
CUR=[('salamence33','Dragonite v1.16 against Salamence v1.7'+O),('tyranitar39','Dragonite v1.16 against Tyranitar v1.14'+O),('tyranitar40','Salamence v1.7 against Tyranitar v1.14'+O),('metagross21','Dragonite v1.16 against Metagross v0.3'+O),('metagross22','Salamence v1.7 against Metagross v0.3'+O),('metagross18','Metagross v0.3 against Tyranitar v1.14'+O),
     ('salamence34','Dragonite v1.17 against Salamence v1.7'+C),('tyranitar42','Dragonite v1.17 against Tyranitar v1.14'+C),('tyranitar41','Salamence v1.7 against Tyranitar v1.14'+C),('metagross28','Dragonite v1.17 against Metagross v0.5.1'+C),('metagross29','Salamence v1.7 against Metagross v0.5.1'+C),('metagross30','Metagross v0.5.1 against Tyranitar v1.14'+C)]
import os
for p in sorted(glob.glob('results/*/match.json')+['results/match.json']):
    n='site' if p=='results/match.json' else p.split('/')[1]; t=open(p).read(); links=[['../elo/','Engine Elo']]+[[f'../{k}/',v] for k,v in CUR if k!=n]
    t=re.sub(r'"links": \[\[.*\]\]',lambda m:'"links": '+json.dumps(links),t); m=json.loads(t); open(p,'w').write(t)
    if dict(CUR).get(n): assert m['title']==dict(CUR)[n],n
    f=n+'/index.html'
    if not os.path.exists(f): print('no page',n); continue
    h=open(f).read(); h,c=re.subn(r'(<p><a href="\.\./\.\./">Stockvish</a></p>).*?(?=<p id="state">)',lambda k:k[1]+''.join(f'<p><a href="{u}">{x}</a></p>' for u,x in links),h,flags=re.S); assert c==1,n
    assert re.search('<title>(.*?)</title>',h)[1]==m['title'],n; open(f,'w').write(h)
