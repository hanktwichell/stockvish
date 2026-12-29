// Dragonite v1.15 takes over the normal ladder from v1.14.1 after its 250 games (the owner's standing rule, Dec 29, in Dragonite's session: "you should always be replacing the previous version on ladder every time a new version comes out"). Best of three stays with v1.14.1: v1.15 was tested with closed sheets only.
//   node d115-setup.js [VERSIONS_JSON] [QUEUE_JSON]     run while v1.14.1's round is going; ace-next.js makes the change between the rounds
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='1.14.1');
const q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishdragonite;if(d.versions.some(v=>v.version==='1.15')||Q.version!=='1.14.1'||Q.next||o.end||Q.queue[0].file!=='n-team-s-basculegion-regidrago.txt')throw Error('not now');
const spec=JSON.parse(fs.readFileSync(S+'/v115.json')).spec.cautious.replaceAll(S,'…');
const NOTES='Takes v1.14.1’s place on the normal ladder, as the owner asked of every new version, first with the same team. v1.14.1 goes on in best of three, as v1.15 was tested with closed team sheets only.';
d.versions.splice(d.versions.indexOf(o)+1,0,{version:'1.15',label:'Stockvish Dragonite v1.15',start:null,end:null,accounts:['StockvishDragonite'],engine:'30ceec1',
 player:'v1.14.1’s team preview, opening book and memory, but Dragonite chooses the moves itself again instead of Salamence; the preview keeps time for its searches on a busy machine',team:'normal ladder: one team at a time, 250 games each',settings:o.settings.replace(/\. Best of three:.*$/,''),
 evidence:'Judged on what people really replied in 6,593 turns of our ladder games, its moves were 0.63 ± 0.34 points a move better than v1.14.1’s. Between the engines it is weaker: it lost 148-252 to v1.14.1. The ladder decides which counts here.',notes:NOTES,spec});
w(vf,d,'\n');
Q.next={version:'1.15',keep:true,from:'Dragonite v1.15 takes over from v1.14.1, which goes on in best of three. ',notes:NOTES,queue:[{file:'n-team-s-basculegion-regidrago.txt',style:'cautious',pinned:true,why:'v1.9, v1.12, v1.13 and v1.14.1 have played the same team, so the versions can be compared'},...Q.queue.slice(1)]};
Q.queue=Q.queue.slice(0,1);w(qf,q);console.log('ok');
