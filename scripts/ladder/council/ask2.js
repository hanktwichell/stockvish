// ask.js TURNS GAMES OUT SHARD SHARDS MS LIMIT: every engine's answer (choice, policy, value) at real ladder positions, one engine after the other, open sheets, no memory
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',[,,TF,GF,OUT,I,N,MS,LIM]=process.argv,V=S+'/v1.9/engine';
const {EngineProcess}=require(V+'/harness/engine_player.js'),C=V+'/data/candidates/';
const E={
 dragonite:{cmd:V+'/target/release/engine',env:{VGC_MOVE_RACE:'4/0.5/1',VGC_EVAL_WEIGHTS:C+'vnet_v16.json',VGC_HUMAN:C+'human_policy_v16.json',VGC_STYLE:'greedy',VGC_TREE_END:'5',VGC_REPLY:C+'reply_v17.json',VGC_AGAIN:'1',VGC_ADAPT:'1'}},
 tyranitar:{cmd:S+'/tyranitar-v1.11/tyranitar-engine',env:{TYR_TRUST:'0.3/0.05/0.5/0.95',TYR_TURN:'0.95'}},
 salamence:{cmd:S+'/salamence-v1.4/engine.sh',env:{}},
 tyranitar4x:{cmd:S+'/tyranitar-v1.11/tyranitar-engine',env:{TYR_TRUST:'0.3/0.05/0.5/0.95',TYR_TURN:'0.95'},x:4},
 metagross:{cmd:S+'/metagross-v0.3/bin/9cfaedc8/metagross-engine',env:{}}};
const me=Object.fromEntries(fs.readFileSync(GF,'utf8').trim().split('\n').map(l=>{const g=JSON.parse(l);return [g.id,g.reviewed]}));
let rows=fs.readFileSync(TF,'utf8').trim().split('\n').map((l,i)=>[i,l]);
let h=7;const r=()=>(h=(h*48271)%2147483647)/2147483647;rows=rows.map(x=>[r(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]).slice(+(process.env.FROM||0),+LIM).filter((_,i)=>i%N==I);
(async()=>{const P={},out=fs.createWriteStream(OUT,{flags:'a'}),bad={};let n=0;
 const get=async k=>{if(P[k]&&P[k].alive)return P[k];P[k]=new EngineProcess(E[k]);P[k].start();await P[k].handshake(20000);return P[k]};
 const DONE=new Set(fs.existsSync(OUT)?fs.readFileSync(OUT,'utf8').split('\n').flatMap(l=>{try{return [JSON.parse(l).i]}catch{return []}}):[]);for(const [i,l] of rows){if(DONE.has(i))continue;const v=JSON.parse(l),m=me[v.g];if(m==null)continue;const s={...v.state,side:m},a={};
  for(const k of Object.keys(E)){try{const e=await get(k),t=Date.now(),MS=+process.argv[7]*(E[k].x||1),L=await e.send(`position ${JSON.stringify(s)}\ngo movetime ${MS} threads 1 game ${v.g}-${v.turn}\nisready\n`,x=>x==='readyok',+MS+12000);
    const b=L.find(x=>x.startsWith('bestmove ')),p=L.find(x=>x.startsWith('policy ')),err=L.find(x=>/error/.test(x));if(err||!b||b==='bestmove default')throw Error(err||'no move');
    a[k]={c:b.slice(9),p:p?JSON.parse(p.slice(7)):null,v:+((/value ([\d.]+)/.exec(L.join(' '))||[])[1]),ms:Date.now()-t}}catch(e){(bad[k]||={})[e.message.slice(0,80)]=((bad[k]||{})[e.message.slice(0,80)]||0)+1}}
  out.write(JSON.stringify({i,g:v.g,turn:v.turn,me:m,a})+'\n');n++}
 for(const k in P)P[k].kill();out.end();console.log(n,'positions',JSON.stringify(bad))})();
