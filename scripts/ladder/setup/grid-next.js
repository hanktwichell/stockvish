// The best team × play style search on v1.5 (the owner, Dec 23: "finish testing the remaining teams on stockvishy. i want to determine what the best team and heuristic combos are.").
//   node grid-next.js [LADDER_DIR] [STATE] [GAMES_DIR]   starts round 1, or ends a finished round: ranks the pairs (ladder/grid.js, on the recorded games) and keeps the best for the next one. Prints "done" after the last.
const fs=require('fs'),path=require('path'),S=__dirname,R=process.argv[2]||'/home/user/vgc-engine/ladder/',O=process.argv[3]||S+'/grid.json',GD=process.argv[4]||S+'/games',Grid=require('/home/user/vgc-engine/ladder/grid.js');
const ROUNDS=[{target:30,keep:90},{target:60,keep:42},{target:120,keep:21},{target:250,keep:8}],ARMS=['greedy','lookahead','aggressive','cautious','minimax','erratic'];
const FILES=['team-00','team-01','team-02','team-03','team-05','team-06','team-07','team-08','team-09','team-10','x-forge-floette-kingambit','x-froslass-staraptor','x-garchompz-floette','x-perish-gengar','x-match-basculegion'].map(f=>f+'.txt');   // left out: the first Floette Goodstuff (replaced by the Kingambit version) and The Martyrs (last in all six styles on v1.3)
const full=f=>/^=+ *\[[^\]]*\] *(.*?) *=+/.exec(fs.readFileSync(path.join(S,'teamfiles',f),'utf8'))[1],site=f=>full(f).replace(/^.*\//,'').replace(/^Team S \(ladder Snow\)$/,'Recommended S (ladder Snow)');
const vf=path.join(R,'versions.json'),d=JSON.parse(fs.readFileSync(vf)),v=d.versions.find(x=>x.version==='1.5'),now=new Date().toISOString().slice(0,19)+'Z',log=t=>d.rotation.push({date:now,takes_effect:'now',change:t});
let st;
if(!v.grid){const n={};for(const l of require('child_process').execFileSync('node',[S+'/combo-count.js',GD],{encoding:'utf8',maxBuffer:1e8}).trim().split('\n')){const [k,x]=l.split('\t');n[k]=+x}
 v.grid={start:now,end:null,teams:FILES.map(site),arms:ARMS,rounds:ROUNDS,round:1,active:FILES.flatMap(f=>ARMS.map(a=>site(f)+'|'+a))};
 st={version:'1.5',per:0,spec:JSON.parse(fs.readFileSync(S+'/v15.json')).spec,combos:FILES.flatMap(file=>ARMS.map(arm=>{const before=n[`1.5|${arm}|${full(file)}`]||0;return {file,arm,before,per:before+ROUNDS[0].target}}))};
 log(`Looking for the best team and play style, asked for by the owner: all ${FILES.length} teams in all six play styles on Dragonite v1.5, shuffled together. Every pair plays 30 games; the best 42 go on to 60, the best 21 to 120 and the best 8 to 250. The spreads test waits until then.`);
}else{st=JSON.parse(fs.readFileSync(O));const g=v.grid;if(g.end){console.log('done');process.exit()}
 if(g.round===g.rounds.length){g.end=now;log('The search for the best team and play style is finished.');fs.writeFileSync(vf,JSON.stringify(d,null,1)+'\n');console.log('done');process.exit()}
 const games=JSON.parse(fs.readFileSync(path.join(R,'games.json'))).games,next=g.rounds[g.round],was=new Set(g.active),rank=Grid.rank(Grid.played(games,v),Grid.combos(v)).filter(c=>was.has(c.team+'|'+c.arm));
 g.active=rank.slice(0,next.keep).map(c=>c.team+'|'+c.arm);g.round++;const on=new Set(g.active);st.combos=st.combos.filter(c=>on.has(site(c.file)+'|'+c.arm)).map(c=>({...c,per:c.before+next.target}));
 log(`Best team and play style, round ${g.round}: the best ${g.active.length} pairs play on to ${next.target} games each. Leading: ${rank.slice(0,3).map(c=>`${c.team} (${c.arm})`).join(', ')}.`);}
fs.writeFileSync(vf,JSON.stringify(d,null,1)+'\n');fs.writeFileSync(O+'.tmp',JSON.stringify(st,null,1));fs.renameSync(O+'.tmp',O);console.log(`round ${v.grid.round}: ${st.combos.length} pairs`);
