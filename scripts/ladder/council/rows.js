// rows.js TURNS OUT ASKED...: input for tyranitar's `asked`: every single engine's choice, the vote and the blend, to be judged against the real reply
const fs=require('fs'),[,,TF,OUT,...F]=process.argv,T=fs.readFileSync(TF,'utf8').trim().split('\n'),K=['dragonite','tyranitar','salamence','metagross'],G=[...K,'salamence4x','vote','blend'],out=[];
let same=0,four=0,n=0,dis={};
for(const f of F)for(const l of fs.readFileSync(f,'utf8').trim().split('\n')){let x;try{x=JSON.parse(l)}catch{continue}const a=x.a;if(![...K,'salamence4x'].every(k=>a[k]))continue;n++;
 const c=K.map(k=>a[k].c),cnt={};for(const y of c)cnt[y]=(cnt[y]||0)+1;const top=Math.max(...Object.values(cnt));if(top===4)same++;
 const vote=cnt[a.salamence.c]===top?a.salamence.c:K.map(k=>a[k].c).find(y=>cnt[y]===top);   // a tie goes to Salamence's side if it is in it
 const mix={};for(const k of K){const p=a[k].p&&a[k].p.length?a[k].p:[{choice:a[k].c,p:1}],t=p.reduce((s,y)=>s+y.p,0);for(const y of p)mix[y.choice]=(mix[y.choice]||0)+y.p/t}
 const blend=Object.entries(mix).sort((p,q)=>q[1]-p[1])[0][0],v=JSON.parse(T[x.i]);
 for(const k of [...K,'salamence4x','blend'])if((k==='blend'?blend:a[k].c)!==vote)dis[k]=(dis[k]||0)+1;
 const s={...v.state,side:x.me};out.push(JSON.stringify({g:x.g,turn:x.turn,me:x.me,i:x.i,top,winner:v.winner,asks:[s],names:['quick Tyranitar'],truth:s,acts:v.acts,givers:G,given:[...K.map(k=>a[k].c),a.salamence4x.c,vote,blend]}))}
fs.writeFileSync(OUT,out.join('\n')+'\n');console.log(n,'positions; all four agree in',same,'; differs from the vote:',JSON.stringify(dis));
