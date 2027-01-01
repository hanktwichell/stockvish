// Dragonite v1.14.1 plays one 250-game round with the new Team S on the normal ladder, right after v1.13's round; then v1.9 goes on with its list. ONLY after the owner's yes is on record.
//   node d1141-setup.js "OWNER'S YES: date, session" [VERSIONS_JSON] [QUEUE_JSON]     run while v1.13's round is going; ace-next.js makes the change between the rounds
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',yes=process.argv[2],vf=process.argv[3]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[4]||S+'/ace-queue.json';
if(!yes||!/yes/i.test(yes))throw Error('needs the owner\'s yes');
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='1.13');
const q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishdragonite;if(d.versions.some(v=>v.version==='1.14.1')||Q.version!=='1.13'||Q.next?.version!=='1.9'||Q.next.next)throw Error('not now');
const spec=JSON.parse(fs.readFileSync(S+"/v1141.json")).spec.cautious.replaceAll(S,'…');
// v1141.json reads the live shared memory, as v1.13 does. If the owner says no to that: copy it to mem-v1.14.1.json and name that file in v1141.json's mem=
const NOTES='Plays one round of 250 games with the new Team S, as the owner approved, right after v1.13’s round with the same team. v1.9 then goes on with its own list.';
d.versions.splice(d.versions.indexOf(o)+1,0,{version:'1.14.1',label:'Stockvish Dragonite v1.14.1',start:null,end:null,accounts:['StockvishDragonite'],engine:'669ed34',
 player:'Salamence v1.6 now chooses the team preview as well as the moves, with a network trained on our ladder games mixed into the preview; v1.13’s opening book still comes first where it has a page',team:'the new Team S, 250 games',settings:'Reg M-D only, up to 5 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, sooner when it is obvious',
 evidence:'It won 564-436 against v1.13 at ladder settings and the ladder machine’s speed. Practice games on the real Showdown program ran without a fault.',notes:NOTES,spec});
w(vf,d,'\n');
Q.next={version:'1.14.1',keep:true,from:'Dragonite v1.14.1 plays one round, as the owner approved. ',notes:NOTES,queue:[{file:'n-team-s-basculegion-regidrago.txt',style:'cautious',pinned:true,why:'v1.9, v1.12 and v1.13 have played the same team, so the four versions can be compared'}],
 next:{...Q.next,keep:false,from:'Dragonite v1.9 goes on after v1.14.1’s round. '}};w(qf,q);console.log('ok');
