// Salamence v1.8 (v1.7 with a second opinion from a wide network) takes v1.7's place on the normal ladder when v1.7's round ends (ace-next.js does it from `next`); best of three stays on v1.7. The owner, Dec 29, 00:03 UTC: "you should always be replacing the previous version on ladder every time a new version comes out".
//   node sal18-setup.js [VERSIONS_JSON] [LADDER_DIR]
const fs=require('fs'),[,,VF,LD]=process.argv,S=LD||__dirname,vf=VF||'/home/user/vgc-engine/ladder/versions.json',qf=S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),i=d.versions.findIndex(v=>v.version==='salamence-1.7'),q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishsalamence;
if(i<0||Q.next||Q.version!=='salamence-1.7'||d.versions.some(v=>v.version==='salamence-1.8'))throw Error('not as expected');
const NOTES='Takes v1.7’s place on the normal ladder, by the owner’s rule that each new version replaces the one before. Best of three stays with v1.7, because this version was not tested on open sheets. It uses the shared memory of opponents, as v1.7 does.';
d.versions.splice(i+1,0,{version:'salamence-1.8',kind:'salamence',label:'Stockvish Salamence v1.8',start:null,end:null,accounts:['StockvishSalamence'],engine:'1a6589c',
 player:'v1.7 with a second opinion: a wider network also judges the position each step of the search looks at, and counts for a quarter of its value; the turn before a replacement is no longer forgotten when it learns about the opponent',
 team:'normal ladder: one team at a time, 250 games each',settings:d.versions.find(v=>v.version==='salamence-1.4').settings,
 evidence:'The second opinion won 52.0 ± 0.7% of 16,000 simulated games against v1.7’s search at equal time. In 2,400 Showdown games against Dragonite v1.17 and Tyranitar v1.14 it won 1,286 and v1.7 won 1,227 of the same games: 2.5 points more (95% range 0.0 to 4.9), so probably a little stronger.',notes:NOTES});
const g=(file,why)=>({file,style:'its own',why});
Q.next={version:'salamence-1.8',keep:true,from:'Salamence v1.8 takes v1.7’s place on the normal ladder. ',notes:NOTES,queue:[
 g('team-00.txt','v1.7 went 172-78 with this team, v1.6 170-80 and v1.4 158-92, so the versions can be compared'),g('x-team-a-fake-out.txt','v1.7 went 162-90 with it'),g('team-08.txt','v1.7’s last round was with it, so the versions can be compared'),
 ...Q.queue.filter(x=>!['team-00.txt','x-team-a-fake-out.txt','team-08.txt'].includes(x.file))]};
w(vf,d,'\n');w(qf,q);console.log('ok');
