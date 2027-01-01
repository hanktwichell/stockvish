// Dragonite v1.13 takes over best of three from v1.9 with the same team, the new Team S, once v1.9 has played 150 matches with it (arm bo3-2).
// The owner, Dec 27, 22:00 UTC, in Dragonite's session: "yes, switch to v1.13 after 150 matches".
//   node d113-bo3-setup.js [VERSIONS_JSON] [BO3_JSON] [QUEUE_JSON]
const fs=require('fs'),S=__dirname,vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',bf=process.argv[3]||S+'/bo3/stockvishdragonite.json',qf=process.argv[4]||S+'/ace-queue.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,n,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,n)+e);fs.renameSync(f+'.tmp',f)};
const b=JSON.parse(fs.readFileSync(bf)),d=JSON.parse(fs.readFileSync(vf)),q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishdragonite,o=d.versions.find(v=>v.version==='1.9'),n=d.versions.find(v=>v.version==='1.13'),c=b.combos[0],T='best of three: the new Team S, greedy (Team A until Dec 27)';
if(b.version!=='1.9'||b.combos.length!==1||c.file!=='n-team-s-basculegion-regidrago.txt'||c.arm!=='bo3-2'||!n||!o.team.includes(T))throw Error('not as expected');
c.arm='bo3-3';c.spec=JSON.parse(fs.readFileSync(S+'/v113-bo3.json')).spec;b.version=b.client='1.13';
n.start||=now;n.end=null;n.team+='; best of three: the new Team S, greedy';n.evidence+=' In best of three it won 160 of 240 open-sheet sets against v1.9 (66.7 ± 6.3%).';
n.settings+='. Best of three: one match at a time, both team sheets open (that ladder’s rule)';
n.notes=n.notes.replace(', and keeps best of three.','.')+' It took over best of three from v1.9 with the same team, settings and best-of-three memory, as the owner asked, after v1.9’s first 150 matches with that team.';
o.team=o.team.replace(T,'best of three: Team A, then the new Team S, greedy, until v1.13 took over');o.notes+=' v1.13 took over best of three after 150 matches with it.';
// the normal ladder's queue: v1.13 doesn't end with its round there
for(let x=Q.next,v=Q.version;x;v=x.version,x=x.next)if(v==='1.13')x.keep=true;
d.rotation.push({date:now,takes_effect:'now',change:'Dragonite v1.13 takes over best of three on StockvishDragonite from v1.9, with the same team (the new Team S, greedy), as the owner asked.'});
w(vf,d,1,'\n');w(bf,b);w(qf,q,1);console.log('ok',now);
