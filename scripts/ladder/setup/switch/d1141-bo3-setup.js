// Dragonite v1.14.1 takes over best of three from v1.13 with the same team, settings and memory (arm bo3-4).
// The owner's standing rule, Dec 29, in Dragonite's session: "you should always be replacing the previous version on ladder every time a new version comes out"; v1.14.1 won 558-442 against v1.13 with open sheets.
//   node d1141-bo3-setup.js [VERSIONS_JSON] [BO3_JSON] [QUEUE_JSON]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',bf=process.argv[3]||S+'/bo3/stockvishdragonite.json',qf=process.argv[4]||S+'/ace-queue.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,n,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,n)+e);fs.renameSync(f+'.tmp',f)};
const b=JSON.parse(fs.readFileSync(bf)),d=JSON.parse(fs.readFileSync(vf)),q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishdragonite,o=d.versions.find(v=>v.version==='1.13'),n=d.versions.find(v=>v.version==='1.14.1'),c=b.combos[0];
if(b.version!=='1.13'||b.combos.length!==1||c.arm!=='bo3-3'||!n)throw Error('not as expected');
c.arm='bo3-4';c.spec=JSON.parse(fs.readFileSync(S+'/v1141-bo3.json')).spec;b.version=b.client='1.14.1';
n.start||=now;n.end=null;n.team+='; best of three: the new Team S, greedy';n.evidence+=' With open team sheets it won 558-442 against v1.13.';
n.settings+='. Best of three: one match at a time, both team sheets open (that ladder’s rule)';
const NOTES='Takes v1.13’s place as the owner asked of every new version: in best of three since '+now.slice(0,10)+' with the same team, settings and memory, and on the normal ladder after v1.13’s round, first with the same team.';
n.notes=NOTES;o.notes+=' v1.14.1 then took over best of three.';
// v1.13 now ends with its round on the normal ladder
if(Q.next?.version==='1.14.1'){Q.next.keep=false;Q.next.notes=NOTES}else if(Q.version==='1.14.1')o.end=now;
d.rotation.push({date:now,takes_effect:'now',change:'Dragonite v1.14.1 takes over best of three on StockvishDragonite from v1.13, with the same team (the new Team S, greedy), as the owner asked of every new version.'});
w(vf,d,1,'\n');w(bf,b);w(qf,q,1);console.log('ok',now);
