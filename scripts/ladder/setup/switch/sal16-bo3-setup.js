// Salamence v1.6 takes over best of three from v1.2 with the same team (Mega Tyranitar Sand), on a new memory of its own.
// The owner's standing rule, Dec 29, in Salamence's session: "you should always be replacing the previous version on ladder every time a new version comes out"; v1.6 won 1,057 of 2,000 sets against v1.2 with open sheets.
//   node sal16-bo3-setup.js [VERSIONS_JSON] [BO3_JSON]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',bf=process.argv[3]||S+'/bo3/stockvishsalamence.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,n,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,n)+e);fs.renameSync(f+'.tmp',f)};
const b=JSON.parse(fs.readFileSync(bf)),d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='salamence-1.2'),n=d.versions.find(v=>v.version==='salamence-1.6'),c=b.combos[0];
if(b.version!=='salamence-1.2'||b.combos.length!==1||c.file!=='team-10.txt'||!n||o.end)throw Error('not as expected');
c.arm='bo3-2';c.spec=c.spec.replaceAll('/salamence-v1.2/','/salamence-v1.6/').replace('/bo3/mem-salamence-v1.2.json','/bo3/mem-salamence-v1.6.json');
if(c.spec.includes('1.2')||!c.spec.includes('/bo3/mem-salamence-v1.6.json:mw=0.9/4/0.35:own:op:tp='))throw Error('spec');
b.version='salamence-1.6';b.per=5000;
o.end='2026-12-29T01:50:00Z';o.notes+=' It played best of three until it had 1,000 matches there; v1.6 then took over.';
n.team+='; best of three: Mega Tyranitar Sand';n.settings+=' Best of three: one match at a time, both team sheets open (that ladder’s rule).';
n.evidence+=' In best of three with open team sheets it won 1,057 of 2,000 sets against v1.2 (52.8 ± 1.9%); a first match of 800 sets (52.4 ± 3.0%) had not been enough to pass.';
n.notes='Took v1.4’s place on the normal ladder and v1.2’s in best of three, as the owner asked of every new version. In best of three since '+now.slice(0,10)+' with v1.2’s team and a new, empty memory of opponents.';
d.rotation.push({date:now,takes_effect:'now',change:'Salamence v1.6 takes over best of three on StockvishSalamence from v1.2, with the same team (Mega Tyranitar Sand), as the owner asked of every new version.'});
w(vf,d,1,'\n');w(bf,b);console.log('ok',now,c.spec);
