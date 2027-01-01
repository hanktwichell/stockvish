// Dragonite v1.12 plays one 250-game round with the new Team S on the normal ladder, right after v1.9's round with The Martyrs (the owner, Dec 27: "yes, play v1.12 with the new Team S"); then v1.9 goes on with the rest of its list. Best of three stays with v1.9.
//   node d112-setup.js [VERSIONS_JSON] [QUEUE_JSON]     run while The Martyrs' round is still going; ace-next.js makes the change between the rounds
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',qf=process.argv[3]||S+'/ace-queue.json';
const w=(f,x,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,1)+e);fs.renameSync(f+'.tmp',f)},d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='1.9');
const q=JSON.parse(fs.readFileSync(qf)),Q=q.stockvishdragonite;if(d.versions.some(v=>v.version==='1.12')||Q.next||Q.version!=='1.9'||!/Martyrs/.test(o.aces.rounds.at(-1).team))throw Error('not now');
const spec=JSON.parse(fs.readFileSync(S+'/v112.json')).spec.cautious.replaceAll(S,'…');
const NOTES='Plays one round of 250 games with the new Team S, as the owner approved, so it can be compared with v1.9’s round with the same team. v1.9 then goes on with its own list, and keeps best of three.';
d.versions.splice(d.versions.indexOf(o)+1,0,{version:'1.12',label:'Stockvish Dragonite v1.12',start:null,end:null,accounts:['StockvishDragonite'],engine:'c4dcef4',
 player:'v1.9 with a new team preview: each plan is tried in short games played by Salamence’s model of people, a network that learned from our own ladder games adds its view, and 24 openings against common teams were worked out beforehand for the new Team S',team:'the new Team S, 250 games',settings:'Reg M-D only, up to 5 games at a time, open team sheets declined, battle timer on, each move sent 1-3 s after the request, sooner when it is obvious',
 evidence:'On our own ladder games its preview explains 1.97% of who won, against 1.05% for v1.9’s. In simulated games against the teams we meet it won 2.0 ± 1.7 points more. 12 games on the real Showdown program without a fault.',notes:NOTES,spec});
w(vf,d,'\n');
Q.next={version:'1.12',keep:true,from:'Dragonite v1.12 plays one round, as the owner approved. ',notes:NOTES,queue:[{file:'n-team-s-basculegion-regidrago.txt',style:'cautious',pinned:true,why:'v1.9 went 159-91 with this team, a performance of 2116 ± 79, so the two versions can be compared'}],
 next:{version:'1.9',keep:false,from:'Dragonite v1.9 goes on after v1.12’s round. ',queue:Q.queue}};w(qf,q);console.log('ok');
