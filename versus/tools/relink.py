# the list of current matches into every match.json and page
import json,re,glob
O,C=', open sheets',', closed sheets'
CUR=[('tyranitar17','Dragonite v1.12 against Tyranitar v1.12'+O),('tyranitar18','Salamence v1.4 against Tyranitar v1.12'+O),('salamence23','Dragonite v1.12 against Salamence v1.4'+O),
     ('tyranitar19','Dragonite v1.12 against Tyranitar v1.12'+C),('tyranitar20','Salamence v1.4 against Tyranitar v1.12'+C),('salamence24','Dragonite v1.12 against Salamence v1.4'+C),
     ('metagross2','Salamence v1.4 against Metagross v0.2'+O),('metagross5','Salamence v1.4 against Metagross v0.2'+C)]
CUR+=[('tyranitar16','Salamence v1.4 against Tyranitar v1.11'+C)]   # TEMP16
CUR+=[('metagross7','Metagross v0.2 against Tyranitar v1.11'+O),('metagross8','Metagross v0.2 against Tyranitar v1.11'+C)]   # TEMP78: until finished
import os
for p in sorted(glob.glob('results/*/match.json')+['results/match.json']):
    n='site' if p=='results/match.json' else p.split('/')[1]; t=open(p).read(); links=[['../elo/','Engine Elo']]+[[f'../{k}/',v] for k,v in CUR if k!=n]
    t=re.sub(r'"links": \[\[.*\]\]',lambda m:'"links": '+json.dumps(links),t); m=json.loads(t); open(p,'w').write(t)
    if dict(CUR).get(n): assert m['title']==dict(CUR)[n],n
    f=n+'/index.html'
    if not os.path.exists(f): print('no page',n); continue
    h=open(f).read(); h,c=re.subn(r'(<p><a href="\.\./\.\./">Stockvish</a></p>).*?(?=<p id="state">)',lambda k:k[1]+''.join(f'<p><a href="{u}">{x}</a></p>' for u,x in links),h,flags=re.S); assert c==1,n
    assert re.search('<title>(.*?)</title>',h)[1]==m['title'],n; open(f,'w').write(h)
