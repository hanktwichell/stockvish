// Tyranitar v1.11 (plays its favourite move, larger judge) takes over from v1.10 on both ladders. The owner, in Tyranitar's session: "put v1.11 on both ladders when the integrator merges it".
//   node t111-setup.js b|n ENGINE_COMMIT [VERSIONS_JSON] [QUEUE_JSON]     b: best of three has moved (now); n: the normal ladder is stopped and moves with the next ace-next.js. Either may come first.
const fs=require('fs'),S=__dirname,[,,k,commit,VF,QF]=process.argv,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=QF||S+'/ace-queue.json',now=new Date().toISOString().slice(0,19)+'Z';
if(!/^[0-9a-f]{7,}$/.test(commit||''))throw Error('commit');
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='tyranitar-1.10'),i=d.versions.indexOf(o);
const NOTES='Took over from v1.10 on Dec 27 on both ladders, as the owner asked, with its memory of opponents. Its first round is with the team v1.10 was playing, so the two can be compared on the same days.';
if(!d.versions.some(v=>v.version==='tyranitar-1.11')){d.versions.splice(i+1,0,{version:'tyranitar-1.11',kind:'tyranitar',label:'Stockvish Tyranitar v1.11',start:now,end:null,accounts:['StockvishTyranitar'],engine:commit.slice(0,7),
  player:'v1.10 with a larger judge of positions, and it always plays the move it likes best instead of drawing one from its mix',team:o.team,settings:o.settings,
  evidence:'Won 888 of 1,600 simulator games against v1.10 at 2 s a move (55.5 ± 2.4%), and 425 of 800 with the exact ladder settings (53.1 ± 3.5%). On turns from real ladder games it is even with v1.10, so little gain is expected here.',notes:NOTES})}
if(k==='b'){o.notes+=' Best of three went to v1.11 on Dec 27.';d.rotation.push({date:now,takes_effect:'now',change:'Tyranitar v1.11 takes over best of three on StockvishTyranitar, as the owner asked, with Team S and Tyranitar’s own spreads.'});w(vf,d,'\n')}
else if(k==='n'){const q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishtyranitar;if(Q.next||Q.version!=='tyranitar-1.10')throw Error('already set');
 const s=Q.queue.find(x=>x.file==='t-03.txt'),R=Q.queue.filter(x=>x!==s&&x.file!=='t-00.txt'),z=Q.queue.find(x=>x.file==='t-00.txt');if(!s||!z)throw Error('queue changed');
 o.notes+=' It had not finished its round with Team A-Volcarona when v1.11 took over.';w(vf,d,'\n');
 Q.next={version:'tyranitar-1.11',from:'Tyranitar v1.11 takes over from v1.10, as the owner asked. ',notes:NOTES,queue:[{...s,pinned:true,why:'the team v1.10 was playing when v1.11 took over, so the two versions can be compared'},{...z,why:'v1.9 went 175-75 with this team, a performance of 2067 ± 48, so the versions can be compared'},...R]};w(qf,q)}
else throw Error('b or n');console.log('ok',k);
