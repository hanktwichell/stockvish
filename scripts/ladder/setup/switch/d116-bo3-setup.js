// Dragonite v1.16 takes over best of three from v1.14.1 with the same team, settings and memory (arm bo3-5).
// The owner's standing rule, Dec 29, in Dragonite's session: "you should always be replacing the previous version on ladder every time a new version comes out"; v1.16 won 621-579 against v1.14.1 with open sheets, over the 600 set beforehand.
//   node d116-bo3-setup.js [VERSIONS_JSON] [BO3_JSON]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',bf=process.argv[3]||S+'/bo3/stockvishdragonite.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,n,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,n)+e);fs.renameSync(f+'.tmp',f)};
const b=JSON.parse(fs.readFileSync(bf)),d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='1.14.1'),n=d.versions.find(v=>v.version==='1.16'),c=b.combos[0];
if(b.version!=='1.14.1'||b.combos.length!==1||c.arm!=='bo3-4'||!n||!n.start||n.end)throw Error('not as expected');
c.arm='bo3-5';c.spec=JSON.parse(fs.readFileSync(S+'/v116-bo3.json')).spec;b.version=b.client='1.16';
n.team+='; best of three: the new Team S, greedy';n.evidence+=' With open team sheets it won 621-579 against v1.14.1 (51.8 ± 2.8%).';
n.settings+='. Best of three: one match at a time, both team sheets open (that ladder’s rule)';
n.notes='Takes v1.14.1’s place, as the owner asked of every new version: on the normal ladder, first with the same team, and in best of three since '+now.slice(0,10)+' with the same team, settings and memory.';
o.notes+=' v1.16 then took over both of its ladders on StockvishDragonite; v1.14.1 finishes its games on Stockvishy.';
d.rotation.push({date:now,takes_effect:'now',change:'Dragonite v1.16 takes over best of three on StockvishDragonite from v1.14.1, with the same team (the new Team S, greedy), as the owner asked of every new version.'});
w(vf,d,1,'\n');w(bf,b);console.log('ok',now);
