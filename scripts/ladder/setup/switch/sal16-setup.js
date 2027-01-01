// Salamence v1.6 takes v1.4's place on the normal ladder after v1.4's round (the owner, Dec 29, 00:03 UTC, in Salamence's session: "yes, replace v1.4 with v1.6 on the ladder"), first with Team S Snow.
//   node sal16-setup.js [VERSIONS_JSON] [QUEUE_JSON]     run while v1.4's round is going, after v1.6's tests and practice games; ace-next.js makes the change between the rounds
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='salamence-1.4'),q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishsalamence;
if(d.versions.some(v=>v.version==='salamence-1.6')||Q.version!=='salamence-1.4'||Q.next)throw Error('not now');
const NOTES='Takes v1.4’s place on the normal ladder, as the owner approved. Best of three stays with v1.2.';
d.versions.splice(d.versions.indexOf(o)+1,0,{version:'salamence-1.6',kind:'salamence',label:'Stockvish Salamence v1.6',start:null,end:null,accounts:['StockvishSalamence'],engine:'8b0896f',
 player:'v1.4 with two new networks: one for the battle, and a wider one for team preview, made fast enough for the ladder machine; two rare illegal answers are repaired',team:o.team,settings:o.settings,
 evidence:'In the simulator it scored 52.9 ± 1.5% against v1.4. On the same 1,200 Showdown games against Dragonite v1.12 and Tyranitar v1.12 it won 698 and v1.4 won 679: 1.6 points more (± 3.7), which alone doesn’t show it to be stronger.',notes:NOTES});
const t=Q.queue.find(x=>x.file==='team-00.txt');
Q.next={version:'salamence-1.6',keep:false,from:'Salamence v1.6 takes v1.4’s place, as the owner approved. ',notes:NOTES,queue:[{...t,why:'v1.4 went 158-92 with this team and v1.3 155-96, so the versions can be compared'},...Q.queue.filter(x=>x!==t)]};
w(vf,d,'\n');w(qf,q);console.log('ok');
