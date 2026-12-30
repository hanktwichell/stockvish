// rows.js TURNS OUT ASKED...: input for tyranitar's `asked`: every single engine's choice, the vote and the blend, to be judged against the real reply
const fs=require('fs'),[,,TF,OUT,...F]=process.argv,T=fs.readFileSync(TF,'utf8').trim().split('\n'),K=['dragonite','t112','salamence','metagross'],G=[...K,'tyranitar','blend111','blend112'],out=[];
let same=0,four=0,n=0,dis={};
const A={};for(const f of F.filter(f=>/^c/.test(f)))for(const l of fs.readFileSync(f,'utf8').trim().split('\n')){try{const x=JSON.parse(l);if(x.a.t112)A[x.i]=x.a.t112}catch{}}
for(const f of F.filter(f=>!/^c/.test(f)))for(const l of fs.readFileSync(f,'utf8').trim().split('\n')){let x;try{x=JSON.parse(l)}catch{continue}const a=x.a;a.t112=A[x.i];if(![...K,'tyranitar'].every(k=>a[k]))continue;n++;
 const c=K.map(k=>a[k].c),cnt={};for(const y of c)cnt[y]=(cnt[y]||0)+1;const top=Math.max(...Object.values(cnt));if(top===4)same++;
 const mixed=L=>{const mix={};for(const k of L){const p=a[k].p&&a[k].p.length?a[k].p:[{choice:a[k].c,p:1}],t=p.reduce((s,y)=>s+y.p,0);for(const y of p)mix[y.choice]=(mix[y.choice]||0)+y.p/t}return Object.entries(mix).sort((p,q)=>q[1]-p[1])[0][0]};
 const blend=mixed(K),old=mixed(['dragonite','tyranitar','salamence','metagross']),v=JSON.parse(T[x.i]);
 for(const k of [...K,'tyranitar','old'])if((k==='old'?old:a[k].c)!==blend)dis[k]=(dis[k]||0)+1;
 const s={...v.state,side:x.me};out.push(JSON.stringify({g:x.g,turn:x.turn,me:x.me,i:x.i,top,winner:v.winner,asks:[s],names:['quick Tyranitar'],truth:s,acts:v.acts,givers:G,given:[...K.map(k=>a[k].c),a.tyranitar.c,old,blend]}))}
fs.writeFileSync(OUT,out.join('\n')+'\n');console.log(n,'positions; all four agree in',same,'; differs from the vote:',JSON.stringify(dis));
