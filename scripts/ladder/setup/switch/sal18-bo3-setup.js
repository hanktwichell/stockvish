// Salamence v1.8 takes over best of three from v1.7 with the same team (Mega Tyranitar Sand), on a new memory of its own.
// The owner's standing rule, Dec 29, in Salamence's session: "you should always be replacing the previous version on ladder every time a new version comes out"; v1.8 won 1,013 of 2,000 sets against v1.7 with open sheets: level, which passes its test's rule.
//   node sal18-bo3-setup.js [VERSIONS_JSON] [BO3_JSON]
const fs=require('fs'),S='/tmp/claude-0/s/101101452924/scratchpad/ladder',vf=process.argv[2]||'/home/user/vgc-engine/ladder/versions.json',bf=process.argv[3]||S+'/bo3/stockvishsalamence.json',now=new Date().toISOString().slice(0,19)+'Z';
const w=(f,x,n,e='')=>{fs.writeFileSync(f+'.tmp',JSON.stringify(x,null,n)+e);fs.renameSync(f+'.tmp',f)};
const b=JSON.parse(fs.readFileSync(bf)),d=JSON.parse(fs.readFileSync(vf)),o=d.versions.find(v=>v.version==='salamence-1.7'),n=d.versions.find(v=>v.version==='salamence-1.8'),c=b.combos[0];
if(b.version!=='salamence-1.7'||b.combos.length!==1||c.file!=='team-10.txt'||c.arm!=='bo3-3'||!n||o.end)throw Error('not as expected');
c.arm='bo3-4';c.spec=c.spec.replaceAll('/salamence-v1.7/','/salamence-v1.8/').replace('/bo3/mem-salamence-v1.7.json','/bo3/mem-salamence-v1.8.json');
if(c.spec.includes('v1.7')||!c.spec.includes('/bo3/mem-salamence-v1.8.json:mw=0.9/4/0.35:own:op:tp='))throw Error('spec');
b.version='salamence-1.8';if(b.client!=='1.16')throw Error('client');
o.end=now;o.notes+=' It played best of three until v1.8 took over there too.';
n.team+='; best of three: Mega Tyranitar Sand';n.settings+=' Best of three: one match at a time, both team sheets open (that ladder’s rule).';
n.evidence+=' In best of three with open team sheets it won 1,013 of 2,000 sets against v1.7 (50.6 ± 1.8%), so level there.';
n.notes='Took v1.7’s place on the normal ladder and then in best of three, by the owner’s rule that each new version replaces the one before. In best of three since '+now.slice(0,10)+' with v1.7’s team and a new, empty memory of opponents.';
d.rotation.push({date:now,takes_effect:'now',change:'Salamence v1.8 takes over best of three on StockvishSalamence from v1.7, with the same team (Mega Tyranitar Sand), by the owner’s rule for new versions.'});
w(vf,d,1,'\n');w(bf,b);console.log('ok',now,c.spec);
