// Dragonite v1.9's best of three changes from Team A to the new Team S; everything else stays. The owner, Dec 27, 21:27 UTC, in Dragonite's session: "yes, switch best of three to the new Team S".
//   node d19s-bo3-setup.js [VERSIONS_JSON] [BO3_JSON]
const fs=require('fs'),S=__dirname,vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',bf=process.argv[3]||S+'/bo3/stockvishdragonite.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,n,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,n)+e);fs.renameSync(f+'.tmp',f)};
const b=JSON.parse(fs.readFileSync(bf)),d=JSON.parse(fs.readFileSync(vf)),n=d.versions.find(v=>v.version==='1.9'),c=b.combos[0],T='best of three: Team A, greedy';
if(b.version!=='1.9'||b.combos.length!==1||c.file!=='team-01.txt'||c.arm!=='bo3-1'||!n.team.includes(T)||!fs.existsSync(S+'/teamfiles/n-team-s-basculegion-regidrago.txt'))throw Error('not as expected');
c.file='n-team-s-basculegion-regidrago.txt';c.arm='bo3-2';
n.team=n.team.replace(T,'best of three: the new Team S, greedy (Team A until Dec 27)');
n.notes+=' On Dec 27 its best of three changed from Team A to the new Team S, as the owner asked: in 800 simulated open-sheet games a team it won 5.2 ± 4.2 points more.';
d.rotation.push({date:now,takes_effect:'now',change:'Dragonite v1.9 plays best of three on StockvishDragonite with the new Team S instead of Team A, as the owner asked; the settings stay.'});
w(vf,d,1,'\n');w(bf,b);console.log('ok',now);
