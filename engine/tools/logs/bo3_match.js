// Dragonite v1.13 against v1.9 as the best-of-three ladder runs them, at half the time (1 s, 4 s previews): open sheets with natures, each with its
// own harness and engine. A set is up to three games with the same teams, sides kept, first to two; every set has new names, so the memory only
// spans a set. Every ordered pair of the eleven teams three times (330 sets), shuffled. node bo3.js WORKER WORKERS; resumes by set.
// Paths are this machine's: G holds the two engine binaries and v19/, v1.9's harness and data from git archive.
process.env.SHOWDOWN_DIR ||= '/home/user/smogon/pokemon-showdown';
const G='/home/user/cache/bo3c',H=v=>v==='v13'?'/home/user/vgc-engine/engine/harness/':`${G}/v19/engine/harness/`,fs=require('fs');
const {runBattle}=require(H('v13')+'battle'),{loadTeams}=require(H('v13')+'lib/teams'),{rng}=require(H('v13')+'lib/stats');
const [w,W,MAX=330]=process.argv.slice(2).map(Number),out=`${G}/sets_${w}.jsonl`;
const T=loadTeams('/home/user/vgc-engine/teams/showdown-teams.txt'),sets=[];
for(let r=0;r<3;r++){const l=[];for(let i=0;i<T.length;i++)for(let j=0;j<T.length;j++)if(i!==j)l.push([i,j]);
 const R=rng(100+r);for(let i=l.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[l[i],l[j]]=[l[j],l[i]];}sets.push(...l);}
const done=new Set(fs.existsSync(out)?fs.readFileSync(out,'utf8').trim().split('\n').filter(Boolean).map(l=>JSON.parse(l).s):[]);
const base=(v,D,pv,mw,bin)=>`eng:1000:ots:pv=4000:${pv(`${D}/candidates`)}:mr=4/0.5/1:mw=${mw}:w=${D}/candidates/vnet_v16.json:h=${D}/candidates/human_policy_v16.json:ad:mem=${G}/mem_${v}_${w}.json:pick=max:style=greedy:te=5:op:hb:tp:own:rp=${D}/candidates/reply_v17.json:ag=1:path=${G}/${bin}`;
const S13=base('v13','/home/user/vgc-engine/engine/data',C=>`rc=3:pm=0,0,1@${C}/salamence_net.bin:lk=0.3/${C}/look_v111.bin`,'0.9/4/0.35','engine13')+':bk:mv=/home/user/cache/tqsal/release/salamence-engine:ms=floor=1,pfloor=1,learn=1,people=ladder,ph=0.6,pe=0,ps=0,cap=0.5,habit=ladder,wont=0.5';
const S19=base('v19',`${G}/v19/engine/data`,C=>`rc=6:rh=${C}/human_policy_v14.json`,'0.9/4/0.35','engine19full');
(async()=>{const A=require(H('v13')+'engine_player').fromSpec(S13),B=require(H('v19')+'engine_player').fromSpec(S19);
for(let s=w;s<Math.min(MAX,sets.length);s+=W){if(done.has(s))continue;const [i,j]=sets[s],first=(s>>1)%2===0,t0=Date.now(),g=[];let a=0,b=0;
 const na=`New${s}x${Date.now()%1e5}`,nb=`Old${s}x${Date.now()%1e5}`;
 for(let k=0;k<3&&a<2&&b<2;k++){const pa={name:na,team:T[i].sets,player:A},pb={name:nb,team:T[j].sets,player:B};
  const r=await runBattle({seed:`bo3:${s}:${k}`,p1:first?pa:pb,p2:first?pb:pa}),me=first?'p1':'p2';
  const x=r.winner===''?.5:r.winner===me?1:0;if(x===1)a++;if(x===0)b++;
  const lead=S=>(r.log.filter(l=>l.startsWith(`|switch|${S}`)).slice(0,2).map(l=>l.split('|')[3].split(',')[0]).sort().join('+'));
  g.push({x,t:r.turns,e:r.errors.length,la:lead(me),lb:lead(first?'p2':'p1')});}
 fs.appendFileSync(out,JSON.stringify({s,i,j,a,b,g,ms:Date.now()-t0,fa:A.stats.fallbacks,fb:B.stats.fallbacks,ea:A.stats.lastError,eb:B.stats.lastError,mv:[A.stats.moved,A.stats.moverFailed||0],mem:A.stats.lastError||''})+'\n');}
A.close();B.close();})();
