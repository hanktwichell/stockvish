// Salamence v1.7 takes v1.6's place on the normal ladder once the side-by-side test of v1.4 and v1.6 is over: the owner's standing rule of Dec 29, 00:03 UTC ("you should always be replacing the previous version on ladder every time a new version comes out"). First with Team S Snow.
//   node sal17-setup.js [VERSIONS_JSON] [QUEUE_JSON]     run with ace.sh stopped; ace-next.js then makes the change
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='salamence-1.6'),q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishsalamence;
if(d.versions.some(v=>v.version==='salamence-1.7')||Q.version!=='salamence-1.6'||Q.next)throw Error('not now');
const NOTES='Takes v1.6’s place on the normal ladder, by the owner’s rule that each new version replaces the one before. Best of three stays with v1.6.';
d.versions.splice(d.versions.indexOf(o)+1,0,{version:'salamence-1.7',kind:'salamence',label:'Stockvish Salamence v1.7',start:null,end:null,accounts:['StockvishSalamence'],engine:'a8775b4',
 player:'v1.6 with a battle network trained on eight more rounds of games against itself and run in a faster number format; several rare moves and two rare illegal answers are repaired',team:'normal ladder: one team at a time, 250 games each',settings:d.versions.find(v=>v.version==='salamence-1.4').settings,
 evidence:'Its battle network won 51.5 ± 0.65% of 16,000 simulated games against v1.6’s. In 2,400 Showdown games against Dragonite v1.15 and Tyranitar v1.13 it won 1,345 and v1.6 won 1,339 of the same games: 0.3 points more (± 2.6), so level, not shown to be stronger.',notes:NOTES});
o.notes+=' v1.7 took over the normal ladder after the side-by-side test with v1.4, before v1.6 had finished its round with Team A Fake Out.';
const g=f=>{const x=Q.queue.find(x=>x.file===f);if(!x)throw Error('queue changed');return x},t=g('team-00.txt'),u=g('x-team-a-fake-out.txt');
Q.next={version:'salamence-1.7',keep:true,from:'Salamence v1.7 takes v1.6’s place on the normal ladder. ',notes:NOTES,queue:[{...t,why:'v1.6 went 170-80 with this team and v1.4 158-92, so the versions can be compared'},u,...Q.queue.filter(x=>x!==t&&x!==u)]};
w(vf,d,'\n');w(qf,q);console.log('ok');
