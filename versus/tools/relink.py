# the list of current matches into every match.json and page
import json,re,glob
O,C=', open sheets',', closed sheets'
CUR=[('salamence29','Dragonite v1.14.1 against Salamence v1.6'+O),('tyranitar27','Dragonite v1.14.1 against Tyranitar v1.12'+O),('tyranitar32','Dragonite v1.14.1 against Tyranitar v1.13'+O),('tyranitar30','Salamence v1.6 against Tyranitar v1.13'+O),('metagross9','Dragonite v1.14.1 against Metagross v0.3'+O),('metagross11','Salamence v1.6 against Metagross v0.3'+O),('metagross13','Metagross v0.3 against Tyranitar v1.13'+O),('tyranitar23','Salamence v1.5 against Tyranitar v1.12'+O),
     ('salamence31','Dragonite v1.15 against Salamence v1.6'+C),('tyranitar29','Dragonite v1.15 against Tyranitar v1.12'+C),('tyranitar33','Dragonite v1.15 against Tyranitar v1.13'+C),('tyranitar31','Salamence v1.6 against Tyranitar v1.13'+C),('metagross10','Dragonite v1.15 against Metagross v0.3'+C),('metagross12','Salamence v1.6 against Metagross v0.3'+C),('metagross14','Metagross v0.3 against Tyranitar v1.13'+C),('tyranitar24','Salamence v1.5 against Tyranitar v1.12'+C)]
import os
for p in sorted(glob.glob('results/*/match.json')+['results/match.json']):
    n='site' if p=='results/match.json' else p.split('/')[1]; t=open(p).read(); links=[['../elo/','Engine Elo']]+[[f'../{k}/',v] for k,v in CUR if k!=n]
    t=re.sub(r'"links": \[\[.*\]\]',lambda m:'"links": '+json.dumps(links),t); m=json.loads(t); open(p,'w').write(t)
    if dict(CUR).get(n): assert m['title']==dict(CUR)[n],n
    f=n+'/index.html'
    if not os.path.exists(f): print('no page',n); continue
    h=open(f).read(); h,c=re.subn(r'(<p><a href="\.\./\.\./">Stockvish</a></p>).*?(?=<p id="state">)',lambda k:k[1]+''.join(f'<p><a href="{u}">{x}</a></p>' for u,x in links),h,flags=re.S); assert c==1,n
    assert re.search('<title>(.*?)</title>',h)[1]==m['title'],n; open(f,'w').write(h)
