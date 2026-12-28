// Dragonite v1.13 plays one 250-game round with the new Team S on the normal ladder, right after v1.12's round (the owner, Dec 27, 20:13 UTC, in Dragonite's session: "yes"); then v1.9 goes on with its list. Best of three stays with v1.9.
//   node d113-setup.js [VERSIONS_JSON] [QUEUE_JSON]     run while v1.12's round is going; ace-next.js makes the change between the rounds
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='1.12');
const q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishdragonite;if(d.versions.some(v=>v.version==='1.13')||Q.version!=='1.12'||Q.next?.version!=='1.9'||Q.next.next)throw Error('not now');
const spec=JSON.parse(fs.readFileSync(S+'/v113.json')).spec.cautious.replaceAll(S,'…');
const NOTES='Plays one round of 250 games with the new Team S, as the owner approved, right after v1.12’s round with the same team. v1.9 then goes on with its own list, and keeps best of three.';
d.versions.splice(d.versions.indexOf(o)+1,0,{version:'1.13',label:'Stockvish Dragonite v1.13',start:null,end:null,accounts:['StockvishDragonite'],engine:'c361431',
 player:'v1.12’s team preview, memory and opening book, with Salamence v1.4 choosing the moves; its own search, which steps in if Salamence can’t answer, now keeps to its time',team:'the new Team S, 250 games',settings:'Reg M-D only, up to 5 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, sooner when it is obvious',
 evidence:'It won 120-80 against v1.12 and went 50-50 against Salamence v1.4 at ladder settings. Practice games on the real Showdown program ran without a fault.',notes:NOTES,spec});
w(vf,d,'\n');
Q.next={version:'1.13',keep:false,from:'Dragonite v1.13 plays one round, as the owner approved. ',notes:NOTES,queue:[{file:'n-team-s-basculegion-regidrago.txt',style:'cautious',pinned:true,why:'v1.9 went 159-91 with this team and v1.12 has just played it, so the three versions can be compared'}],
 next:{...Q.next,from:'Dragonite v1.9 goes on after v1.13’s round. '}};w(qf,q);console.log('ok');
