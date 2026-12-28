# the list of current matches into every match.json and page
import json,re,glob
O,C=', open sheets',', closed sheets'
CUR=[('salamence29','Dragonite v1.14.1 against Salamence v1.6'+O),('tyranitar27','Dragonite v1.14.1 against Tyranitar v1.12'+O),('salamence27','Dragonite v1.14 against Salamence v1.5'+O),('tyranitar25','Dragonite v1.14 against Tyranitar v1.12'+O),('tyranitar23','Salamence v1.5 against Tyranitar v1.12'+O),
     ('salamence30','Dragonite v1.14.1 against Salamence v1.6'+C),('tyranitar28','Dragonite v1.14.1 against Tyranitar v1.12'+C),('salamence28','Dragonite v1.14 against Salamence v1.5'+C),('tyranitar26','Dragonite v1.14 against Tyranitar v1.12'+C),('tyranitar24','Salamence v1.5 against Tyranitar v1.12'+C)]
import os
for p in sorted(glob.glob('results/*/match.json')+['results/match.json']):
    n='site' if p=='results/match.json' else p.split('/')[1]; t=open(p).read(); links=[['../elo/','Engine Elo']]+[[f'../{k}/',v] for k,v in CUR if k!=n]
    t=re.sub(r'"links": \[\[.*\]\]',lambda m:'"links": '+json.dumps(links),t); m=json.loads(t); open(p,'w').write(t)
    if dict(CUR).get(n): assert m['title']==dict(CUR)[n],n
    f=n+'/index.html'
    if not os.path.exists(f): print('no page',n); continue
    h=open(f).read(); h,c=re.subn(r'(<p><a href="\.\./\.\./">Stockvish</a></p>).*?(?=<p id="state">)',lambda k:k[1]+''.join(f'<p><a href="{u}">{x}</a></p>' for u,x in links),h,flags=re.S); assert c==1,n
    assert re.search('<title>(.*?)</title>',h)[1]==m['title'],n; open(f,'w').write(h)
